import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AppMode,
  ClassSummary,
  CloudUser,
  PembayaranBulan,
  PengaturanKelas,
  Siswa,
  TipeTransaksi,
  Transaksi,
} from '../types/kas';
import { RingkasanKas } from '../utils/whatsapp';
import {
  getAutoBatasBulan,
  getCurrentAcademicMonthIndex,
  getCurrentAcademicYear,
  getMaxDueMonthForTA,
} from '../utils/format';
import {
  fsHapusTransaksi,
  fsSetPembayaranSiswa,
  fsTambahSiswaMassal,
  fsTambahSiswaSatuan,
  fsTambahTransaksi,
  fsToggleAktifSiswa,
  fsUpdatePengaturan,
  fsUpdateTransaksi,
} from '../lib/firestoreSync';

function makePaidRange(maxMonthIdx: number, dateStr: string): Record<number, PembayaranBulan> {
  const map: Record<number, PembayaranBulan> = {};
  for (let i = 0; i <= maxMonthIdx; i++) {
    map[i] = { tanggalBayar: dateStr };
  }
  return map;
}

export const INITIAL_PENGATURAN: PengaturanKelas = {
  namaKelas: 'Kelas 1A',
  tahunAjaran: getCurrentAcademicYear(),
  iuranPerBulan: 10000,
  mulaiBulanAktif: 0,
  batasBulanAktif: getCurrentAcademicMonthIndex(),
  autoBulanAktif: true,
  kategoriMasuk: ['Saldo Awal', 'Sumbangan', 'Dana Kegiatan', 'Lainnya'],
  kategoriKeluar: ['Perlengkapan Kelas', 'Fotokopi & ATK', 'Konsumsi', 'Acara Kelas', 'Lainnya'],
  shareToken: 'kls1a-2026',
};

const INITIAL_SISWA: Siswa[] = [
  {
    id: 's-1',
    absen: 1,
    nama: 'Ahmad Fauzan',
    aktif: true,
    mulaiBulanTagihan: 0,
    pembayaran: makePaidRange(5, '2026-12-02'),
  },
  {
    id: 's-2',
    absen: 2,
    nama: 'Balqis Azzahra',
    aktif: true,
    mulaiBulanTagihan: 0,
    pembayaran: makePaidRange(5, '2026-12-04'),
  },
  {
    id: 's-3',
    absen: 3,
    nama: 'Citra Kirana',
    aktif: true,
    mulaiBulanTagihan: 0,
    pembayaran: makePaidRange(3, '2026-10-12'),
  },
  {
    id: 's-4',
    absen: 4,
    nama: 'Dimas Pratama',
    aktif: true,
    mulaiBulanTagihan: 0,
    pembayaran: makePaidRange(2, '2026-09-18'),
  },
  {
    id: 's-5',
    absen: 5,
    nama: 'Elsa Putri',
    aktif: true,
    mulaiBulanTagihan: 0,
    pembayaran: makePaidRange(4, '2026-11-10'),
  },
];

const INITIAL_TRANSAKSI: Transaksi[] = [
  {
    id: 't-1',
    tipe: 'masuk',
    tanggal: '2026-07-15',
    kategori: 'Saldo Awal',
    deskripsi: 'Saldo awal kas semester lalu',
    nominal: 150000,
    metode: 'Transfer',
    pic: 'Bu Rina',
  },
  {
    id: 't-2',
    tipe: 'keluar',
    tanggal: '2026-09-10',
    kategori: 'Perlengkapan Kelas',
    deskripsi: 'Beli spidol & penghapus papan tulis',
    nominal: 45000,
    metode: 'Cash',
    pic: 'Pak Budi',
  },
  {
    id: 't-3',
    tipe: 'keluar',
    tanggal: '2026-11-20',
    kategori: 'Fotokopi & ATK',
    deskripsi: 'Fotokopi lembar latihan UTS',
    nominal: 60000,
    metode: 'Cash',
    pic: 'Bu Rina',
  },
];

export function getEffectiveDueLimit(pengaturan: PengaturanKelas): number {
  return Math.min(
    pengaturan.batasBulanAktif,
    getMaxDueMonthForTA(pengaturan.tahunAjaran)
  );
}

