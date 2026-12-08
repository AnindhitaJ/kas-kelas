import { useMemo, useState } from 'react';
import { Plus, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  getBulanTunggakanSiswa,
  getEffectiveDueLimit,
  useKasStore,
} from '../../store/useKasStore';
import { BULAN_PENDEK, Siswa } from '../../types/kas';
import { formatRupiah } from '../../utils/format';

interface IuranSiswaTabProps {
  readOnly?: boolean;
  onSelectSiswaForPay: (siswa: Siswa) => void;
  onOpenAddStudent: () => void;
}

type FilterStatus = 'semua' | 'lunas' | 'belum';

export function IuranSiswaTab({
  readOnly,
  onSelectSiswaForPay,
  onOpenAddStudent,
}: IuranSiswaTabProps) {
  const { siswa, pengaturan } = useKasStore();
  const [filter, setFilter] = useState<FilterStatus>('semua');
  const [search, setSearch] = useState('');

  const dueLimit = getEffectiveDueLimit(pengaturan);

  const sortedSiswa = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...siswa]
      .sort((a, b) => {
        if (a.aktif !== b.aktif) return a.aktif ? -1 : 1;
        return a.absen - b.absen;
      })
      .filter((s) => {
        if (q && !s.nama.toLowerCase().includes(q) && !String(s.absen).includes(q)) {
          return false;
        }
        if (!s.aktif) return filter === 'semua';
        const tunggakan = getBulanTunggakanSiswa(
          s,
          dueLimit,
          pengaturan.mulaiBulanAktif ?? 0
        );
        if (filter === 'lunas') return tunggakan.length === 0;
        if (filter === 'belum') return tunggakan.length > 0;
        return true;
      });
  }, [siswa, dueLimit, pengaturan.mulaiBulanAktif, filter, search]);

  return (
    <div className="space-y-3.5">
      {/* Top Action & Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama / absen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-purple-100 rounded-2xl pl-9 pr-3 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
          />
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Siswa
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2">
        {(
          [
            { id: 'semua', label: 'Semua' },
            { id: 'lunas', label: 'Lunas' },
            { id: 'belum', label: 'Belum Lunas' },
          ] as Array<{ id: FilterStatus; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              filter === item.id
                ? 'bg-[#F3E8FF] text-purple-800 border border-purple-200'
                : 'bg-white text-slate-500 border border-slate-200/80'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Student Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sortedSiswa.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl p-6 bg-white border border-purple-100 text-center text-xs text-slate-500">
            {siswa.length === 0
              ? 'Belum ada data siswa di kelas ini. Klik "+ Tambah Siswa" untuk menambahkan daftar siswa.'
              : 'Tidak ada siswa yang sesuai filter.'}
          </div>
        ) : (
          sortedSiswa.map((s) => {
            const tunggakan = getBulanTunggakanSiswa(
              s,
              dueLimit,
              pengaturan.mulaiBulanAktif ?? 0
            );
            const mulaiKelas = Math.max(
              s.mulaiBulanTagihan ?? 0,
              pengaturan.mulaiBulanAktif ?? 0
            );
            const belumMulaiPeriode = dueLimit < mulaiKelas;
            const sudahAdaBayar = Object.keys(s.pembayaran).length > 0;
            const isLunas = s.aktif && tunggakan.length === 0;
            const nominalTunggak = tunggakan.length * pengaturan.iuranPerBulan;

            return (
              <div
                key={s.id}
                onClick={() => {
                  if (!readOnly && s.aktif) onSelectSiswaForPay(s);
                }}
                className={`rounded-2xl p-3.5 bg-white border shadow-2xs transition ${
                  !s.aktif
                    ? 'border-slate-200 opacity-60'
                    : isLunas
                      ? 'border-emerald-200/80'
                      : 'border-pink-200/80'
                } ${!readOnly && s.aktif ? 'cursor-pointer hover:shadow-sm active:scale-[0.99]' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#F3E8FF] text-purple-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {s.absen}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {s.nama}
                      </p>
                    </div>
                  </div>

                  {!s.aktif ? (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      Pindah / Nonaktif
                    </span>
                  ) : belumMulaiPeriode && !sudahAdaBayar ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-blue-800 shrink-0">
                      Belum Jatuh Tempo
                    </span>
                  ) : isLunas ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-emerald-800 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Lunas
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCE7F3] text-pink-800 shrink-0">
                      <AlertCircle className="w-3 h-3" />
                      -{formatRupiah(nominalTunggak)}
                    </span>
                  )}
                </div>

                {/* 12-Month Indicator Grid (Jul - Jun) */}
                <div className="grid grid-cols-6 gap-1.5">
                  {BULAN_PENDEK.map((bulan, idx) => {
                    const paid = Boolean(s.pembayaran[idx]);
                    const isDue = idx >= mulaiKelas && idx <= dueLimit;
                    return (
                      <div
                        key={bulan}
                        className={`text-center py-1 rounded-lg text-[10px] font-bold ${
                          paid
                            ? 'bg-[#D1FAE5] text-emerald-900'
                            : isDue && s.aktif
                              ? 'bg-[#FCE7F3] text-pink-800'
                              : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {bulan}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
