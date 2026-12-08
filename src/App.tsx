import { useState, useCallback, useMemo, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { LoginScreen } from './components/LoginScreen';
import { BerandaTab } from './components/tabs/BerandaTab';
import { IuranSiswaTab } from './components/tabs/IuranSiswaTab';
import { MutasiKasTab } from './components/tabs/MutasiKasTab';
import { ArsipTab } from './components/tabs/ArsipTab';
import { PengaturanTab } from './components/tabs/PengaturanTab';
import { PaymentModal } from './components/modals/PaymentModal';
import { AddStudentModal } from './components/modals/AddStudentModal';
import { AddTransactionModal } from './components/modals/AddTransactionModal';
import { CreateClassModal } from './components/modals/CreateClassModal';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  createAdminClass,
  ensureAdminClasses,
  fsUpdatePengaturan,
  subscribeToClass,
} from './lib/firestoreSync';
import { INITIAL_PENGATURAN, getEffectiveDueLimit, useKasStore } from './store/useKasStore';
import { Siswa, TabId, Transaksi } from './types/kas';

const TAB_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  beranda: {
    title: 'Ringkasan Kas',
    subtitle: 'Pantau saldo kas, pemasukan, pengeluaran, dan tunggakan kelas.',
  },
  iuran: {
    title: 'Iuran Siswa',
    subtitle: 'Kelola pembayaran bulanan siswa dari Juli hingga Juni.',
  },
  mutasi: {
    title: 'Transaksi Kas',
    subtitle: 'Catatan pemasukan lain, pengeluaran, dan saldo berjalan.',
  },
  arsip: {
    title: 'Arsip & Kelas',
    subtitle: 'Kelola kelas aktif, buat tahun ajaran baru, dan buka arsip kelas lama.',
  },
  pengaturan: {
    title: 'Pengaturan Kelas',
    subtitle: 'Atur identitas kelas, kategori, dan link lihat saja untuk wali murid.',
  },
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('beranda');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [paySiswa, setPaySiswa] = useState<Siswa | null>(null);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isAddTxOpen, setIsAddTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaksi | null>(null);
  const [isCreateClassOpen, setIsCreateClassOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const {
    mode,
    classId,
    classList,
    user,
    pengaturan,
    siswa,
    syncError,
    setCloudSession,
    setClassList,
    applyCloudPengaturan,
    applyCloudStudents,
    applyCloudTransactions,
    setPembayaranSiswa,
    tambahSiswaSatuan,
    tambahSiswaMassal,
    tambahTransaksi,
    updateTransaksi,
    resetDemoData,
  } = useKasStore();

  const urlInfo = useMemo(() => {
    if (typeof window === 'undefined') {
      return { readOnly: false, classId: null as string | null, token: null as string | null };
    }
    const params = new URLSearchParams(window.location.search);
    const classId = params.get('classId');
    const token = params.get('token');
    const viewReadonly = params.get('view') === 'readonly';
    return {
      readOnly: Boolean(viewReadonly || (classId && token)),
      classId,
      token,
    };
  }, []);

  useEffect(() => {
    // Mode 3: Lihat Saja (Read-Only) via URL ?classId=...&token=...
    if (urlInfo.classId && urlInfo.token && isFirebaseConfigured) {
      setAuthReady(true);
      setCloudSession({
        mode: 'readonly',
        classId: urlInfo.classId,
        user: null,
        syncStatus: 'loading',
      });

      const unsub = subscribeToClass(urlInfo.classId, urlInfo.token, {
        onPengaturan: applyCloudPengaturan,
        onStudentsAndPayments: applyCloudStudents,
        onTransactions: applyCloudTransactions,
        onError: (msg) =>
          setCloudSession({
            mode: 'readonly',
            classId: urlInfo.classId,
            user: null,
            syncStatus: 'error',
            syncError: msg,
          }),
      });

      return () => unsub();
    }

    // Jika Firebase belum dikonfigurasi
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }

    // Mode Admin (Bendahara) dengan Firebase Auth
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setClassList([]);
        setCloudSession({
          mode: 'demo',
          classId: null,
          user: null,
          syncStatus: 'idle',
        });
        resetDemoData();
        setAuthReady(true);
        return;
      }

      const cloudUser = {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
      };

      setCloudSession({
        mode: 'admin',
        classId: null,
        user: cloudUser,
        syncStatus: 'loading',
      });
      setAuthReady(true);

      try {
        const { classes, activeClassId } = await ensureAdminClasses(
          fbUser.uid,
          INITIAL_PENGATURAN
        );
        setClassList(classes);
        setCloudSession({
          mode: 'admin',
          classId: activeClassId,
          user: cloudUser,
          syncStatus: 'loading',
        });
      } catch (err) {
        setCloudSession({
          mode: 'admin',
          classId: null,
          user: cloudUser,
          syncStatus: 'error',
          syncError: err instanceof Error ? err.message : 'Gagal memuat kelas.',
        });
      }
    });

    return () => unsubAuth();
  }, [
    urlInfo.classId,
    urlInfo.token,
    setCloudSession,
    setClassList,
    applyCloudPengaturan,
    applyCloudStudents,
    applyCloudTransactions,
    resetDemoData,
  ]);

  // Subscribe ke kelas aktif saat mode === 'admin' dan classId berubah
  useEffect(() => {
    if (mode !== 'admin' || !classId || !isFirebaseConfigured) return;

    const unsubClass = subscribeToClass(classId, null, {
      onPengaturan: applyCloudPengaturan,
      onStudentsAndPayments: applyCloudStudents,
      onTransactions: applyCloudTransactions,
      onError: (msg) =>
        setCloudSession({
          mode: 'admin',
          classId,
          user,
          syncStatus: 'error',
          syncError: msg,
        }),
    });

    return () => unsubClass();
  }, [
    mode,
    classId,
    user,
    setCloudSession,
    applyCloudPengaturan,
    applyCloudStudents,
    applyCloudTransactions,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const nextAbsenDefault = useMemo(
    () => siswa.reduce((max, s) => Math.max(max, s.absen), 0) + 1,
    [siswa]
  );

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#F3E8FF] border border-purple-200 mx-auto animate-pulse" />
          <p className="text-xs font-semibold text-slate-500">Memuat KasKelas...</p>
        </div>
      </div>
    );
  }

  if (!urlInfo.readOnly && !user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-dvh bg-[#FAF8F5]">
      <div className="max-w-md md:max-w-none mx-auto min-h-dvh bg-[#FAF8F5] flex flex-col md:flex-row">
        <Sidebar
          activeTab={activeTab}
          onChange={setActiveTab}
          readOnly={urlInfo.readOnly}
          onOpenCreateClass={() => setIsCreateClassOpen(true)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Header readOnly={urlInfo.readOnly} />

          {syncError && (
            <div className="mx-4 md:mx-8 mt-3 px-3.5 py-2.5 rounded-2xl bg-[#FCE7F3] border border-pink-200 text-xs font-semibold text-pink-900">
              {syncError}
            </div>
          )}

          <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 pt-4 md:pt-8 pb-24 md:pb-12">
            {/* Desktop Page Header */}
            <div className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-purple-100/80">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
                  {TAB_TITLES[activeTab].title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {TAB_TITLES[activeTab].subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#F3E8FF] text-purple-800 border border-purple-200/70">
                  {pengaturan.namaKelas} &bull; TA {pengaturan.tahunAjaran}
                </span>
              </div>
            </div>
            {activeTab === 'beranda' && (
              <BerandaTab
                readOnly={urlInfo.readOnly}
                onToast={showToast}
                onSelectSiswaForPay={(s) => setPaySiswa(s)}
              />
            )}

            {activeTab === 'iuran' && (
              <IuranSiswaTab
                readOnly={urlInfo.readOnly}
                onSelectSiswaForPay={(s) => setPaySiswa(s)}
                onOpenAddStudent={() => setIsAddStudentOpen(true)}
              />
            )}

            {activeTab === 'mutasi' && (
              <MutasiKasTab
                readOnly={urlInfo.readOnly}
                onOpenAddTransaction={() => {
                  setEditingTx(null);
                  setIsAddTxOpen(true);
                }}
                onEditTransaction={(tx) => {
                  setEditingTx(tx);
                  setIsAddTxOpen(true);
                }}
                onToast={showToast}
              />
            )}

            {activeTab === 'arsip' && (
              <ArsipTab
                readOnly={urlInfo.readOnly}
                onToast={showToast}
                onOpenCreateClass={() => setIsCreateClassOpen(true)}
                onOpenClassDetail={() => setActiveTab('beranda')}
              />
            )}

            {activeTab === 'pengaturan' && (
              <PengaturanTab
                readOnly={urlInfo.readOnly}
                onToast={showToast}
              />
            )}
          </main>
        </div>

        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* Modals */}
      {!urlInfo.readOnly && (
        <>
          <PaymentModal
            siswa={paySiswa}
            iuranPerBulan={pengaturan.iuranPerBulan}
            mulaiBulanAktif={pengaturan.mulaiBulanAktif ?? 0}
            batasBulanAktif={getEffectiveDueLimit(pengaturan)}
            onClose={() => setPaySiswa(null)}
            onSave={(id, bulan, tgl) => {
              setPembayaranSiswa(id, bulan, tgl);
              showToast('Pembayaran iuran diperbarui!');
            }}
          />

          <AddStudentModal
            isOpen={isAddStudentOpen}
            nextAbsenDefault={nextAbsenDefault}
            onClose={() => setIsAddStudentOpen(false)}
            onAddSingle={(absen, nama) => {
              tambahSiswaSatuan(absen, nama);
              showToast(`${nama} berhasil ditambahkan!`);
            }}
            onAddBulk={(raw) => {
              const count = tambahSiswaMassal(raw);
              if (count > 0) {
                showToast(`${count} siswa berhasil ditambahkan!`);
              }
              return count;
            }}
          />

          <AddTransactionModal
            isOpen={isAddTxOpen}
            editingTx={editingTx}
            kategoriMasuk={pengaturan.kategoriMasuk}
            kategoriKeluar={pengaturan.kategoriKeluar}
            onClose={() => {
              setIsAddTxOpen(false);
              setEditingTx(null);
            }}
            onAdd={(data) => {
              tambahTransaksi(data);
              showToast('Transaksi berhasil dicatat!');
            }}
            onUpdate={(id, data) => {
              updateTransaksi(id, data);
              showToast('Transaksi berhasil diperbarui!');
            }}
          />

          <CreateClassModal
            isOpen={isCreateClassOpen}
            defaultIuran={pengaturan.iuranPerBulan}
            currentClassName={`${pengaturan.namaKelas} (${pengaturan.tahunAjaran})`}
            activeStudentCount={siswa.filter((s) => s.aktif).length}
            onClose={() => setIsCreateClassOpen(false)}
            onCreate={async ({
              namaKelas,
              tahunAjaran,
              iuranPerBulan,
              mulaiBulanAktif,
              batasBulanAktif,
              autoBulanAktif,
              copyStudents,
              archiveCurrent,
            }) => {
              if (!user) return;
              if (archiveCurrent && classId) {
                await fsUpdatePengaturan(classId, { ...pengaturan, arsip: true });
              }
              const created = await createAdminClass(user.uid, {
                namaKelas,
                tahunAjaran,
                iuranPerBulan,
                mulaiBulanAktif,
                batasBulanAktif,
                autoBulanAktif,
                kategoriMasuk: pengaturan.kategoriMasuk,
                kategoriKeluar: pengaturan.kategoriKeluar,
                copyStudents: copyStudents ? siswa : undefined,
              });
              const updatedList = [
                created,
                ...classList.map((c) =>
                  archiveCurrent && c.id === classId ? { ...c, arsip: true } : c
                ),
              ];
              setClassList(updatedList);
              setCloudSession({
                mode: 'admin',
                classId: created.id,
                user,
                syncStatus: 'loading',
              });
              showToast(`Kelas ${namaKelas} (${tahunAjaran}) berhasil dibuat!`);
            }}
          />
        </>
      )}

      <Toast message={toastMsg} />
    </div>
  );
}

export default App;
