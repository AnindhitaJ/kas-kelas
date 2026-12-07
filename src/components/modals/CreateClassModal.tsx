import { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import {
  formatBulanDenganTahun,
  formatRibuan,
  getAutoBatasBulan,
  getCurrentAcademicYear,
  parseRibuan,
} from '../../utils/format';
import { BULAN_PANJANG } from '../../types/kas';
import { TahunAjaranPicker } from '../TahunAjaranPicker';

interface CreateClassModalProps {
  isOpen: boolean;
  defaultIuran: number;
  currentClassName: string;
  activeStudentCount: number;
  onClose: () => void;
  onCreate: (params: {
    namaKelas: string;
    tahunAjaran: string;
    iuranPerBulan: number;
    mulaiBulanAktif: number;
    batasBulanAktif: number;
    autoBulanAktif: boolean;
    copyStudents: boolean;
    archiveCurrent: boolean;
  }) => Promise<void>;
}

export function CreateClassModal({
  isOpen,
  defaultIuran,
  currentClassName,
  activeStudentCount,
  onClose,
  onCreate,
}: CreateClassModalProps) {
  const initialTA = getCurrentAcademicYear();
  const [namaKelas, setNamaKelas] = useState('');
  const [tahunAjaran, setTahunAjaran] = useState(initialTA);
  const [mulaiBulanAktif, setMulaiBulanAktif] = useState(0); // Default: Juli
  const [autoBulanAktif, setAutoBulanAktif] = useState(true);
  const [batasBulanAktif, setBatasBulanAktif] = useState(
    getAutoBatasBulan(initialTA)
  );
  const [iuran, setIuran] = useState(formatRibuan(String(defaultIuran)));
  const [copyStudents, setCopyStudents] = useState(false);
  const [archiveCurrent, setArchiveCurrent] = useState(true);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaKelas.trim() || !tahunAjaran.trim()) return;
    setLoading(true);
    try {
      await onCreate({
        namaKelas: namaKelas.trim(),
        tahunAjaran: tahunAjaran.trim(),
        iuranPerBulan: Math.max(1000, parseRibuan(iuran) || defaultIuran),
        mulaiBulanAktif,
        batasBulanAktif: autoBulanAktif
          ? getAutoBatasBulan(tahunAjaran)
          : batasBulanAktif,
        autoBulanAktif,
        copyStudents,
        archiveCurrent,
      });
      setNamaKelas('');
      setMulaiBulanAktif(0);
      setAutoBulanAktif(true);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-purple-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-purple-600" />
              Buat Kelas / TA Baru
            </h3>
            <p className="text-xs text-slate-500">
              Data kelas lama tetap aman tersimpan sebagai arsip.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white text-slate-500 hover:text-slate-700 border border-slate-200 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nama Kelas Baru
              </label>
              <input
                type="text"
                placeholder="Contoh: Kelas 9.5"
                value={namaKelas}
                onChange={(e) => setNamaKelas(e.target.value)}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tahun Ajaran
              </label>
              <TahunAjaranPicker
                value={tahunAjaran}
                onChange={(ta) => {
                  setTahunAjaran(ta);
                  if (autoBulanAktif) {
                    setBatasBulanAktif(getAutoBatasBulan(ta));
                  }
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Iuran / Bulan (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={iuran}
                  onChange={(e) => setIuran(formatRibuan(e.target.value))}
                  className="w-full bg-white border border-purple-100 rounded-2xl pl-9 pr-3.5 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mulai Tagihan dari Bulan
              </label>
              <select
                value={mulaiBulanAktif}
                onChange={(e) => setMulaiBulanAktif(Number(e.target.value))}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
              >
                {BULAN_PANJANG.map((b, idx) => (
                  <option key={b} value={idx}>
                    {formatBulanDenganTahun(idx, tahunAjaran)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Bulan Terakhir Tagihan
              </label>
              <select
                disabled={autoBulanAktif}
                value={
                  autoBulanAktif
                    ? getAutoBatasBulan(tahunAjaran)
                    : batasBulanAktif
                }
                onChange={(e) => setBatasBulanAktif(Number(e.target.value))}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:opacity-60"
              >
                {BULAN_PANJANG.map((b, idx) => (
                  <option key={b} value={idx}>
                    s.d. {formatBulanDenganTahun(idx, tahunAjaran)}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={autoBulanAktif}
                onChange={(e) => setAutoBulanAktif(e.target.checked)}
                className="rounded accent-purple-600"
              />
              <span>Otomatis ikuti bulan berjalan kalender</span>
            </label>
          </div>

          <div className="space-y-2 bg-white rounded-2xl p-3 border border-purple-100">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={archiveCurrent}
                onChange={(e) => setArchiveCurrent(e.target.checked)}
                className="mt-0.5 rounded accent-purple-600"
              />
              <span>
                Tandai <strong>{currentClassName}</strong> sebagai <strong>Arsip</strong>
              </span>
            </label>

            {activeStudentCount > 0 && (
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={copyStudents}
                  onChange={(e) => setCopyStudents(e.target.checked)}
                  className="mt-0.5 rounded accent-purple-600"
                />
                <span>
                  Salin {activeStudentCount} siswa aktif dari kelas ini (cocok jika naik kelas)
                </span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Membuat Kelas...' : 'Buat Kelas Baru'}
          </button>
        </form>
      </div>
    </div>
  );
}
