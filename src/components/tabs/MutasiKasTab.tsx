import { useMemo, useState } from 'react';
import {
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  Pencil,
  Filter,
} from 'lucide-react';
import { hitungRingkasanKas, useKasStore } from '../../store/useKasStore';
import { Transaksi } from '../../types/kas';
import { formatRupiah, formatTanggalPendek } from '../../utils/format';

interface MutasiKasTabProps {
  readOnly?: boolean;
  onOpenAddTransaction: () => void;
  onEditTransaction: (tx: Transaksi) => void;
  onToast: (msg: string) => void;
}

export function MutasiKasTab({
  readOnly,
  onOpenAddTransaction,
  onEditTransaction,
  onToast,
}: MutasiKasTabProps) {
  const { transaksi, siswa, pengaturan, hapusTransaksi } = useKasStore();
  const [filterKategori, setFilterKategori] = useState<string>('semua');
  const [filterMetode, setFilterMetode] = useState<string>('semua');

  const ringkasan = useMemo(
    () => hitungRingkasanKas(siswa, transaksi, pengaturan),
    [siswa, transaksi, pengaturan]
  );

  const allKategori = useMemo(() => {
    const set = new Set<string>([
      ...pengaturan.kategoriMasuk,
      ...pengaturan.kategoriKeluar,
      ...transaksi.map((t) => t.kategori),
    ]);
    return Array.from(set);
  }, [pengaturan.kategoriMasuk, pengaturan.kategoriKeluar, transaksi]);

  // Hitung saldo berjalan secara kronologis (dari transaksi terlama ke terbaru),
  // dimulai dari total iuran siswa yang terkumpul sebagai basis kas kelas.
  const transaksiWithSaldo = useMemo(() => {
    const sortedAsc = [...transaksi].sort((a, b) =>
      a.tanggal.localeCompare(b.tanggal)
    );
    let running = ringkasan.totalIuranTerkumpul;
    const mapped = sortedAsc.map((t) => {
      running += t.tipe === 'masuk' ? t.nominal : -t.nominal;
      return { ...t, saldoBerjalan: running };
    });
    return mapped.reverse();
  }, [transaksi, ringkasan.totalIuranTerkumpul]);

  const filtered = useMemo(() => {
    return transaksiWithSaldo.filter((t) => {
      if (filterKategori !== 'semua' && t.kategori !== filterKategori) {
        return false;
      }
      if (filterMetode !== 'semua' && t.metode !== filterMetode) {
        return false;
      }
      return true;
    });
  }, [transaksiWithSaldo, filterKategori, filterMetode]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Header Summary + CTA */}
        <div className="rounded-2xl p-4 bg-gradient-to-r from-[#F3E8FF] to-[#DBEAFE] border border-purple-200/70 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-purple-900/75">
              Saldo Kas Saat Ini
            </p>
            <p className="text-xl font-extrabold text-slate-800">
              {formatRupiah(ringkasan.saldoKasSaatIni)}
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={onOpenAddTransaction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Catat Transaksi
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-3 border border-purple-100 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Filter className="w-3.5 h-3.5 text-purple-600" />
            Filter Transaksi
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="bg-[#FAF8F5] border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              <option value="semua">Semua Kategori</option>
              {allKategori.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              value={filterMetode}
              onChange={(e) => setFilterMetode(e.target.value)}
              className="bg-[#FAF8F5] border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              <option value="semua">Semua Metode</option>
              <option value="Cash">Cash</option>
              <option value="Transfer">Transfer</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transaction List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filtered.length === 0 ? (
          <div className="lg:col-span-2 rounded-2xl p-6 bg-white border border-purple-100 text-center text-xs text-slate-500">
            Belum ada transaksi yang sesuai filter.
          </div>
        ) : (
          filtered.map((t) => {
            const isMasuk = t.tipe === 'masuk';
            return (
              <div
                key={t.id}
                className="rounded-2xl p-3.5 bg-white border border-purple-100 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                        isMasuk
                          ? 'bg-[#D1FAE5] text-emerald-700'
                          : 'bg-[#FCE7F3] text-pink-700'
                      }`}
                    >
                      {isMasuk ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 leading-snug">
                        {t.deskripsi}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3E8FF] text-purple-800">
                          {t.kategori}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {t.metode}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {formatTanggalPendek(t.tanggal)} &bull; PIC: {t.pic}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold ${
                        isMasuk ? 'text-emerald-700' : 'text-pink-700'
                      }`}
                    >
                      {isMasuk ? '+' : '-'}
                      {formatRupiah(t.nominal)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                      Saldo: {formatRupiah(t.saldoBerjalan)}
                    </p>
                  </div>
                </div>

                {!readOnly && (
                  <div className="flex justify-end gap-3 pt-1.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onEditTransaction(t)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-600 hover:text-purple-800 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        hapusTransaksi(t.id);
                        onToast('Transaksi dihapus.');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-pink-600 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
