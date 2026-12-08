import { useState, useEffect } from 'react';
import { X, Check, Calendar, Sparkles } from 'lucide-react';
import { BULAN_PENDEK, Siswa } from '../../types/kas';
import { formatRupiah, getTodayISO } from '../../utils/format';

interface PaymentModalProps {
  siswa: Siswa | null;
  iuranPerBulan: number;
  mulaiBulanAktif?: number;
  batasBulanAktif: number;
  onClose: () => void;
  onSave: (siswaId: string, bulanTercentang: number[], tanggalBayar: string) => void;
}

export function PaymentModal({
  siswa,
  iuranPerBulan,
  mulaiBulanAktif = 0,
  batasBulanAktif,
  onClose,
  onSave,
}: PaymentModalProps) {
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);
  const [tanggalBayar, setTanggalBayar] = useState<string>(getTodayISO());

  useEffect(() => {
    if (siswa) {
      const paid = Object.keys(siswa.pembayaran).map((k) => Number(k));
      setSelectedMonths(paid);
      setTanggalBayar(getTodayISO());
    }
  }, [siswa]);

  if (!siswa) return null;

  const toggleMonth = (idx: number) => {
    setSelectedMonths((prev) =>
      prev.includes(idx) ? prev.filter((m) => m !== idx) : [...prev, idx]
    );
  };

  const mulaiKelas = Math.max(siswa.mulaiBulanTagihan ?? 0, mulaiBulanAktif);

  const handleCheckUntilActive = () => {
    if (batasBulanAktif < 0) return;
    const next = new Set(selectedMonths);
    for (let i = mulaiKelas; i <= batasBulanAktif; i++) next.add(i);
    setSelectedMonths(Array.from(next));
  };

  const handleCheckAllYear = () => {
    setSelectedMonths(BULAN_PENDEK.map((_, i) => i));
  };

  const newlyCheckedCount = selectedMonths.filter(
    (m) => !siswa.pembayaran[m]
  ).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(siswa.id, selectedMonths, tanggalBayar);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-purple-100 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between mb-4">
          <div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3E8FF] text-purple-700">
              Absen #{siswa.absen}
            </span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">{siswa.nama}</h3>
            <p className="text-xs text-slate-500">
              Ketuk bulan untuk menandai sudah bayar ({formatRupiah(iuranPerBulan)}/bln)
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tanggal Bayar */}
          <div className="bg-white rounded-2xl p-3 border border-purple-100 flex items-center justify-between gap-3">
            <label htmlFor="tgl-bayar" className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Calendar className="w-4 h-4 text-purple-600" />
              Tanggal Bayar
            </label>
            <input
              id="tgl-bayar"
              type="date"
              value={tanggalBayar}
              onChange={(e) => setTanggalBayar(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-[#FAF8F5] border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-300"
              required
            />
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2">
            {batasBulanAktif >= 0 && (
              <button
                type="button"
                onClick={handleCheckUntilActive}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold py-2 px-3 rounded-xl bg-[#D1FAE5] text-emerald-800 hover:bg-emerald-200/80 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Lunas s.d. {BULAN_PENDEK[batasBulanAktif]}
              </button>
            )}
            <button
              type="button"
              onClick={handleCheckAllYear}
              className="flex-1 text-xs font-semibold py-2 px-3 rounded-xl bg-[#E0E7FF] text-indigo-800 hover:bg-indigo-200/80 transition cursor-pointer"
            >
              Lunas 1 Tahun
            </button>
          </div>

          {/* 12 Month Grid */}
          <div className="grid grid-cols-4 gap-2">
            {BULAN_PENDEK.map((bulan, idx) => {
              const isChecked = selectedMonths.includes(idx);
              const isDue = idx >= mulaiKelas && idx <= batasBulanAktif;
              return (
                <button
                  key={bulan}
                  type="button"
                  onClick={() => toggleMonth(idx)}
                  className={`relative flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                    isChecked
                      ? 'bg-[#D1FAE5] border-emerald-300 text-emerald-900 shadow-xs'
                      : isDue
                        ? 'bg-[#FCE7F3] border-pink-200 text-pink-800'
                        : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  <span>{bulan}</span>
                  <span className="mt-1 w-4 h-4 rounded-full flex items-center justify-center bg-white/80">
                    {isChecked && <Check className="w-3 h-3 text-emerald-700 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Summary Footer */}
          <div className="bg-[#F3E8FF]/70 rounded-2xl p-3 flex items-center justify-between text-xs">
            <span className="text-purple-900 font-medium">
              {newlyCheckedCount > 0
                ? `+${newlyCheckedCount} bulan baru dicentang`
                : `${selectedMonths.length} bulan terbayar`}
            </span>
            <span className="font-bold text-purple-900">
              {newlyCheckedCount > 0
                ? `+${formatRupiah(newlyCheckedCount * iuranPerBulan)}`
                : formatRupiah(selectedMonths.length * iuranPerBulan)}
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition cursor-pointer"
          >
            Simpan Pembayaran
          </button>
        </form>
      </div>
    </div>
  );
}
