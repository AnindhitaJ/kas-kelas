import { useState, useEffect } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { MetodeBayar, TipeTransaksi, Transaksi } from '../../types/kas';
import { formatRibuan, getTodayISO, parseRibuan } from '../../utils/format';

interface AddTransactionModalProps {
  isOpen: boolean;
  editingTx?: Transaksi | null;
  kategoriMasuk: string[];
  kategoriKeluar: string[];
  onClose: () => void;
  onAdd: (data: Omit<Transaksi, 'id'>) => void;
  onUpdate?: (id: string, data: Omit<Transaksi, 'id'>) => void;
}

export function AddTransactionModal({
  isOpen,
  editingTx,
  kategoriMasuk,
  kategoriKeluar,
  onClose,
  onAdd,
  onUpdate,
}: AddTransactionModalProps) {
  const [tipe, setTipe] = useState<TipeTransaksi>('keluar');
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [kategori, setKategori] = useState(kategoriKeluar[0] ?? 'Lainnya');
  const [deskripsi, setDeskripsi] = useState('');
  const [nominal, setNominal] = useState('');
  const [metode, setMetode] = useState<MetodeBayar>('Cash');
  const [pic, setPic] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setTipe(editingTx.tipe);
      setTanggal(editingTx.tanggal);
      setKategori(editingTx.kategori);
      setDeskripsi(editingTx.deskripsi);
      setNominal(formatRibuan(String(editingTx.nominal)));
      setMetode(editingTx.metode);
      setPic(editingTx.pic);
    } else {
      setTipe('keluar');
      setTanggal(getTodayISO());
      setKategori(kategoriKeluar[0] ?? 'Lainnya');
      setDeskripsi('');
      setNominal('');
      setMetode('Cash');
      setPic('');
    }
  }, [isOpen, editingTx, kategoriKeluar]);

  useEffect(() => {
    const list = tipe === 'masuk' ? kategoriMasuk : kategoriKeluar;
    if (!list.includes(kategori) && (!editingTx || editingTx.kategori !== kategori)) {
      setKategori(list[0] ?? 'Lainnya');
    }
  }, [tipe, kategoriMasuk, kategoriKeluar, kategori, editingTx]);

  if (!isOpen) return null;

  const categories = tipe === 'masuk' ? kategoriMasuk : kategoriKeluar;
  const allCategories = categories.includes(kategori)
    ? categories
    : [kategori, ...categories];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseRibuan(nominal);
    if (!numeric || !deskripsi.trim()) return;

    const payload: Omit<Transaksi, 'id'> = {
      tipe,
      tanggal,
      kategori,
      deskripsi: deskripsi.trim(),
      nominal: numeric,
      metode,
      pic: pic.trim() || 'Bendahara',
    };

    if (editingTx && onUpdate) {
      onUpdate(editingTx.id, payload);
    } else {
      onAdd(payload);
    }

    setDeskripsi('');
    setNominal('');
    setPic('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-purple-100 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800">
            {editingTx ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white text-slate-500 hover:text-slate-700 border border-slate-200 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tipe Masuk / Keluar */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-purple-100/60 rounded-2xl mb-4">
          <button
            type="button"
            onClick={() => setTipe('masuk')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              tipe === 'masuk'
                ? 'bg-[#D1FAE5] text-emerald-900 shadow-xs'
                : 'text-slate-600'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            Pemasukan Lain
          </button>
          <button
            type="button"
            onClick={() => setTipe('keluar')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              tipe === 'keluar'
                ? 'bg-[#FCE7F3] text-pink-900 shadow-xs'
                : 'text-slate-600'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Pengeluaran
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-300"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Kategori
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-300"
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Deskripsi
            </label>
            <input
              type="text"
              placeholder="Contoh: Beli kertas HVS 1 rim"
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              className="w-full bg-white border border-purple-100 rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nominal (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="50.000"
                value={nominal}
                onChange={(e) => setNominal(formatRibuan(e.target.value))}
                className="w-full bg-white border border-purple-100 rounded-2xl pl-10 pr-3.5 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-purple-300"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Metode
              </label>
              <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-2xl border border-purple-100">
                {(['Cash', 'Transfer'] as MetodeBayar[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetode(m)}
                    className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      metode === m
                        ? 'bg-[#F3E8FF] text-purple-800'
                        : 'text-slate-500'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                PIC / Penanggung Jawab
              </label>
              <input
                type="text"
                placeholder="Contoh: Bu Rina"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="w-full bg-white border border-purple-100 rounded-2xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 mt-1 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition cursor-pointer"
          >
            {editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </button>
        </form>
      </div>
    </div>
  );
}
