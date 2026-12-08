import { useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  Lightbulb,
  Wallet,
} from 'lucide-react';
import {
  BULAN_PENDEK,
  PengaturanKelas,
  Siswa,
  Transaksi,
} from '../types/kas';
import { RingkasanKas } from '../utils/whatsapp';
import { formatRupiah } from '../utils/format';
import { getEffectiveDueLimit } from '../store/useKasStore';

interface KasAnalyticsProps {
  pengaturan: PengaturanKelas;
  siswa: Siswa[];
  transaksi: Transaksi[];
  ringkasan: RingkasanKas;
}

export function KasAnalytics({
  pengaturan,
  siswa,
  transaksi,
  ringkasan,
}: KasAnalyticsProps) {
  const analytics = useMemo(() => {
    const activeStudents = siswa.filter((s) => s.aktif);
    const mulaiKelas = pengaturan.mulaiBulanAktif ?? 0;
    const batas = getEffectiveDueLimit(pengaturan);

    // 1. Kolektibilitas Iuran pada periode tagihan aktif
    let totalTagihanBulan = 0;
    let totalTerbayarBulan = 0;
    for (const s of activeStudents) {
      const start = Math.max(s.mulaiBulanTagihan ?? 0, mulaiKelas);
      for (let m = start; m <= batas; m++) {
        totalTagihanBulan++;
        if (s.pembayaran[m]) totalTerbayarBulan++;
      }
    }
    const persenKolektibilitas =
      totalTagihanBulan > 0
        ? Math.round((totalTerbayarBulan / totalTagihanBulan) * 100)
        : 100;

    // 2. Pembayaran per bulan (Jul..Jun)
    const perBulan = BULAN_PENDEK.map((label, idx) => {
      const paidCount = activeStudents.filter((s) =>
        Boolean(s.pembayaran[idx])
      ).length;
      const isActivePeriod = idx >= mulaiKelas && idx <= batas;
      return {
        label,
        paidCount,
        pct:
          activeStudents.length > 0
            ? Math.round((paidCount / activeStudents.length) * 100)
            : 0,
        isActivePeriod,
      };
    });

    // 3. Kategori pengeluaran terbesar & metode pembayaran
    const keluarByKat: Record<string, number> = {};
    let totalCash = 0;
    let totalTransfer = 0;
    for (const t of transaksi) {
      if (t.tipe === 'keluar') {
        keluarByKat[t.kategori] = (keluarByKat[t.kategori] ?? 0) + t.nominal;
      }
      if (t.metode === 'Cash') totalCash += t.nominal;
      else totalTransfer += t.nominal;
    }

    const sortedKat = Object.entries(keluarByKat).sort((a, b) => b[1] - a[1]);
    const topKategoriKeluar = sortedKat[0] ?? null;

    // 4. Rasio pengeluaran vs total pemasukan
    const totalPemasukan =
      ringkasan.totalIuranTerkumpul + ringkasan.pemasukanLain;
    const rasioPengeluaran =
      totalPemasukan > 0
        ? Math.round((ringkasan.totalPengeluaran / totalPemasukan) * 100)
        : 0;

    const potensiSaldoMaks =
      ringkasan.saldoKasSaatIni + ringkasan.totalTunggakan;

    // 5. Rekomendasi / Insight otomatis
    const insights: string[] = [];
    if (activeStudents.length === 0) {
      insights.push(
        'Belum ada siswa aktif. Tambahkan daftar siswa di tab Iuran Siswa untuk mulai memantau kolektibilitas.'
      );
    } else if (persenKolektibilitas >= 85) {
      insights.push(
        `Kolektibilitas iuran sangat baik (${persenKolektibilitas}%). Mayoritas siswa tertib membayar tepat waktu.`
      );
    } else if (persenKolektibilitas >= 50) {
      insights.push(
        `Kolektibilitas iuran berada di ${persenKolektibilitas}%. Masih ada ${ringkasan.siswaBelumLunas} siswa yang perlu diingatkan.`
      );
    } else {
      insights.push(
        `Kolektibilitas iuran baru ${persenKolektibilitas}%. Disarankan mengirim pengingat via tombol "Salin Rekap WA".`
      );
    }

    if (topKategoriKeluar && ringkasan.totalPengeluaran > 0) {
      const share = Math.round(
        (topKategoriKeluar[1] / ringkasan.totalPengeluaran) * 100
      );
      insights.push(
        `Pos pengeluaran terbesar: ${topKategoriKeluar[0]} (${formatRupiah(topKategoriKeluar[1])} atau ${share}% dari total pengeluaran).`
      );
    }

    if (ringkasan.totalTunggakan > 0) {
      insights.push(
        `Jika seluruh tunggakan tertagih, saldo kas berpotensi mencapai ${formatRupiah(potensiSaldoMaks)}.`
      );
    }

    return {
      activeCount: activeStudents.length,
      totalTagihanBulan,
      totalTerbayarBulan,
      persenKolektibilitas,
      perBulan,
      topKategoriKeluar,
      totalCash,
      totalTransfer,
      rasioPengeluaran,
      potensiSaldoMaks,
      insights,
    };
  }, [pengaturan, siswa, transaksi, ringkasan]);

  return (
    <section className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-purple-600" />
          Analisa Keuangan Kelas
        </h2>
        <span className="text-[11px] font-semibold text-slate-500">
          Otomatis dari data terkini
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Kolektibilitas Iuran */}
        <div className="rounded-2xl p-4 bg-white border border-purple-100 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              Kolektibilitas Iuran
            </span>
            <span className="font-extrabold text-purple-800">
              {analytics.persenKolektibilitas}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                analytics.persenKolektibilitas >= 80
                  ? 'bg-emerald-400'
                  : analytics.persenKolektibilitas >= 50
                    ? 'bg-amber-400'
                    : 'bg-pink-400'
              }`}
              style={{ width: `${analytics.persenKolektibilitas}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            {analytics.totalTerbayarBulan} dari {analytics.totalTagihanBulan}{' '}
            tagihan bulan aktif lunas
          </p>
        </div>

        {/* Rasio Pengeluaran */}
        <div className="rounded-2xl p-4 bg-white border border-purple-100 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <PieChart className="w-3.5 h-3.5 text-pink-600" />
              Rasio Pengeluaran
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                analytics.rasioPengeluaran <= 60
                  ? 'bg-[#D1FAE5] text-emerald-800'
                  : analytics.rasioPengeluaran <= 90
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-[#FCE7F3] text-pink-800'
              }`}
            >
              {analytics.rasioPengeluaran}% terpakai
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-800">
            {analytics.topKategoriKeluar
              ? `Terbesar: ${analytics.topKategoriKeluar[0]}`
              : 'Belum ada pengeluaran'}
          </p>
          <p className="text-[11px] text-slate-500">
            Transaksi Cash: {formatRupiah(analytics.totalCash)} &bull; Transfer:{' '}
            {formatRupiah(analytics.totalTransfer)}
          </p>
        </div>

        {/* Proyeksi Saldo */}
        <div className="rounded-2xl p-4 bg-white border border-purple-100 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-indigo-600" />
              Proyeksi Saldo Maksimal
            </span>
          </div>
          <p className="text-lg font-extrabold text-indigo-900">
            {formatRupiah(analytics.potensiSaldoMaks)}
          </p>
          <p className="text-[11px] text-slate-500">
            Saldo saat ini + tunggakan ({formatRupiah(ringkasan.totalTunggakan)})
          </p>
        </div>
      </div>

      {/* Grafik Pembayaran per Bulan (Jul-Jun) + Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Mini Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl p-4 bg-white border border-purple-100 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-slate-700">
              Tren Pembayaran Siswa per Bulan
            </p>
            <span className="text-[10px] font-semibold text-slate-400">
              % dari {analytics.activeCount} siswa aktif
            </span>
          </div>
          <div className="grid grid-cols-12 gap-1.5 items-end h-28 pt-2">
            {analytics.perBulan.map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center justify-end h-full gap-1"
                title={`${item.label}: ${item.paidCount}/${analytics.activeCount} siswa (${item.pct}%)`}
              >
                <span
                  className={`text-[9px] font-bold h-3.5 leading-none flex items-center justify-center ${
                    item.paidCount > 0 ? 'text-slate-500' : 'opacity-0'
                  }`}
                >
                  {item.paidCount}
                </span>
                <div className="w-full flex-1 bg-slate-100 rounded-lg flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-lg transition-all ${
                      item.isActivePeriod
                        ? item.pct >= 80
                          ? 'bg-emerald-400'
                          : 'bg-purple-400'
                        : 'bg-indigo-300'
                    }`}
                    style={{ height: `${Math.max(item.pct, item.paidCount > 0 ? 12 : 0)}%` }}
                  />
                </div>
                <span
                  className={`text-[9px] font-bold ${
                    item.isActivePeriod ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Kesimpulan & Rekomendasi */}
        <div className="lg:col-span-5 rounded-2xl p-4 bg-gradient-to-br from-[#F3E8FF]/70 to-[#DBEAFE]/60 border border-purple-200/70 space-y-2.5">
          <p className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Kesimpulan &amp; Rekomendasi
          </p>
          <ul className="space-y-2">
            {analytics.insights.map((text, idx) => (
              <li
                key={idx}
                className="text-xs text-slate-700 leading-relaxed bg-white/75 rounded-xl px-3 py-2 border border-white"
              >
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
