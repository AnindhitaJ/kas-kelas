export function formatRupiah(angka: number): string {
  const prefix = angka < 0 ? '-Rp ' : 'Rp ';
  const abs = Math.abs(Math.round(angka));
  return prefix + abs.toLocaleString('id-ID');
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
