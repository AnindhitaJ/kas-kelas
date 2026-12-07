import {
  Home,
  Users,
  ArrowLeftRight,
  Settings,
  Wallet,
  Cloud,
  HardDrive,
  Eye,
  LogIn,
  FolderPlus,
  Archive,
} from 'lucide-react';
import { TabId } from '../types/kas';
import { useKasStore } from '../store/useKasStore';
import { BULAN_PANJANG } from '../types/kas';

interface SidebarProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  readOnly?: boolean;
  onOpenAuth: () => void;
  onOpenCreateClass: () => void;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'iuran', label: 'Iuran Siswa', icon: Users },
  { id: 'mutasi', label: 'Mutasi Kas', icon: ArrowLeftRight },
  { id: 'arsip', label: 'Kelas & Arsip', icon: Archive },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  activeTab,
  onChange,
  readOnly,
  onOpenAuth,
  onOpenCreateClass,
}: SidebarProps) {
  const { pengaturan, mode, user, classId, classList, switchActiveClass } = useKasStore();

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-dvh bg-white/85 backdrop-blur-md border-r border-purple-100 p-4 justify-between">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-1">
          <div className="w-10 h-10 rounded-2xl bg-[#F3E8FF] border border-purple-200 flex items-center justify-center text-purple-700 shadow-xs shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-extrabold text-slate-800 leading-tight">
              KasKelas
            </h1>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {pengaturan.namaKelas} &bull; TA {pengaturan.tahunAjaran}
            </p>
          </div>
        </div>

        {/* Class Switcher (Admin Cloud) or Period Badge */}
        {!readOnly && mode === 'admin' && classList.length > 0 ? (
          <div className="space-y-2">
            <select
              value={classId ?? ''}
              onChange={(e) => switchActiveClass(e.target.value)}
              aria-label="Pilih Kelas"
              className="w-full bg-[#FAF8F5] border border-purple-200 rounded-2xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas} ({c.tahunAjaran}){c.arsip ? ' [Arsip]' : ''}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between gap-1.5">
              {pengaturan.arsip ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  <Archive className="w-3 h-3" />
                  Arsip
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-slate-500 truncate">
                  s.d. {BULAN_PANJANG[pengaturan.batasBulanAktif]}
                </span>
              )}
              <button
                type="button"
                onClick={onOpenCreateClass}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-900 cursor-pointer shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Kelas Baru
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl px-3 py-2 bg-[#FAF8F5] border border-purple-100 text-[11px] font-semibold text-slate-600">
            Tagihan Aktif: <span className="text-purple-800 font-bold">s.d. {BULAN_PANJANG[pengaturan.batasBulanAktif]}</span>
          </div>
        )}

        {/* Navigation Links */}
        <nav aria-label="Navigasi Desktop" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm transition cursor-pointer ${
                  isActive
                    ? 'bg-[#F3E8FF] text-purple-900 font-bold shadow-2xs'
                    : 'text-slate-600 font-medium hover:bg-purple-50/70 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mode / Auth Status */}
      <div className="pt-4 border-t border-purple-100">
        {readOnly ? (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
            <Eye className="w-4 h-4 shrink-0" />
            <span>Mode Lihat Saja</span>
          </div>
        ) : mode === 'admin' && user ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#D1FAE5]/70 border border-emerald-200 text-emerald-900 text-xs font-bold cursor-pointer hover:bg-[#D1FAE5] transition"
          >
            <Cloud className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="text-left min-w-0">
              <p className="leading-tight">Cloud Aktif</p>
              <p className="text-[10px] font-medium text-emerald-800/80 truncate">
                {user.email ?? user.displayName ?? 'Admin'}
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] hover:bg-[#F3E8FF]/60 border border-purple-200 text-purple-800 text-xs font-bold transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              Mode Demo
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px]">
              <LogIn className="w-3 h-3" />
              Masuk
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}
