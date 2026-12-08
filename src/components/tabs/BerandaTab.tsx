import { useMemo } from 'react';
import {
  Copy,
  FileSpreadsheet,
  Users,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Coins,
  ChevronRight,
} from 'lucide-react';
import {
  getBulanTunggakanSiswa,
  getEffectiveDueLimit,
  hitungRingkasanKas,
  useKasStore,
} from '../../store/useKasStore';
import { BULAN_PENDEK, Siswa } from '../../types/kas';
import { formatRupiah } from '../../utils/format';
import { generateRekapWhatsApp } from '../../utils/whatsapp';
import { exportKasExcel } from '../../lib/exportExcel';
import { KasAnalytics } from '../KasAnalytics';

interface BerandaTabProps {
  readOnly?: boolean;
  onToast: (msg: string) => void;
  onSelectSiswaForPay: (siswa: Siswa) => void;
}

export function BerandaTab({
  readOnly,
  onToast,
  onSelectSiswaForPay,
}: BerandaTabProps) {
  const { pengaturan, siswa, transaksi } = useKasStore();

  const ringkasan = useMemo(
    () => hitungRingkasanKas(siswa, transaksi, pengaturan),
    [siswa, transaksi, pengaturan]
  );

  const dueLimit = getEffectiveDueLimit(pengaturan);

  const siswaMenunggak = useMemo(() => {
    return siswa
      .filter((s) => s.aktif)
      .sort((a, b) => a.absen - b.absen)
      .map((s) => {
        const bulanTunggak = getBulanTunggakanSiswa(
          s,
          dueLimit,
          pengaturan.mulaiBulanAktif ?? 0
        );
        return {
          siswa: s,
          bulanTunggak,
          nominalTunggak: bulanTunggak.length * pengaturan.iuranPerBulan,
        };
      })
      .filter((item) => item.bulanTunggak.length > 0);
  }, [siswa, dueLimit, pengaturan.mulaiBulanAktif, pengaturan.iuranPerBulan]);

  const handleCopyWA = async () => {
    const text = generateRekapWhatsApp(pengaturan, ringkasan, siswaMenunggak);
    try {
      await navigator.clipboard.writeText(text);
      onToast('Rekap WhatsApp berhasil disalin!');
    } catch {
      onToast('Gagal menyalin ke clipboard.');
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportKasExcel(pengaturan, ringkasan, siswa, transaksi);
      onToast('Laporan Excel (.xlsx) berhasil diunduh!');
    } catch {
      onToast('Gagal mengekspor Excel.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Row 1: Hero Saldo + Tunggakan & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Hero Saldo Card */}
        <section className="lg:col-span-7 rounded-3xl p-5 md:p-6 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-[#DBEAFE] border border-purple-200/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-900/75 uppercase tracking-wider">
              Saldo Kas Saat Ini
            </span>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/85 text-purple-800 shadow-2xs">
              {formatRupiah(pengaturan.iuranPerBulan)}/bln
            </span>
          </div>
          <p className="text-3xl md:text-4xl font-extrabold text-slate-800 mt-2 tracking-tight">
            {formatRupiah(ringkasan.saldoKasSaatIni)}
          </p>

          <div className="grid grid-cols-3 gap-2.5 mt-5">
            <div className="rounded-2xl bg-white/65 backdrop-blur-xs p-2.5 border border-white/80">
              <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span className="truncate">Iuran Masuk</span>
              </p>
              <p className="text-xs md:text-sm font-extrabold text-slate-800 mt-1">
                {formatRupiah(ringkasan.totalIuranTerkumpul)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/65 backdrop-blur-xs p-2.5 border border-white/80">
              <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Masuk Lain</span>
              </p>
              <p className="text-xs md:text-sm font-extrabold text-emerald-700 mt-1">
                {formatRupiah(ringkasan.pemasukanLain)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/65 backdrop-blur-xs p-2.5 border border-white/80">
              <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                <span className="truncate">Pengeluaran</span>
              </p>
              <p className="text-xs md:text-sm font-extrabold text-pink-700 mt-1">
                {formatRupiah(ringkasan.totalPengeluaran)}
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Total Tunggakan + Action Buttons */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="flex-1 rounded-3xl p-5 bg-[#FCE7F3]/75 border border-pink-200/80 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-pink-900 uppercase tracking-wider">
                Total Tunggakan
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/80 text-pink-800">
                s.d. {BULAN_PENDEK[pengaturan.batasBulanAktif]}
              </span>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-pink-900 mt-2">
              {formatRupiah(ringkasan.totalTunggakan)}
            </p>
            <p className="text-[11px] text-pink-700 mt-1 font-medium">
              Dari {ringkasan.siswaBelumLunas} siswa yang belum lunas periode ini
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopyWA}
              className="flex items-center justify-center gap-2 py-3.5 px-3 rounded-2xl bg-[#D1FAE5] hover:bg-emerald-200/80 text-emerald-900 font-bold text-xs border border-emerald-300/70 transition cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4 shrink-0" />
              <span>Salin Rekap WA</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center justify-center gap-2 py-3.5 px-3 rounded-2xl bg-[#DBEAFE] hover:bg-blue-200/80 text-blue-900 font-bold text-xs border border-blue-300/70 transition cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Ringkasan Siswa */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl p-3.5 md:p-4 bg-white border border-purple-100 shadow-2xs flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] md:text-xs font-semibold text-slate-500">
              Total Siswa
            </p>
            <p className="text-xl md:text-2xl font-extrabold text-slate-800 mt-0.5">
              {ringkasan.totalSiswa}
            </p>
          </div>
          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-[#E0E7FF] text-indigo-600 items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl p-3.5 md:p-4 bg-[#D1FAE5]/70 border border-emerald-200 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] md:text-xs font-semibold text-emerald-800">
              Siswa Lunas
            </p>
            <p className="text-xl md:text-2xl font-extrabold text-emerald-900 mt-0.5">
              {ringkasan.siswaLunas}
            </p>
          </div>
          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-white/80 text-emerald-600 items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl p-3.5 md:p-4 bg-[#FCE7F3]/80 border border-pink-200 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] md:text-xs font-semibold text-pink-800">
              Belum Lunas
            </p>
            <p className="text-xl md:text-2xl font-extrabold text-pink-900 mt-0.5">
              {ringkasan.siswaBelumLunas}
            </p>
          </div>
          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-white/80 text-pink-600 items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Analisa Keuangan Otomatis */}
      <KasAnalytics
        pengaturan={pengaturan}
        siswa={siswa}
        transaksi={transaksi}
        ringkasan={ringkasan}
      />

      {/* Daftar Otomatis Siswa Menunggak */}
      <section className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            Daftar Siswa Menunggak
          </h2>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FCE7F3] text-pink-800">
            {siswaMenunggak.length} siswa
          </span>
        </div>

        {siswaMenunggak.length === 0 ? (
          <div className="rounded-2xl p-5 bg-[#D1FAE5]/50 border border-emerald-200 text-center">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto mb-1.5" />
            <p className="text-sm font-bold text-emerald-900">
              Semua Siswa Sudah Lunas!
            </p>
            <p className="text-xs text-emerald-700 mt-0.5">
              Tidak ada tunggakan hingga bulan {BULAN_PENDEK[pengaturan.batasBulanAktif]}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {siswaMenunggak.map(({ siswa: s, bulanTunggak, nominalTunggak }) => (
              <div
                key={s.id}
                onClick={() => {
                  if (!readOnly) onSelectSiswaForPay(s);
                }}
                className={`rounded-2xl p-3.5 bg-white border border-pink-100 shadow-2xs flex items-center justify-between gap-3 ${
                  !readOnly ? 'cursor-pointer hover:border-purple-200 active:scale-[0.99] transition' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#F3E8FF] text-purple-800 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {s.absen}
                    </span>
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {s.nama}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {bulanTunggak.map((mIdx) => (
                      <span
                        key={mIdx}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FCE7F3] text-pink-800"
                      >
                        {BULAN_PENDEK[mIdx]}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="text-right">
                    <p className="text-xs font-extrabold text-pink-700">
                      {formatRupiah(nominalTunggak)}
                    </p>
                    {!readOnly && (
                      <p className="text-[10px] text-purple-600 font-semibold">
                        Ketuk bayar
                      </p>
                    )}
                  </div>
                  {!readOnly && <ChevronRight className="w-4 h-4 text-slate-400" />}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
