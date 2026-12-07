import * as XLSX from 'xlsx';
import { BULAN_PENDEK, PengaturanKelas, Siswa, Transaksi } from '../types/kas';
import { RingkasanKas } from './whatsapp';

export function exportKasToExcel(
  pengaturan: PengaturanKelas,
  ringkasan: RingkasanKas,
  siswaList: Siswa[],
  transaksiList: Transaksi[]
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan
  const ringkasanRows = [
    ['LAPORAN KAS KELAS'],
    ['Nama Kelas', pengaturan.namaKelas],
    ['Tahun Ajaran', pengaturan.tahunAjaran],
    ['Iuran per Bulan', pengaturan.iuranPerBulan],
    ['Batas Tagihan Aktif', BULAN_PENDEK[pengaturan.batasBulanAktif]],
    [],
    ['RINGKASAN KEUANGAN', 'NOMINAL (Rp)'],
    ['Total Siswa Aktif', ringkasan.totalSiswa],
    ['Siswa Lunas', ringkasan.siswaLunas],
    ['Siswa Belum Lunas', ringkasan.siswaBelumLunas],
    ['Total Iuran Terkumpul', ringkasan.totalIuranTerkumpul],
    ['Total Tunggakan', ringkasan.totalTunggakan],
    ['Pemasukan Lain', ringkasan.pemasukanLain],
    ['Total Pengeluaran', ringkasan.totalPengeluaran],
    ['Saldo Kas Saat Ini', ringkasan.saldoKasSaatIni],
  ];
  const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanRows);
  XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');

  // Sheet 2: Iuran Siswa
  const headerIuran = ['No Absen', 'Nama Siswa', 'Status', ...BULAN_PENDEK, 'Tunggakan (Rp)'];
  const rowsIuran = [...siswaList]
    .sort((a, b) => a.absen - b.absen)
    .map((s) => {
      let tunggakanCount = 0;
      const bulanCols = BULAN_PENDEK.map((_, idx) => {
        const paid = Boolean(s.pembayaran[idx]);
        if (!paid && s.aktif && idx <= pengaturan.batasBulanAktif) {
          tunggakanCount++;
        }
        return paid ? 'Lunas' : idx <= pengaturan.batasBulanAktif ? 'Belum' : '-';
      });
      return [
        s.absen,
        s.nama,
        s.aktif ? (tunggakanCount === 0 ? 'Lunas' : 'Belum Lunas') : 'Nonaktif/Pindah',
        ...bulanCols,
        s.aktif ? tunggakanCount * pengaturan.iuranPerBulan : 0,
      ];
    });
  const wsIuran = XLSX.utils.aoa_to_sheet([headerIuran, ...rowsIuran]);
  XLSX.utils.book_append_sheet(wb, wsIuran, 'Iuran Siswa');

  // Sheet 3: Mutasi Kas
  const headerMutasi = ['Tanggal', 'Tipe', 'Kategori', 'Deskripsi', 'Nominal (Rp)', 'Metode', 'PIC'];
  const rowsMutasi = transaksiList.map((t) => [
    t.tanggal,
    t.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran',
    t.kategori,
    t.deskripsi,
    t.nominal,
    t.metode,
    t.pic,
  ]);
  const wsMutasi = XLSX.utils.aoa_to_sheet([headerMutasi, ...rowsMutasi]);
  XLSX.utils.book_append_sheet(wb, wsMutasi, 'Mutasi Kas');

  const safeClass = pengaturan.namaKelas.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `KasKelas_${safeClass}.xlsx`);
}
