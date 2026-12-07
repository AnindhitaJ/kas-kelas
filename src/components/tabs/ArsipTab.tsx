import {
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Eye,
  FolderPlus,
  HardDrive,
} from 'lucide-react';
import { useKasStore } from '../../store/useKasStore';
import { fsUpdatePengaturan } from '../../lib/firestoreSync';

interface ArsipTabProps {
  readOnly?: boolean;
  onToast: (msg: string) => void;
  onOpenCreateClass: () => void;
  onOpenClassDetail: () => void;
}

export function ArsipTab({
  readOnly,
  onToast,
  onOpenCreateClass,
  onOpenClassDetail,
}: ArsipTabProps) {
  const {
    mode,
    classId,
    classList,
    pengaturan,
    switchActiveClass,
    updatePengaturan,
    setClassList,
  } = useKasStore();

  const activeClasses = classList.filter((c) => !c.arsip);
  const archivedClasses = classList.filter((c) => c.arsip);

  const handleToggleArchive = async (targetId: string, nextArsip: boolean) => {
    if (targetId === classId) {
      updatePengaturan({ arsip: nextArsip });
    } else {
      // Update local classList & Firestore if different class
      setClassList(
        classList.map((c) =>
          c.id === targetId ? { ...c, arsip: nextArsip } : c
        )
      );
      await fsUpdatePengaturan(targetId, {
        ...pengaturan,
        namaKelas:
          classList.find((c) => c.id === targetId)?.namaKelas ??
          pengaturan.namaKelas,
        tahunAjaran:
          classList.find((c) => c.id === targetId)?.tahunAjaran ??
          pengaturan.tahunAjaran,
        arsip: nextArsip,
      });
    }
    onToast(
      nextArsip
        ? 'Kelas dipindahkan ke Arsip.'
        : 'Kelas diaktifkan kembali.'
    );
  };

  if (mode === 'demo') {
    return (
      <div className="rounded-3xl p-6 bg-white border border-purple-100 shadow-2xs text-center space-y-2">
        <div className="w-11 h-11 rounded-2xl bg-[#F3E8FF] text-purple-700 flex items-center justify-center mx-auto">
          <HardDrive className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">
          Arsip Tahun Ajaran Tersedia di Mode Cloud
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Masuk dengan akun admin bendahara untuk menyimpan banyak kelas, membuat Tahun Ajaran baru, dan mengarsipkan kelas lama tanpa kehilangan data.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <div className="rounded-3xl p-4 md:p-5 bg-gradient-to-r from-[#F3E8FF] to-[#DBEAFE] border border-purple-200/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Data Kelas &amp; Arsip Tahun Ajaran
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Kelas yang diarsipkan tetap tersimpan aman dan bisa dibuka kembali kapan saja.
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={onOpenCreateClass}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            Buat Kelas / TA Baru
          </button>
        )}
      </div>

      {/* Section 1: Kelas Aktif */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800">Kelas Aktif</h4>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-emerald-800">
            {activeClasses.length} kelas
          </span>
        </div>

        {activeClasses.length === 0 ? (
          <div className="rounded-2xl p-5 bg-white border border-purple-100 text-center text-xs text-slate-500">
            Tidak ada kelas aktif. Aktifkan dari arsip atau buat kelas baru.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeClasses.map((c) => {
              const isCurrent = c.id === classId;
              return (
                <div
                  key={c.id}
                  className={`rounded-2xl p-4 bg-white border shadow-2xs flex flex-col justify-between gap-3 ${
                    isCurrent ? 'border-purple-300 ring-2 ring-purple-100' : 'border-purple-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-slate-800">
                        {c.namaKelas}
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        Tahun Ajaran {c.tahunAjaran}
                      </p>
                    </div>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#F3E8FF] text-purple-800">
                        <CheckCircle2 className="w-3 h-3" />
                        Sedang Dibuka
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isCurrent) switchActiveClass(c.id);
                        onOpenClassDetail();
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#E0E7FF] hover:bg-indigo-200/70 text-indigo-900 text-xs font-bold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Buka Kelas
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => void handleToggleArchive(c.id, true)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Arsip Tahun Ajaran */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800">
            Arsip Tahun Ajaran
          </h4>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
            {archivedClasses.length} arsip
          </span>
        </div>

        {archivedClasses.length === 0 ? (
          <div className="rounded-2xl p-5 bg-white border border-purple-100 text-center text-xs text-slate-500">
            Belum ada kelas yang diarsipkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {archivedClasses.map((c) => {
              const isCurrent = c.id === classId;
              return (
                <div
                  key={c.id}
                  className={`rounded-2xl p-4 bg-white/80 border shadow-2xs flex flex-col justify-between gap-3 ${
                    isCurrent ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-slate-700">
                        {c.namaKelas}
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        Tahun Ajaran {c.tahunAjaran}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                      <Archive className="w-3 h-3" />
                      {isCurrent ? 'Arsip (Dibuka)' : 'Arsip'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isCurrent) switchActiveClass(c.id);
                        onOpenClassDetail();
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Lihat Data / Export
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => void handleToggleArchive(c.id, false)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#D1FAE5] hover:bg-emerald-200/80 text-emerald-900 text-xs font-bold transition cursor-pointer"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        Aktifkan
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
