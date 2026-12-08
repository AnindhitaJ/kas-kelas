import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  ClassSummary,
  PengaturanKelas,
  PembayaranBulan,
  Siswa,
  Transaksi,
} from '../types/kas';

export interface FirestoreClassCallbacks {
  onPengaturan: (p: PengaturanKelas) => void;
  onStudentsAndPayments: (
    students: Omit<Siswa, 'pembayaran'>[],
    paymentsByStudent: Record<string, Record<number, PembayaranBulan>>
  ) => void;
  onTransactions: (txs: Transaksi[]) => void;
  onError: (message: string) => void;
}

function generateShareToken(): string {
  return Math.random().toString(36).slice(2, 10);
}

export async function ensureAdminClasses(
  uid: string,
  defaultPengaturan: PengaturanKelas
): Promise<{ classes: ClassSummary[]; activeClassId: string }> {
  if (!db) throw new Error('Firebase belum dikonfigurasi.');

  const classesRef = collection(db, 'classes');
  const q = query(classesRef, where('adminUids', 'array-contains', uid));
  const snap = await getDocs(q);

  if (!snap.empty) {
    const list: ClassSummary[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        namaKelas: String(d.namaKelas ?? 'Kelas'),
        tahunAjaran: String(d.tahunAjaran ?? ''),
        arsip: Boolean(d.arsip ?? false),
      };
    });
    // Urutkan kelas aktif di atas, arsip di bawah
    list.sort((a, b) => Number(a.arsip) - Number(b.arsip));
    return { classes: list, activeClassId: list[0].id };
  }

  const newDoc = await addDoc(classesRef, {
    namaKelas: defaultPengaturan.namaKelas,
    tahunAjaran: defaultPengaturan.tahunAjaran,
    iuranPerBulan: defaultPengaturan.iuranPerBulan,
    batasBulanTagihan: defaultPengaturan.batasBulanAktif,
    kategoriList: {
      masuk: defaultPengaturan.kategoriMasuk,
      keluar: defaultPengaturan.kategoriKeluar,
    },
    adminUids: [uid],
    shareToken: generateShareToken(),
    arsip: false,
  });

  const created: ClassSummary = {
    id: newDoc.id,
    namaKelas: defaultPengaturan.namaKelas,
    tahunAjaran: defaultPengaturan.tahunAjaran,
    arsip: false,
  };
  return { classes: [created], activeClassId: newDoc.id };
}

export async function createAdminClass(
  uid: string,
  params: {
    namaKelas: string;
    tahunAjaran: string;
    iuranPerBulan: number;
    mulaiBulanAktif: number;
    batasBulanAktif: number;
    autoBulanAktif?: boolean;
    kategoriMasuk: string[];
    kategoriKeluar: string[];
    copyStudents?: Siswa[];
  }
): Promise<ClassSummary> {
  if (!db) throw new Error('Firebase belum dikonfigurasi.');

  const newDoc = await addDoc(collection(db, 'classes'), {
    namaKelas: params.namaKelas.trim(),
    tahunAjaran: params.tahunAjaran.trim(),
    iuranPerBulan: params.iuranPerBulan,
    mulaiBulanTagihan: params.mulaiBulanAktif,
    batasBulanTagihan: params.batasBulanAktif,
    autoBulanAktif: params.autoBulanAktif !== false,
    kategoriList: {
      masuk: params.kategoriMasuk,
      keluar: params.kategoriKeluar,
    },
    adminUids: [uid],
    shareToken: generateShareToken(),
    arsip: false,
  });

  if (params.copyStudents && params.copyStudents.length > 0) {
    const batch = writeBatch(db);
    const studentsCol = collection(db, 'classes', newDoc.id, 'students');
    for (const s of params.copyStudents.filter((st) => st.aktif)) {
      batch.set(doc(studentsCol), {
        noAbsen: s.absen,
        namaSiswa: s.nama,
        statusAktif: true,
        mulaiBulanTagihan: 0,
      });
    }
    await batch.commit();
  }

  return {
    id: newDoc.id,
    namaKelas: params.namaKelas.trim(),
    tahunAjaran: params.tahunAjaran.trim(),
    arsip: false,
  };
}

