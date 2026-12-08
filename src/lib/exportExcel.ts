import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { BULAN_PANJANG, BULAN_PENDEK, PengaturanKelas, Siswa, Transaksi } from '../types/kas';
import { RingkasanKas } from '../utils/whatsapp';
import { getBulanTunggakanSiswa, getEffectiveDueLimit } from '../store/useKasStore';

const BULAN_INDO_PENDEK = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
];

const BULAN_INDO_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function getTimestampMeta(now: Date) {
  const dd = String(now.getDate()).padStart(2, '0');
  const mmm = BULAN_INDO_PENDEK[now.getMonth()];
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');

  const fileStamp = `${dd}-${mmm}-${yyyy}_${hh}-${min}`;
  const headerStamp = `Data per tanggal: ${now.getDate()} ${BULAN_INDO_PANJANG[now.getMonth()]} ${yyyy}, Pukul ${hh}:${min} WIB`;

  return { fileStamp, headerStamp };
}

function colLetter(colNumber1Based: number): string {
  let temp = colNumber1Based;
  let letter = '';
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

function shortPayDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

const PASTEL_HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF3E8FF' },
};

const PASTEL_GREEN_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFD1FAE5' },
};

const PASTEL_PINK_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFCE7F3' },
};

const PASTEL_BLUE_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFDBEAFE' },
};

function addSheetBanner(
  ws: ExcelJS.Worksheet,
  title: string,
  headerStamp: string,
  mergeCols: number
) {
  const lastCol = colLetter(mergeCols);
  ws.mergeCells(`A1:${lastCol}1`);
  const titleCell = ws.getCell('A1');
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1E293B' } };

  ws.mergeCells(`A2:${lastCol}2`);
  const stampCell = ws.getCell('A2');
  stampCell.value = headerStamp;
  stampCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } };
}

