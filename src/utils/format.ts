import { BULAN_PANJANG } from '../types/kas';

export function formatRupiah(angka: number): string {
  const prefix = angka < 0 ? '-Rp ' : 'Rp ';
  const abs = Math.abs(Math.round(angka));
  return prefix + abs.toLocaleString('id-ID');
}

export function formatRibuan(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function parseRibuan(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export function formatTanggalPendek(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const bulan = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const idx = parseInt(m, 10) - 1;
  return `${parseInt(d, 10)} ${bulan[idx] ?? m} ${y}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Mengembalikan indeks bulan akademik berjalan (0 = Juli .. 11 = Juni).
 */
export function getCurrentAcademicMonthIndex(now: Date = new Date()): number {
  return (now.getMonth() + 6) % 12;
}

/**
 * Mengembalikan Tahun Ajaran berjalan berdasarkan tanggal kalender (mis. "2026/2027").
 * Tahun ajaran baru dimulai bulan Juli (getMonth() >= 6).
 */
export function getCurrentAcademicYear(now: Date = new Date()): string {
  const year = now.getFullYear();
  const startYear = now.getMonth() >= 6 ? year : year - 1;
  return `${startYear}/${startYear + 1}`;
}

/**
 * Mengembalikan batas maksimal indeks bulan (0..11) yang sudah jatuh tempo
 * berdasarkan kalender saat ini:
 * - TA lampau: 11 (Juni)
 * - TA berjalan: indeks bulan kalender saat ini (0..11)
 * - TA mendatang: -1 (belum ada bulan yang jatuh tempo)
 */
export function getMaxDueMonthForTA(
  tahunAjaran: string,
  now: Date = new Date()
): number {
  const startYear = parseInt(tahunAjaran.split('/')[0] ?? '', 10);
  const currentStartYear =
    now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;

  if (Number.isNaN(startYear)) return getCurrentAcademicMonthIndex(now);
  if (startYear < currentStartYear) return 11;
  if (startYear > currentStartYear) return -1;
  return getCurrentAcademicMonthIndex(now);
}

/**
 * Menghitung batas bulan tagihan aktif otomatis (0..11) untuk dropdown pengaturan.
 */
export function getAutoBatasBulan(
  tahunAjaran: string,
  now: Date = new Date()
): number {
  const maxDue = getMaxDueMonthForTA(tahunAjaran, now);
  return maxDue < 0 ? 0 : maxDue;
}

/**
 * Mengembalikan label bulan + tahun berdasarkan Tahun Ajaran (mis. "Desember 2026", "Januari 2027").
 */
export function formatBulanDenganTahun(
  bulanIdx: number,
  tahunAjaran: string
): string {
  const namaBulan = BULAN_PANJANG[bulanIdx] ?? '';
  const parts = tahunAjaran.split('/');
  const startYear = parseInt(parts[0] ?? '', 10);
  const endYear = parseInt(parts[1] ?? '', 10) || startYear + 1;

  if (Number.isNaN(startYear)) return namaBulan;
  const year = bulanIdx < 6 ? startYear : endYear;
  return `${namaBulan} ${year}`;
}
