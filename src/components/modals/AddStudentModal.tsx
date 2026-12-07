import { useState } from 'react';
import { X, UserPlus, ListPlus } from 'lucide-react';

interface AddStudentModalProps {
  isOpen: boolean;
  nextAbsenDefault: number;
  onClose: () => void;
  onAddSingle: (absen: number, nama: string) => void;
  onAddBulk: (rawText: string) => number;
}

export function AddStudentModal({
  isOpen,
  nextAbsenDefault,
  onClose,
  onAddSingle,
  onAddBulk,
}: AddStudentModalProps) {
  const [mode, setMode] = useState<'satuan' | 'massal'>('satuan');
  const [absen, setAbsen] = useState<string>(String(nextAbsenDefault));
  const [nama, setNama] = useState('');
  const [bulkText, setBulkText] = useState('');

  if (!isOpen) return null;

  const detectedLines = bulkText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'satuan') {
      if (!nama.trim()) return;
      onAddSingle(Number(absen) || nextAbsenDefault, nama);
      setNama('');
      setAbsen(String((Number(absen) || nextAbsenDefault) + 1));
      onClose();
    } else {
      const count = onAddBulk(bulkText);
      if (count > 0) {
        setBulkText('');
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-purple-100 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800">Tambah Siswa</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white text-slate-500 hover:text-slate-700 border border-slate-200 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-purple-100/60 rounded-2xl mb-4">
          <button
            type="button"
            onClick={() => setMode('satuan')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'satuan'
                ? 'bg-white text-purple-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Input Satuan
          </button>
          <button
            type="button"
            onClick={() => setMode('massal')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'massal'
                ? 'bg-white text-purple-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <ListPlus className="w-4 h-4" />
            Input Massal
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'satuan' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nomor Absen
                </label>
                <input
                  type="number"
                  min={1}
                  value={absen}
                  onChange={(e) => setAbsen(e.target.value)}
                  className="w-full bg-white border border-purple-100 rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Farah Nadia"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full bg-white border border-purple-100 rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
                  required
                />
              </div>
            </>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-600">
                  Paste Daftar Siswa (1 baris = 1 siswa)
                </label>
                <span className="text-[11px] font-bold text-purple-700 bg-[#F3E8FF] px-2 py-0.5 rounded-full">
                  {detectedLines} baris
                </span>
              </div>
              <textarea
                rows={6}
                placeholder={`Contoh format:\n6. Farah Nadia\n7. Gilang Ramadhan\n\nAtau cukup nama saja per baris:\nFarah Nadia\nGilang Ramadhan`}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                className="w-full bg-white border border-purple-100 rounded-2xl p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-300"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Nomor absen otomatis terbaca jika diawali angka, atau dilanjutkan otomatis dari absen terakhir.
              </p>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition cursor-pointer"
          >
            {mode === 'satuan' ? 'Tambah Siswa' : `Tambahkan ${detectedLines || ''} Siswa`}
          </button>
        </form>
      </div>
    </div>
  );
}
