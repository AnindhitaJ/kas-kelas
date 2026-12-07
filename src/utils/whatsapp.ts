import { BULAN_PANJANG, BULAN_PENDEK, PengaturanKelas, Siswa } from '../types/kas';
import { formatRupiah } from './format';

export interface RingkasanKas {
  totalSiswa: number;
  siswaLunas: number;
  siswaBelumLunas: number;
  totalIuranTerkumpul: number;
  totalTunggakan: number;
  pemasukanLain: number;
  totalPengeluaran: number;
  saldoKasSaatIni: number;
}

export function generateRekapWhatsApp(
  pengaturan: PengaturanKelas,
  ringkasan: RingkasanKas,
  siswaMenunggak: Array<{ siswa: Siswa; bulanTunggak: number[]; nominalTunggak: number }>
): string {
  const batasNama = BULAN_PANJANG[pengaturan.batasBulanAktif];
  const lines: string[] = [
    `*REKAP KAS ${pengaturan.namaKelas.toUpperCase()}*`,
    `Tahun Ajaran ${pengaturan.tahunAjaran}`,
    `Periode s.d. ${batasNama}`,
    `--------------------------------`,
    `Saldo Kas Saat Ini: *${formatRupiah(ringkasan.saldoKasSaatIni)}*`,
    `- Total Iuran Terkumpul: ${formatRupiah(ringkasan.totalIuranTerkumpul)}`,
    `- Pemasukan Lain: ${formatRupiah(ringkasan.pemasukanLain)}`,
    `- Total Pengeluaran: ${formatRupiah(ringkasan.totalPengeluaran)}`,
    `- Total Tunggakan: ${formatRupiah(ringkasan.totalTunggakan)}`,
    ``,
    `Status Siswa: ${ringkasan.siswaLunas}/${ringkasan.totalSiswa} Lunas`,
  ];

  if (siswaMenunggak.length > 0) {
    lines.push('', '*Daftar Siswa Belum Lunas:*');
    siswaMenunggak.forEach(({ siswa, bulanTunggak, nominalTunggak }) => {
      const daftarBulan = bulanTunggak.map((idx) => BULAN_PENDEK[idx]).join(', ');
      lines.push(
        `${siswa.absen}. ${siswa.nama} (${daftarBulan}) - ${formatRupiah(nominalTunggak)}`
      );
    });
  } else {
    lines.push('', 'Semua siswa sudah lunas hingga bulan ini. Terima kasih!');
  }

  lines.push('', '_Dikirim dari KasKelas PWA_');
  return lines.join('\n');
}