export function subscribeToClass(
  classId: string,
  expectedShareToken: string | null,
  callbacks: FirestoreClassCallbacks
): Unsubscribe {
  if (!db) return () => {};

  const classRef = doc(db, 'classes', classId);
  const studentsRef = collection(db, 'classes', classId, 'students');
  const paymentsRef = collection(db, 'classes', classId, 'payments');
  const txRef = collection(db, 'classes', classId, 'transactions');

  let cachedStudents: Omit<Siswa, 'pembayaran'>[] = [];
  let cachedPayments: Record<string, Record<number, PembayaranBulan>> = {};
  let tokenValidated = expectedShareToken === null;

  const unsubClass = onSnapshot(
    classRef,
    (snap) => {
      if (!snap.exists()) {
        callbacks.onError('Kelas tidak ditemukan.');
        return;
      }
      const d = snap.data();
      if (expectedShareToken !== null && d.shareToken !== expectedShareToken) {
        tokenValidated = false;
        callbacks.onError('Token akses Lihat Saja tidak valid.');
        return;
      }
      tokenValidated = true;

      const katList = d.kategoriList ?? {};
      callbacks.onPengaturan({
        namaKelas: d.namaKelas ?? 'Kelas 1A',
        tahunAjaran: d.tahunAjaran ?? '2026/2027',
        iuranPerBulan: Number(d.iuranPerBulan ?? 10000),
        mulaiBulanAktif: Number(d.mulaiBulanTagihan ?? 0),
        batasBulanAktif: Number(d.batasBulanTagihan ?? 5),
        autoBulanAktif: d.autoBulanAktif !== false,
        kategoriMasuk: Array.isArray(katList.masuk)
          ? katList.masuk
          : ['Saldo Awal', 'Sumbangan', 'Dana Kegiatan', 'Lainnya'],
        kategoriKeluar: Array.isArray(katList.keluar)
          ? katList.keluar
          : ['Perlengkapan Kelas', 'Fotokopi & ATK', 'Konsumsi', 'Acara Kelas', 'Lainnya'],
        shareToken: d.shareToken ?? '',
        adminUids: Array.isArray(d.adminUids) ? d.adminUids : [],
        arsip: Boolean(d.arsip ?? false),
      });
    },
    (err) => callbacks.onError(err.message)
  );

  const unsubStudents = onSnapshot(
    studentsRef,
    (snap) => {
      if (!tokenValidated && expectedShareToken !== null) return;
      cachedStudents = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          absen: Number(d.noAbsen ?? 0),
          nama: String(d.namaSiswa ?? ''),
          aktif: Boolean(d.statusAktif ?? true),
          mulaiBulanTagihan: Number(d.mulaiBulanTagihan ?? 0),
        };
      });
      callbacks.onStudentsAndPayments(cachedStudents, cachedPayments);
    },
    (err) => callbacks.onError(err.message)
  );

  const unsubPayments = onSnapshot(
    paymentsRef,
    (snap) => {
      if (!tokenValidated && expectedShareToken !== null) return;
      const map: Record<string, Record<number, PembayaranBulan>> = {};
      snap.docs.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.status !== 'lunas') return;
        const studentId = String(d.studentId ?? '');
        const bulan = Number(d.bulan);
        if (!studentId || Number.isNaN(bulan)) return;
        if (!map[studentId]) map[studentId] = {};
        map[studentId][bulan] = {
          tanggalBayar: String(d.tanggalBayar ?? ''),
          nominal: Number(d.nominal ?? 0),
          status: 'lunas',
        };
      });
      cachedPayments = map;
      callbacks.onStudentsAndPayments(cachedStudents, cachedPayments);
    },
    (err) => callbacks.onError(err.message)
  );

  const unsubTx = onSnapshot(
    txRef,
    (snap) => {
      if (!tokenValidated && expectedShareToken !== null) return;
      const txs: Transaksi[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          tipe: d.tipe === 'masuk' ? 'masuk' : 'keluar',
          tanggal: String(d.tanggal ?? ''),
          kategori: String(d.kategori ?? 'Lainnya'),
          deskripsi: String(d.deskripsi ?? ''),
          nominal: Number(d.nominal ?? 0),
          metode: d.metode === 'Transfer' ? 'Transfer' : 'Cash',
          pic: String(d.pic ?? 'Bendahara'),
        };
      });
      callbacks.onTransactions(txs);
    },
    (err) => callbacks.onError(err.message)
  );

  return () => {
    unsubClass();
    unsubStudents();
    unsubPayments();
    unsubTx();
  };
}

