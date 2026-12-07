export const BULAN_PENDEK = [
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
] as const;

export const BULAN_PANJANG = [
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
] as const;

export type TabId = 'beranda' | 'iuran' | 'mutasi' | 'arsip' | 'pengaturan';
export type AppMode = 'demo' | 'admin' | 'readonly';

export interface CloudUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface PembayaranBulan {
  tanggalBayar: string; // YYYY-MM-DD
  nominal?: number;
  status?: 'lunas';
}

export interface Siswa {
  id: string;
  absen: number;
  nama: string;
  aktif: boolean;
  mulaiBulanTagihan?: number; // 0..11, default 0 (Juli)
  pembayaran: Record<number, PembayaranBulan>;
}

export type TipeTransaksi = 'masuk' | 'keluar';
export type MetodeBayar = 'Cash' | 'Transfer';

export interface Transaksi {
  id: string;
  tipe: TipeTransaksi;
  tanggal: string; // YYYY-MM-DD
  kategori: string;
  deskripsi: string;
  nominal: number;
  metode: MetodeBayar;
  pic: string;
}

export interface PengaturanKelas {
  namaKelas: string;
  tahunAjaran: string;
  iuranPerBulan: number;
  mulaiBulanAktif?: number; // 0..11, default 0 (Juli), bisa diubah jika mulai di tengah tahun
  batasBulanAktif: number; // 0..11 (0 = Juli, 5 = Desember, 11 = Juni)
  autoBulanAktif?: boolean; // default true: otomatis mengikuti bulan berjalan
  kategoriMasuk: string[];
  kategoriKeluar: string[];
  shareToken: string;
  adminUids?: string[];
  arsip?: boolean;
}

export interface ClassSummary {
  id: string;
  namaKelas: string;
  tahunAjaran: string;
  arsip: boolean;
}
