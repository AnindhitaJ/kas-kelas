import { Wallet, Eye, Cloud, LogIn, HardDrive } from 'lucide-react';
import { useKasStore } from '../store/useKasStore';
import { BULAN_PANJANG } from '../types/kas';

interface HeaderProps {
  readOnly?: boolean;
  onOpenAuth: () => void;
}

export function Header({ readOnly, onOpenAuth }: HeaderProps) {
  const { pengaturan, mode, user } = useKasStore();

  return (
    <header className="md:hidden sticky top-0 z-20 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-purple-100/80 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#F3E8FF] border border-purple-200 flex items-center justify-center text-purple-700 shadow-xs shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold text-slate-800 leading-tight">
                KasKelas
              </h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E0E7FF] text-indigo-700 truncate max-w-[110px]">
                {pengaturan.namaKelas}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              TA {pengaturan.tahunAjaran} &bull; s.d. {BULAN_PANJANG[pengaturan.batasBulanAktif]}
            </p>
          </div>
        </div>

        {readOnly ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
            <Eye className="w-3.5 h-3.5" />
            Lihat Saja
          </span>
        ) : mode === 'admin' && user ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#D1FAE5] text-emerald-900 border border-emerald-200 shrink-0 cursor-pointer"
            title={user.email ?? 'Admin Cloud'}
          >
            <Cloud className="w-3.5 h-3.5 text-emerald-700" />
            Cloud
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-purple-700 border border-purple-200 hover:bg-purple-50 transition shrink-0 cursor-pointer"
          >
            {mode === 'demo' ? (
              <HardDrive className="w-3.5 h-3.5" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            Masuk
          </button>
        )}
      </div>
    </header>
  );
}
