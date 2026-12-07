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
  hitungRingkasanKas,
  useKasStore,
} from '../../store/useKasStore';
import { BULAN_PENDEK, Siswa } from '../../types/kas';
import { formatRupiah } from '../../utils/format';
import { generateRekapWhatsApp } from '../../utils/whatsapp';
import { exportKasExcel } from '../../lib/exportExcel';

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

  const siswaMenunggak = useMemo(() => {
    return siswa
      .filter((s) => s.aktif)
      .sort((a, b) => a.absen - b.absen)
      .map((s) => {
        const bulanTunggak = getBulanTunggakanSiswa(s, pengaturan.batasBulanAktif);
        return {
          siswa: s,
          bulanTunggak,
          nominalTunggak: bulanTunggak.length * pengaturan.iuranPerBulan,
        };
      })
      .filter((item) => item.bulanTunggak.length > 0);
  }, [siswa, pengaturan]);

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
      {/* Top Grid: Hero Saldo & Ringkasan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Hero Saldo Card */}
        <section className="lg:col-span-7 rounded-3xl p-5 bg-gradient-to-br from-[#F3E8FF] via-[#EDE9FE] to-[#DBEAFE] border border-purple-200/70 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-900/75 uppercase tracking-wide">
                Saldo Kas Saat Ini
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/80 text-purple-800">
                {formatRupiah(pengaturan.iuranPerBulan)}/bln
              </span>
            </div>
            <p className="text-3xl md:text-4xl font-extrabold text-slate-800 mt-1.5 tracking-tight">
              {formatRupiah(ringkasan.saldoKasSaatIni)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-purple-200/60">
            <div>
              <p className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                <Coins className="w-3 h-3 text-purple-600" />
                Iuran Masuk
              </p>
              <p className="text-xs md:text-sm font-bold text-slate-800 mt-0.5">
                {formatRupiah(ringkasan.totalIuranTerkumpul)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-600" />
                Masuk Lain
              </p>
              <p className="text-xs md:text-sm font-bold text-emerald-700 mt-0.5">
                {formatRupiah(ringkasan.pemasukanLain)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                <TrendingDown className="w-3 h-3 text-pink-600" />
                Pengeluaran
              </p>
              <p className="text-xs md:text-sm font-bold text-pink-700 mt-0.5">
                {formatRupiah(ringkasan.totalPengeluaran)}
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Stats + Tunggakan + Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          {/* Ringkasan Siswa */}
          <section className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl p-3 bg-white border border-purple-100 shadow-2xs">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                Total Siswa
              </div>
              <p className="text-xl font-extrabold text-slate-800 mt-1">
                {ringkasan.totalSiswa}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-[#D1FAE5]/70 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-emerald-800 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Lunas
              </div>
              <p className="text-xl font-extrabold text-emerald-900 mt-1">
                {ringkasan.siswaLunas}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-[#FCE7F3]/80 border border-pink-200">
              <div className="flex items-center gap-1.5 text-pink-800 text-[11px] font-semibold">
                <AlertCircle className="w-3.5 h-3.5 text-pink-600" />
                Menunggak
              </div>
              <p className="text-xl font-extrabold text-pink-900 mt-1">
                {ringkasan.siswaBelumLunas}
              </p>
            </div>
          </section>

          {/* Total Tunggakan Banner */}
          <div className="rounded-2xl px-4 py-3 bg-[#FCE7F3]/60 border border-pink-200/80 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-pink-900">Total Tunggakan Iuran</p>
              <p className="text-[11px] text-pink-700">
                Periode s.d. {BULAN_PENDEK[pengaturan.batasBulanAktif]}
              </p>
            </div>
            <p className="text-base font-extrabold text-pink-800">
              {formatRupiah(ringkasan.totalTunggakan)}
            </p>
          </div>

          {/* Action Buttons: Salin Rekap WA & Export Excel */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyWA}
              className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#D1FAE5] hover:bg-emerald-200/80 text-emerald-900 font-bold text-xs border border-emerald-300/70 transition cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Salin Rekap WA
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#DBEAFE] hover:bg-blue-200/80 text-blue-900 font-bold text-xs border border-blue-300/70 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel
            </button>
          </div>
        </div>
      </div>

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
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