export async function exportKasExcel(
  pengaturan: PengaturanKelas,
  ringkasan: RingkasanKas,
  siswaList: Siswa[],
  transaksiList: Transaksi[]
): Promise<void> {
  const now = new Date();
  const { fileStamp, headerStamp } = getTimestampMeta(now);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'KasKelas PWA';
  wb.created = now;

  // =========================================================
  // SHEET 1: Uang Kas
  // =========================================================
  const wsKas = wb.addWorksheet('Uang Kas');
  addSheetBanner(
    wsKas,
    `LAPORAN UANG KAS - ${pengaturan.namaKelas.toUpperCase()} (TA ${pengaturan.tahunAjaran})`,
    headerStamp,
    16
  );

  const kasHeaders = [
    'No Absen',
    'Nama Siswa',
    ...BULAN_PENDEK,
    'Total Bayar',
    'Status',
  ];
  const headerRow = wsKas.getRow(4);
  headerRow.values = kasHeaders;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = PASTEL_HEADER_FILL;
    cell.font = { bold: true, size: 10, color: { argb: 'FF4C1D95' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = THIN_BORDER;
  });

  const activeStudents = [...siswaList]
    .filter((s) => s.aktif)
    .sort((a, b) => a.absen - b.absen);

  const startDataRow = 5;
  const dueLimit = getEffectiveDueLimit(pengaturan);
  const dueEndCol = dueLimit >= 0 ? colLetter(3 + dueLimit) : null;

  activeStudents.forEach((s, idx) => {
    const rowNum = startDataRow + idx;
    const row = wsKas.getRow(rowNum);
    row.height = 22;

    row.getCell(1).value = s.absen;
    row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(2).value = s.nama;
    row.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };

    const mulaiBulan = Math.max(
      s.mulaiBulanTagihan ?? 0,
      pengaturan.mulaiBulanAktif ?? 0
    );
    const tunggakan = getBulanTunggakanSiswa(
      s,
      dueLimit,
      pengaturan.mulaiBulanAktif ?? 0
    );

    for (let m = 0; m < 12; m++) {
      const cell = row.getCell(3 + m);
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BORDER;

      const paid = s.pembayaran[m];
      if (paid) {
        cell.value = pengaturan.iuranPerBulan;
        cell.numFmt = `#,##0" (${shortPayDate(paid.tanggalBayar)})"`;
        cell.fill = PASTEL_GREEN_FILL;
        cell.font = { size: 9, bold: true, color: { argb: 'FF065F46' } };
      } else if (m >= mulaiBulan && m <= dueLimit) {
        cell.value = 0;
        cell.numFmt = '0;-0;"Belum"';
        cell.fill = PASTEL_PINK_FILL;
        cell.font = { size: 9, bold: true, color: { argb: 'FF9D174D' } };
      } else {
        cell.value = null;
        cell.font = { size: 9, color: { argb: 'FF94A3B8' } };
      }
    }

    const totalCell = row.getCell(15);
    totalCell.value = { formula: `SUM(C${rowNum}:N${rowNum})` };
    totalCell.numFmt = '"Rp "#,##0';
    totalCell.font = { bold: true, size: 10 };
    totalCell.alignment = { horizontal: 'right', vertical: 'middle' };
    totalCell.border = THIN_BORDER;

    const statusCell = row.getCell(16);
    statusCell.value = dueEndCol
      ? {
          formula: `IF(COUNTIF(C${rowNum}:${dueEndCol}${rowNum},0)>0,"Belum Lunas","Lunas")`,
        }
      : 'Lunas';
    const isLunas = tunggakan.length === 0;
    statusCell.fill = isLunas ? PASTEL_GREEN_FILL : PASTEL_PINK_FILL;
    statusCell.font = {
      bold: true,
      size: 9,
      color: { argb: isLunas ? 'FF065F46' : 'FF9D174D' },
    };
    statusCell.alignment = { horizontal: 'center', vertical: 'middle' };
    statusCell.border = THIN_BORDER;

    row.getCell(1).border = THIN_BORDER;
    row.getCell(2).border = THIN_BORDER;
  });

  if (activeStudents.length > 0) {
    const endDataRow = startDataRow + activeStudents.length - 1;
    const totalRowNum = endDataRow + 1;
    const totalRow = wsKas.getRow(totalRowNum);
    totalRow.height = 24;
    totalRow.getCell(2).value = 'TOTAL PER BULAN';
    totalRow.getCell(2).font = { bold: true, size: 10 };
    totalRow.getCell(2).fill = PASTEL_BLUE_FILL;
    totalRow.getCell(1).fill = PASTEL_BLUE_FILL;

    for (let c = 3; c <= 15; c++) {
      const col = colLetter(c);
      const cell = totalRow.getCell(c);
      cell.value = { formula: `SUM(${col}${startDataRow}:${col}${endDataRow})` };
      cell.numFmt = '"Rp "#,##0';
      cell.font = { bold: true, size: 9, color: { argb: 'FF1E3A8A' } };
      cell.fill = PASTEL_BLUE_FILL;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.border = THIN_BORDER;
    }
    totalRow.getCell(16).fill = PASTEL_BLUE_FILL;
    totalRow.getCell(16).border = THIN_BORDER;
  }

  wsKas.columns = [
    { width: 10 },
    { width: 24 },
    ...Array.from({ length: 12 }, () => ({ width: 14 })),
    { width: 16 },
    { width: 14 },
  ];

  // =========================================================
  // SHEET 2: Laporan Pengeluaran (Mutasi Kas)
  // =========================================================
  const wsMutasi = wb.addWorksheet('Laporan Pengeluaran');
  addSheetBanner(
    wsMutasi,
    `LAPORAN TRANSAKSI & PENGELUARAN KAS - ${pengaturan.namaKelas.toUpperCase()}`,
    headerStamp,
    9
  );

  const mutasiHeader = wsMutasi.getRow(4);
  mutasiHeader.values = [
    'Tanggal',
    'Tipe',
    'Kategori',
    'Deskripsi',
    'Pemasukan',
    'Pengeluaran',
    'Metode',
    'PIC',
    'Saldo Berjalan',
  ];
  mutasiHeader.height = 24;
  mutasiHeader.eachCell((cell) => {
    cell.fill = PASTEL_HEADER_FILL;
    cell.font = { bold: true, size: 10, color: { argb: 'FF4C1D95' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = THIN_BORDER;
  });

  // Baris 5: Basis Iuran Siswa Terkumpul
  const baseRow = wsMutasi.getRow(5);
  baseRow.values = [
    '-',
    'Iuran Siswa',
    'Iuran Bulanan',
    'Total iuran siswa terkumpul',
    ringkasan.totalIuranTerkumpul,
    0,
    '-',
    'Sistem',
    { formula: 'E5-F5' },
  ];
  baseRow.getCell(5).numFmt = '"Rp "#,##0';
  baseRow.getCell(6).numFmt = '"Rp "#,##0';
  baseRow.getCell(9).numFmt = '"Rp "#,##0';
  baseRow.eachCell((cell) => {
    cell.fill = PASTEL_BLUE_FILL;
    cell.font = { bold: true, size: 10 };
    cell.border = THIN_BORDER;
  });

  const sortedTx = [...transaksiList].sort((a, b) =>
    a.tanggal.localeCompare(b.tanggal)
  );
  sortedTx.forEach((t, idx) => {
    const r = 6 + idx;
    const row = wsMutasi.getRow(r);
    const isMasuk = t.tipe === 'masuk';
    row.values = [
      t.tanggal,
      isMasuk ? 'Pemasukan' : 'Pengeluaran',
      t.kategori,
      t.deskripsi,
      isMasuk ? t.nominal : 0,
      isMasuk ? 0 : t.nominal,
      t.metode,
      t.pic,
      { formula: `I${r - 1}+E${r}-F${r}` },
    ];
    row.getCell(5).numFmt = '"Rp "#,##0';
    row.getCell(6).numFmt = '"Rp "#,##0';
    row.getCell(9).numFmt = '"Rp "#,##0';
    row.getCell(2).fill = isMasuk ? PASTEL_GREEN_FILL : PASTEL_PINK_FILL;
    row.eachCell((cell) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 10 };
    });
    row.getCell(9).font = { bold: true, size: 10 };
  });

  wsMutasi.columns = [
    { width: 13 },
    { width: 14 },
    { width: 20 },
    { width: 30 },
    { width: 16 },
    { width: 16 },
    { width: 12 },
    { width: 15 },
    { width: 18 },
  ];

  // =========================================================
  // SHEET 3: Rekap Tunggakan
  // =========================================================
  const wsRekap = wb.addWorksheet('Rekap Tunggakan');
  addSheetBanner(
    wsRekap,
    `REKAPITULASI KAS & TUNGGAKAN - ${pengaturan.namaKelas.toUpperCase()}`,
    headerStamp,
    5
  );

  const summaryItems: Array<[string, number, boolean]> = [
    ['Total Siswa Aktif', ringkasan.totalSiswa, false],
    ['Siswa Lunas', ringkasan.siswaLunas, false],
    ['Siswa Belum Lunas', ringkasan.siswaBelumLunas, false],
    ['Total Iuran Terkumpul', ringkasan.totalIuranTerkumpul, true],
    ['Total Tunggakan', ringkasan.totalTunggakan, true],
    ['Pemasukan Lain', ringkasan.pemasukanLain, true],
    ['Total Pengeluaran', ringkasan.totalPengeluaran, true],
    ['Saldo Kas Saat Ini', ringkasan.saldoKasSaatIni, true],
  ];

  const sumHead = wsRekap.getRow(4);
  sumHead.values = ['Ringkasan Keuangan', 'Nilai'];
  sumHead.eachCell((c) => {
    c.fill = PASTEL_HEADER_FILL;
    c.font = { bold: true, size: 10, color: { argb: 'FF4C1D95' } };
    c.border = THIN_BORDER;
  });

  summaryItems.forEach(([label, val, isRp], i) => {
    const r = wsRekap.getRow(5 + i);
    r.values = [label, val];
    r.getCell(1).border = THIN_BORDER;
    r.getCell(2).border = THIN_BORDER;
    r.getCell(2).font = { bold: true, size: 10 };
    if (isRp) r.getCell(2).numFmt = '"Rp "#,##0';
    if (label === 'Saldo Kas Saat Ini') {
      r.getCell(1).fill = PASTEL_BLUE_FILL;
      r.getCell(2).fill = PASTEL_BLUE_FILL;
    }
  });

  const tunggakStart = 15;
  const tTitle = wsRekap.getCell(`A${tunggakStart - 1}`);
  tTitle.value = `Daftar Siswa Menunggak (s.d. ${BULAN_PANJANG[pengaturan.batasBulanAktif]})`;
  tTitle.font = { bold: true, size: 11, color: { argb: 'FF9D174D' } };

  const tHead = wsRekap.getRow(tunggakStart);
  tHead.values = [
    'No Absen',
    'Nama Siswa',
    'Bulan Belum Dibayar',
    'Jumlah Bulan',
    'Total Tunggakan',
  ];
  tHead.eachCell((c) => {
    c.fill = PASTEL_PINK_FILL;
    c.font = { bold: true, size: 10, color: { argb: 'FF9D174D' } };
    c.border = THIN_BORDER;
  });

  const arrears = activeStudents
    .map((s) => {
      const bln = getBulanTunggakanSiswa(
        s,
        dueLimit,
        pengaturan.mulaiBulanAktif ?? 0
      );
      return { siswa: s, bln };
    })
    .filter((item) => item.bln.length > 0);

  arrears.forEach(({ siswa: s, bln }, idx) => {
    const r = wsRekap.getRow(tunggakStart + 1 + idx);
    r.values = [
      s.absen,
      s.nama,
      bln.map((b) => BULAN_PENDEK[b]).join(', '),
      bln.length,
      bln.length * pengaturan.iuranPerBulan,
    ];
    r.getCell(5).numFmt = '"Rp "#,##0';
    r.eachCell((c) => {
      c.border = THIN_BORDER;
      c.font = { size: 10 };
    });
  });

  if (arrears.length > 0) {
    const sumRowIdx = tunggakStart + 1 + arrears.length;
    const sumRow = wsRekap.getRow(sumRowIdx);
    sumRow.values = [
      '',
      'TOTAL TUNGGAKAN',
      '',
      { formula: `SUM(D${tunggakStart + 1}:D${sumRowIdx - 1})` },
      { formula: `SUM(E${tunggakStart + 1}:E${sumRowIdx - 1})` },
    ];
    sumRow.getCell(5).numFmt = '"Rp "#,##0';
    sumRow.eachCell((c) => {
      c.fill = PASTEL_PINK_FILL;
      c.font = { bold: true, size: 10, color: { argb: 'FF9D174D' } };
      c.border = THIN_BORDER;
    });
  }

  wsRekap.columns = [
    { width: 24 },
    { width: 24 },
    { width: 28 },
    { width: 15 },
    { width: 18 },
  ];

  const safeClass = pengaturan.namaKelas.replace(/[^a-zA-Z0-9_-]/g, '_');
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, `Laporan_Kas_${safeClass}_per_${fileStamp}.xlsx`);
}