export async function fsSetPembayaranSiswa(
  classId: string,
  studentId: string,
  existingPayments: Record<number, PembayaranBulan>,
  bulanTercentang: number[],
  tanggalBayar: string,
  nominal: number
): Promise<void> {
  if (!db) return;
  const batch = writeBatch(db);
  const nextSet = new Set(bulanTercentang);

  for (let m = 0; m < 12; m++) {
    const payRef = doc(db, 'classes', classId, 'payments', `${studentId}_${m}`);
    const wasPaid = Boolean(existingPayments[m]);
    const isNowPaid = nextSet.has(m);

    if (isNowPaid && !wasPaid) {
      batch.set(payRef, {
        studentId,
        bulan: m,
        tanggalBayar,
        nominal,
        status: 'lunas',
      });
    } else if (!isNowPaid && wasPaid) {
      batch.delete(payRef);
    }
  }

  await batch.commit();
}

export async function fsTambahSiswaSatuan(
  classId: string,
  absen: number,
  nama: string
): Promise<void> {
  if (!db) return;
  await addDoc(collection(db, 'classes', classId, 'students'), {
    noAbsen: absen,
    namaSiswa: nama.trim(),
    statusAktif: true,
    mulaiBulanTagihan: 0,
  });
}

export async function fsTambahSiswaMassal(
  classId: string,
  items: Array<{ absen: number; nama: string }>
): Promise<void> {
  if (!db || items.length === 0) return;
  const batch = writeBatch(db);
  const colRef = collection(db, 'classes', classId, 'students');
  for (const item of items) {
    const newRef = doc(colRef);
    batch.set(newRef, {
      noAbsen: item.absen,
      namaSiswa: item.nama,
      statusAktif: true,
      mulaiBulanTagihan: 0,
    });
  }
  await batch.commit();
}

export async function fsToggleAktifSiswa(
  classId: string,
  studentId: string,
  nextAktif: boolean
): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'classes', classId, 'students', studentId), {
    statusAktif: nextAktif,
  });
}

export async function fsTambahTransaksi(
  classId: string,
  data: Omit<Transaksi, 'id'>
): Promise<void> {
  if (!db) return;
  await addDoc(collection(db, 'classes', classId, 'transactions'), data);
}

export async function fsUpdateTransaksi(
  classId: string,
  txId: string,
  data: Omit<Transaksi, 'id'>
): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'classes', classId, 'transactions', txId), data);
}

export async function fsHapusTransaksi(
  classId: string,
  txId: string
): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'classes', classId, 'transactions', txId));
}

export async function fsUpdatePengaturan(
  classId: string,
  next: PengaturanKelas
): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'classes', classId),
    {
      namaKelas: next.namaKelas,
      tahunAjaran: next.tahunAjaran,
      iuranPerBulan: next.iuranPerBulan,
      mulaiBulanTagihan: next.mulaiBulanAktif ?? 0,
      batasBulanTagihan: next.batasBulanAktif,
      autoBulanAktif: next.autoBulanAktif !== false,
      kategoriList: {
        masuk: next.kategoriMasuk,
        keluar: next.kategoriKeluar,
      },
      shareToken: next.shareToken,
      arsip: Boolean(next.arsip ?? false),
    },
    { merge: true }
  );
}