export function getBulanTunggakanSiswa(
  siswa: Siswa,
  batasBulanAktif: number,
  mulaiBulanKelas = 0
): number[] {
  if (!siswa.aktif || batasBulanAktif < 0) return [];
  const mulai = Math.max(siswa.mulaiBulanTagihan ?? 0, mulaiBulanKelas);
  if (mulai > batasBulanAktif) return [];
  const tunggakan: number[] = [];
  for (let i = mulai; i <= batasBulanAktif; i++) {
    if (!siswa.pembayaran[i]) {
      tunggakan.push(i);
    }
  }
  return tunggakan;
}

export function hitungRingkasanKas(
  siswaList: Siswa[],
  transaksiList: Transaksi[],
  pengaturan: PengaturanKelas
): RingkasanKas {
  const siswaAktif = siswaList.filter((s) => s.aktif);
  let siswaLunas = 0;
  let siswaBelumLunas = 0;
  let totalIuranTerkumpul = 0;
  let totalBulanTunggakan = 0;

  const dueLimit = getEffectiveDueLimit(pengaturan);

  for (const s of siswaList) {
    for (const pay of Object.values(s.pembayaran)) {
      totalIuranTerkumpul += pay.nominal && pay.nominal > 0 ? pay.nominal : pengaturan.iuranPerBulan;
    }
    if (s.aktif) {
      const tunggakan = getBulanTunggakanSiswa(
        s,
        dueLimit,
        pengaturan.mulaiBulanAktif ?? 0
      );
      if (tunggakan.length === 0) {
        siswaLunas++;
      } else {
        siswaBelumLunas++;
        totalBulanTunggakan += tunggakan.length;
      }
    }
  }

  const totalTunggakan = totalBulanTunggakan * pengaturan.iuranPerBulan;

  let pemasukanLain = 0;
  let totalPengeluaran = 0;
  for (const t of transaksiList) {
    if (t.tipe === 'masuk') {
      pemasukanLain += t.nominal;
    } else {
      totalPengeluaran += t.nominal;
    }
  }

  const saldoKasSaatIni = totalIuranTerkumpul + pemasukanLain - totalPengeluaran;

  return {
    totalSiswa: siswaAktif.length,
    siswaLunas,
    siswaBelumLunas,
    totalIuranTerkumpul,
    totalTunggakan,
    pemasukanLain,
    totalPengeluaran,
    saldoKasSaatIni,
  };
}

function parseBulkStudents(
  rawText: string,
  existing: Siswa[]
): Array<{ absen: number; nama: string }> {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  let nextAbsen = existing.reduce((max, s) => Math.max(max, s.absen), 0) + 1;
  const parsed: Array<{ absen: number; nama: string }> = [];

  for (const line of lines) {
    const match = line.match(/^(\d+)\s*[.\-)\t:]+\s*(.+)$/);
    let absen = nextAbsen;
    let nama = line;
    if (match) {
      absen = parseInt(match[1], 10);
      nama = match[2].trim();
      nextAbsen = Math.max(nextAbsen, absen + 1);
    } else {
      nextAbsen++;
    }
    if (nama) parsed.push({ absen, nama });
  }

  return parsed;
}

interface KasState {
  mode: AppMode;
  classId: string | null;
  classList: ClassSummary[];
  user: CloudUser | null;
  syncStatus: 'idle' | 'loading' | 'synced' | 'error';
  syncError: string | null;

  pengaturan: PengaturanKelas;
  siswa: Siswa[];
  transaksi: Transaksi[];

  setCloudSession: (params: {
    mode: AppMode;
    classId: string | null;
    user: CloudUser | null;
    syncStatus?: 'idle' | 'loading' | 'synced' | 'error';
    syncError?: string | null;
  }) => void;
  setClassList: (list: ClassSummary[]) => void;
  switchActiveClass: (classId: string) => void;
  applyCloudPengaturan: (p: PengaturanKelas) => void;
  applyCloudStudents: (
    students: Omit<Siswa, 'pembayaran'>[],
    paymentsByStudent: Record<string, Record<number, PembayaranBulan>>
  ) => void;
  applyCloudTransactions: (txs: Transaksi[]) => void;

