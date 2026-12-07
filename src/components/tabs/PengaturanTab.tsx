import { useState, useEffect } from 'react';
import {
  Save,
  Plus,
  X,
  Share2,
  Copy,
  UserCheck,
  UserX,
  RotateCcw,
  LogOut,
  LogIn,
  Cloud,
  FolderPlus,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../../lib/firebase';
import { useKasStore } from '../../store/useKasStore';
import { BULAN_PANJANG, TipeTransaksi } from '../../types/kas';
import {
  formatBulanDenganTahun,
  formatRibuan,
  getAutoBatasBulan,
  parseRibuan,
} from '../../utils/format';
import { TahunAjaranPicker } from '../TahunAjaranPicker';

interface PengaturanTabProps {
  readOnly?: boolean;
  onToast: (msg: string) => void;
  onOpenAuth: () => void;
  onOpenCreateClass: () => void;
}

export function PengaturanTab({
  readOnly,
  onToast,
  onOpenAuth,
  onOpenCreateClass,
}: PengaturanTabProps) {
  const {
    mode,
    classId,
    classList,
    user,
    pengaturan,
    siswa,
    switchActiveClass,
    updatePengaturan,
    tambahKategori,
    hapusKategori,
    toggleAktifSiswa,
    resetDemoData,
  } = useKasStore();

  const [namaKelas, setNamaKelas] = useState(pengaturan.namaKelas);
  const [tahunAjaran, setTahunAjaran] = useState(pengaturan.tahunAjaran);
  const [iuranPerBulan, setIuranPerBulan] = useState(
    formatRibuan(String(pengaturan.iuranPerBulan))
  );
  const [mulaiBulanAktif, setMulaiBulanAktif] = useState(
    pengaturan.mulaiBulanAktif ?? 0
  );
  const [batasBulanAktif, setBatasBulanAktif] = useState(
    pengaturan.batasBulanAktif
  );
  const [autoBulanAktif, setAutoBulanAktif] = useState(
    pengaturan.autoBulanAktif !== false
  );

  const [newKatMasuk, setNewKatMasuk] = useState('');
  const [newKatKeluar, setNewKatKeluar] = useState('');

  useEffect(() => {
    setNamaKelas(pengaturan.namaKelas);
    setTahunAjaran(pengaturan.tahunAjaran);
    setIuranPerBulan(formatRibuan(String(pengaturan.iuranPerBulan)));
    setMulaiBulanAktif(pengaturan.mulaiBulanAktif ?? 0);
    setBatasBulanAktif(pengaturan.batasBulanAktif);
    setAutoBulanAktif(pengaturan.autoBulanAktif !== false);
  }, [pengaturan]);

  const shareUrl =
    typeof window !== 'undefined'
      ? mode === 'admin' && classId
        ? `${window.location.origin}${window.location.pathname}?classId=${classId}&token=${pengaturan.shareToken}`
        : `${window.location.origin}${window.location.pathname}?view=readonly&token=${pengaturan.shareToken}`
      : `https://kaskelas.app/?view=readonly&token=${pengaturan.shareToken}`;

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    updatePengaturan({
      namaKelas: namaKelas.trim() || 'Kelas 1A',
      tahunAjaran: tahunAjaran.trim() || '2026/2027',
      iuranPerBulan: Math.max(1000, parseRibuan(iuranPerBulan) || 10000),
      mulaiBulanAktif,
      autoBulanAktif,
      batasBulanAktif: autoBulanAktif
        ? getAutoBatasBulan(tahunAjaran)
        : batasBulanAktif,
    });
    onToast('Pengaturan kelas disimpan!');
  };

  const handleAddKat = (tipe: TipeTransaksi) => {
    if (readOnly) return;
    const val = tipe === 'masuk' ? newKatMasuk : newKatKeluar;
    if (!val.trim()) return;
    tambahKategori(tipe, val);
    if (tipe === 'masuk') setNewKatMasuk('');
    else setNewKatKeluar('');
    onToast('Kategori ditambahkan!');
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      onToast('Link Lihat Saja disalin!');
    } catch {
      onToast('Gagal menyalin link.');
    }
  };

  const sortedSiswa = [...siswa].sort((a, b) => a.absen - b.absen);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* Kelola Kelas & Arsip Tahun Ajaran (Mode Admin Cloud) */}
      {!readOnly && mode === 'admin' && (
        <section className="lg:col-span-2 rounded-3xl p-4 bg-white border border-purple-100 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Kelola Kelas &amp; Arsip Tahun Ajaran
              </h2>
              <p className="text-[11px] text-slate-500">
                Buat kelas baru saat ganti Tahun Ajaran atau rolling wali kelas agar data lama tetap aman tersimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              Buat Kelas / TA Baru
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={classId ?? ''}
              onChange={(e) => switchActiveClass(e.target.value)}
              className="flex-1 bg-[#FAF8F5] border border-purple-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas} &bull; TA {c.tahunAjaran}
                  {c.arsip ? ' (Arsip)' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const nextArsip = !pengaturan.arsip;
                updatePengaturan({ arsip: nextArsip });
                onToast(
                  nextArsip
                    ? 'Kelas ditandai sebagai Arsip.'
                    : 'Kelas diaktifkan kembali.'
                );
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border transition cursor-pointer shrink-0 ${
                pengaturan.arsip
                  ? 'bg-[#D1FAE5] text-emerald-900 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {pengaturan.arsip ? (
                <>
                  <ArchiveRestore className="w-4 h-4" />
                  Aktifkan Kembali
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4" />
                  Tandai Arsip
                </>
              )}
            </button>
          </div>

          {pengaturan.arsip && (
            <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Kelas ini berstatus Arsip — seluruh riwayat iuran &amp; mutasi tetap tersimpan aman dan masih dapat di-export ke Excel.
            </p>
          )}
        </section>
      )}

      {/* Form Identitas & Iuran Kelas */}
      <form
        onSubmit={handleSaveGeneral}
        className="rounded-3xl p-4 bg-white border border-purple-100 shadow-2xs space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-800">Pengaturan Kelas</h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Nama Kelas
            </label>
            <input
              type="text"
              disabled={readOnly}
              value={namaKelas}
              onChange={(e) => setNamaKelas(e.target.value)}
              className="w-full bg-[#FAF8F5] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Tahun Ajaran
            </label>
            <TahunAjaranPicker
              compact
              disabled={readOnly}
              value={tahunAjaran}
              onChange={setTahunAjaran}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Iuran / Bulan (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                disabled={readOnly}
                value={iuranPerBulan}
                onChange={(e) => setIuranPerBulan(formatRibuan(e.target.value))}
                className="w-full bg-[#FAF8F5] border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-60"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Mulai Tagihan dari Bulan
            </label>
            <select
              disabled={readOnly}
              value={mulaiBulanAktif}
              onChange={(e) => setMulaiBulanAktif(Number(e.target.value))}
              className="w-full bg-[#FAF8F5] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-60"
            >
              {BULAN_PANJANG.map((b, idx) => (
                <option key={b} value={idx}>
                  {formatBulanDenganTahun(idx, tahunAjaran)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Batas Bulan Aktif
            </label>
            <select
              disabled={readOnly || autoBulanAktif}
              value={
                autoBulanAktif
                  ? getAutoBatasBulan(tahunAjaran)
                  : batasBulanAktif
              }
              onChange={(e) => setBatasBulanAktif(Number(e.target.value))}
              className="w-full bg-[#FAF8F5] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-60"
            >
              {BULAN_PANJANG.map((b, idx) => (
                <option key={b} value={idx}>
                  s.d. {formatBulanDenganTahun(idx, tahunAjaran)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            disabled={readOnly}
            checked={autoBulanAktif}
            onChange={(e) => setAutoBulanAktif(e.target.checked)}
            className="rounded accent-purple-600"
          />
          <span>Otomatis ikuti bulan berjalan kalender</span>
        </label>

        {!readOnly && (
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Simpan Pengaturan
          </button>
        )}
      </form>

      {/* Kelola Kategori Transaksi */}
      <section className="rounded-3xl p-4 bg-white border border-purple-100 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Kategori Transaksi</h2>

        {/* Pemasukan */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-emerald-700">Pemasukan Lain</p>
          <div className="flex flex-wrap gap-1.5">
            {pengaturan.kategoriMasuk.map((kat) => (
              <span
                key={kat}
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#D1FAE5]/70 text-emerald-900"
              >
                {kat}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => hapusKategori('masuk', kat)}
                    className="hover:text-pink-700 cursor-pointer"
                    aria-label={`Hapus kategori ${kat}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          {!readOnly && (
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                placeholder="Tambah kategori masuk..."
                value={newKatMasuk}
                onChange={(e) => setNewKatMasuk(e.target.value)}
                className="flex-1 bg-[#FAF8F5] border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
              <button
                type="button"
                onClick={() => handleAddKat('masuk')}
                className="px-3 py-1.5 rounded-xl bg-[#D1FAE5] text-emerald-900 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Pengeluaran */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold text-pink-700">Pengeluaran</p>
          <div className="flex flex-wrap gap-1.5">
            {pengaturan.kategoriKeluar.map((kat) => (
              <span
                key={kat}
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FCE7F3]/80 text-pink-900"
              >
                {kat}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => hapusKategori('keluar', kat)}
                    className="hover:text-pink-700 cursor-pointer"
                    aria-label={`Hapus kategori ${kat}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          {!readOnly && (
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                placeholder="Tambah kategori keluar..."
                value={newKatKeluar}
                onChange={(e) => setNewKatKeluar(e.target.value)}
                className="flex-1 bg-[#FAF8F5] border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
              <button
                type="button"
                onClick={() => handleAddKat('keluar')}
                className="px-3 py-1.5 rounded-xl bg-[#FCE7F3] text-pink-900 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Kelola / Nonaktifkan Siswa Pindah */}
      <section className="rounded-3xl p-4 bg-white border border-purple-100 shadow-2xs space-y-2.5">
        <div>
          <h2 className="text-sm font-bold text-slate-800">
            Status Siswa (Aktif / Pindah)
          </h2>
          <p className="text-[11px] text-slate-500">
            Nonaktifkan siswa yang pindah agar tidak dihitung dalam tunggakan.
          </p>
        </div>

        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {sortedSiswa.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#FAF8F5] border border-slate-100"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold text-purple-700 w-5">
                  #{s.absen}
                </span>
                <span
                  className={`text-xs font-semibold truncate ${
                    s.aktif ? 'text-slate-800' : 'text-slate-400 line-through'
                  }`}
                >
                  {s.nama}
                </span>
              </div>

              <button
                type="button"
                disabled={readOnly}
                onClick={() => toggleAktifSiswa(s.id)}
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition cursor-pointer disabled:opacity-60 ${
                  s.aktif
                    ? 'bg-[#D1FAE5] text-emerald-800'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {s.aktif ? (
                  <>
                    <UserCheck className="w-3 h-3" />
                    Aktif
                  </>
                ) : (
                  <>
                    <UserX className="w-3 h-3" />
                    Pindah
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Bagikan Link Lihat Saja */}
      <section className="rounded-3xl p-4 bg-gradient-to-br from-[#F3E8FF] to-[#DBEAFE] border border-purple-200/70 space-y-2.5">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-purple-700" />
          <h2 className="text-sm font-bold text-slate-800">
            Bagikan Link Lihat Saja
          </h2>
        </div>
        <p className="text-[11px] text-slate-600">
          Wali murid dapat memantau saldo kas dan status iuran tanpa bisa mengubah data.
        </p>
        <div className="flex items-center gap-2 bg-white/90 rounded-2xl p-2 border border-purple-200/60">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-[11px] font-medium text-slate-600 focus:outline-none truncate px-1"
          />
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold shrink-0 transition cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Salin Link
          </button>
        </div>
      </section>

      {/* Akun & Mode Sinkronisasi */}
      {!readOnly && (
        <section className="rounded-3xl p-4 bg-white border border-purple-100 shadow-2xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Cloud className="w-4 h-4 text-purple-600 shrink-0" />
              {mode === 'admin' && user ? 'Mode Admin (Cloud)' : 'Mode Demo (Lokal)'}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {mode === 'admin' && user
                ? user.email ?? user.displayName ?? 'Tersinkron ke Firestore'
                : isFirebaseConfigured
                  ? 'Masuk untuk sinkronisasi real-time antar perangkat'
                  : 'Isi .env Firebase untuk mengaktifkan mode cloud'}
            </p>
          </div>
          {mode === 'admin' && user && auth ? (
            <button
              type="button"
              onClick={() => {
                void signOut(auth!);
                onToast('Keluar dari akun admin.');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-50 text-pink-700 text-xs font-bold border border-pink-200 shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F3E8FF] text-purple-800 text-xs font-bold border border-purple-200 shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk
            </button>
          )}
        </section>
      )}

      {/* Reset Demo Data */}
      {!readOnly && mode === 'demo' && (
        <button
          type="button"
          onClick={() => {
            resetDemoData();
            onToast('Data demo berhasil direset!');
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-500 hover:text-slate-700 text-xs font-semibold transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Data Demo Awal
        </button>
      )}
    </div>
  );
}
