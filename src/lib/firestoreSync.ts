import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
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

export async function findOrCreateAdminClass(
  uid: string,
  defaultPengaturan: PengaturanKelas
): Promise<string> {
  if (!db) throw new Error('Firebase belum dikonfigurasi.');

  const classesRef = collection(db, 'classes');
  const q = query(classesRef, where('adminUids', 'array-contains', uid), limit(1));
  const snap = await getDocs(q);

  if (!snap.empty) {
    return snap.docs[0].id;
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
  });

  return newDoc.id;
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
        batasBulanAktif: Number(d.batasBulanTagihan ?? 5),
        kategoriMasuk: Array.isArray(katList.masuk)
          ? katList.masuk
          : ['Saldo Awal', 'Sumbangan', 'Dana Kegiatan', 'Lainnya'],
        kategoriKeluar: Array.isArray(katList.keluar)
          ? katList.keluar
          : ['Perlengkapan Kelas', 'Fotokopi & ATK', 'Konsumsi', 'Acara Kelas', 'Lainnya'],
        shareToken: d.shareToken ?? '',
        adminUids: Array.isArray(d.adminUids) ? d.adminUids : [],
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
      batasBulanTagihan: next.batasBulanAktif,
      kategoriList: {
        masuk: next.kategoriMasuk,
        keluar: next.kategoriKeluar,
      },
      shareToken: next.shareToken,
    },
    { merge: true }
  );
}