  setPembayaranSiswa: (
    siswaId: string,
    bulanTercentang: number[],
    tanggalBayar: string
  ) => void;
  tambahSiswaSatuan: (absen: number, nama: string) => void;
  tambahSiswaMassal: (rawText: string) => number;
  toggleAktifSiswa: (siswaId: string) => void;
  tambahTransaksi: (data: Omit<Transaksi, 'id'>) => void;
  updateTransaksi: (id: string, data: Omit<Transaksi, 'id'>) => void;
  hapusTransaksi: (id: string) => void;
  updatePengaturan: (partial: Partial<PengaturanKelas>) => void;
  tambahKategori: (tipe: TipeTransaksi, nama: string) => void;
  hapusKategori: (tipe: TipeTransaksi, nama: string) => void;
  resetDemoData: () => void;
}

export const useKasStore = create<KasState>()(
  persist(
    (set, get) => ({
      mode: 'demo',
      classId: null,
      classList: [],
      user: null,
      syncStatus: 'idle',
      syncError: null,

      pengaturan: INITIAL_PENGATURAN,
      siswa: INITIAL_SISWA,
      transaksi: INITIAL_TRANSAKSI,

      setCloudSession: ({ mode, classId, user, syncStatus, syncError }) =>
        set({
          mode,
          classId,
          user,
          syncStatus: syncStatus ?? 'idle',
          syncError: syncError ?? null,
        }),

      setClassList: (list) => set({ classList: list }),

      switchActiveClass: (classId) =>
        set({
          classId,
          syncStatus: 'loading',
          syncError: null,
        }),

      applyCloudPengaturan: (p) =>
        set((state) => {
          const resolvedBatas =
            p.autoBulanAktif !== false
              ? getAutoBatasBulan(p.tahunAjaran)
              : p.batasBulanAktif;
          return {
            pengaturan: { ...p, batasBulanAktif: resolvedBatas },
            syncStatus: 'synced',
            syncError: null,
            classList: state.classList.map((c) =>
              c.id === state.classId
                ? {
                    ...c,
                    namaKelas: p.namaKelas,
                    tahunAjaran: p.tahunAjaran,
                    arsip: Boolean(p.arsip),
                  }
                : c
            ),
          };
        }),

      applyCloudStudents: (students, paymentsByStudent) =>
        set({
          siswa: students.map((s) => ({
            ...s,
            pembayaran: paymentsByStudent[s.id] ?? {},
          })),
          syncStatus: 'synced',
          syncError: null,
        }),

      applyCloudTransactions: (txs) =>
        set({ transaksi: txs, syncStatus: 'synced', syncError: null }),

      setPembayaranSiswa: (siswaId, bulanTercentang, tanggalBayar) => {
        const state = get();
        if (state.mode === 'admin' && state.classId) {
          const target = state.siswa.find((s) => s.id === siswaId);
          void fsSetPembayaranSiswa(
            state.classId,
            siswaId,
            target?.pembayaran ?? {},
            bulanTercentang,
            tanggalBayar,
            state.pengaturan.iuranPerBulan
          );
          return;
        }
        set({
          siswa: state.siswa.map((s) => {
            if (s.id !== siswaId) return s;
            const nextPembayaran: Record<number, PembayaranBulan> = {};
            for (const bulanIdx of bulanTercentang) {
              nextPembayaran[bulanIdx] = s.pembayaran[bulanIdx] ?? { tanggalBayar };
            }
            return { ...s, pembayaran: nextPembayaran };
          }),
        });
      },

      tambahSiswaSatuan: (absen, nama) => {
        const state = get();
        const cleanName = nama.trim();
        if (!cleanName) return;

        if (state.mode === 'admin' && state.classId) {
          void fsTambahSiswaSatuan(state.classId, absen, cleanName);
          return;
        }

        const newSiswa: Siswa = {
          id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          absen,
          nama: cleanName,
          aktif: true,
          mulaiBulanTagihan: 0,
          pembayaran: {},
        };
        set({
          siswa: [...state.siswa, newSiswa].sort((a, b) => a.absen - b.absen),
        });
      },

      tambahSiswaMassal: (rawText) => {
        const state = get();
        const parsed = parseBulkStudents(rawText, state.siswa);
        if (parsed.length === 0) return 0;

        if (state.mode === 'admin' && state.classId) {
          void fsTambahSiswaMassal(state.classId, parsed);
          return parsed.length;
        }

        const added: Siswa[] = parsed.map((item) => ({
          id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          absen: item.absen,
          nama: item.nama,
          aktif: true,
          mulaiBulanTagihan: 0,
          pembayaran: {},
        }));
        set({
          siswa: [...state.siswa, ...added].sort((a, b) => a.absen - b.absen),
        });
        return added.length;
      },

      toggleAktifSiswa: (siswaId) => {
        const state = get();
        const target = state.siswa.find((s) => s.id === siswaId);
        if (!target) return;

        if (state.mode === 'admin' && state.classId) {
          void fsToggleAktifSiswa(state.classId, siswaId, !target.aktif);
          return;
        }

        set({
          siswa: state.siswa.map((s) =>
            s.id === siswaId ? { ...s, aktif: !s.aktif } : s
          ),
        });
      },

      tambahTransaksi: (data) => {
        const state = get();
        if (state.mode === 'admin' && state.classId) {
          void fsTambahTransaksi(state.classId, data);
          return;
        }
        set({
          transaksi: [
            {
              ...data,
              id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            },
            ...state.transaksi,
          ],
        });
      },

      updateTransaksi: (id, data) => {
        const state = get();
        if (state.mode === 'admin' && state.classId) {
          void fsUpdateTransaksi(state.classId, id, data);
          return;
        }
        set({
          transaksi: state.transaksi.map((t) =>
            t.id === id ? { ...data, id } : t
          ),
        });
      },

      hapusTransaksi: (id) => {
        const state = get();
        if (state.mode === 'admin' && state.classId) {
          void fsHapusTransaksi(state.classId, id);
          return;
        }
        set({
          transaksi: state.transaksi.filter((t) => t.id !== id),
        });
      },

      updatePengaturan: (partial) => {
        const state = get();
        const merged = { ...state.pengaturan, ...partial };
        const next: PengaturanKelas = {
          ...merged,
          batasBulanAktif:
            merged.autoBulanAktif !== false
              ? getAutoBatasBulan(merged.tahunAjaran)
              : merged.batasBulanAktif,
        };
        if (state.mode === 'admin' && state.classId) {
          void fsUpdatePengaturan(state.classId, next);
          return;
        }
        set({ pengaturan: next });
      },

      tambahKategori: (tipe, nama) => {
        const state = get();
        const clean = nama.trim();
        if (!clean) return;
        const key = tipe === 'masuk' ? 'kategoriMasuk' : 'kategoriKeluar';
        if (state.pengaturan[key].includes(clean)) return;
        const next = {
          ...state.pengaturan,
          [key]: [...state.pengaturan[key], clean],
        };
        if (state.mode === 'admin' && state.classId) {
          void fsUpdatePengaturan(state.classId, next);
          return;
        }
        set({ pengaturan: next });
      },

      hapusKategori: (tipe, nama) => {
        const state = get();
        const key = tipe === 'masuk' ? 'kategoriMasuk' : 'kategoriKeluar';
        const next = {
          ...state.pengaturan,
          [key]: state.pengaturan[key].filter((k) => k !== nama),
        };
        if (state.mode === 'admin' && state.classId) {
          void fsUpdatePengaturan(state.classId, next);
          return;
        }
        set({ pengaturan: next });
      },

      resetDemoData: () =>
        set({
          pengaturan: INITIAL_PENGATURAN,
          siswa: INITIAL_SISWA,
          transaksi: INITIAL_TRANSAKSI,
        }),
    }),
    {
      name: 'kaskelas-storage-v1',
      partialize: (state) =>
        state.mode === 'demo'
          ? {
              pengaturan: state.pengaturan,
              siswa: state.siswa,
              transaksi: state.transaksi,
            }
          : {},
    }
  )
);
