import { Home, Users, ArrowLeftRight, Archive, Settings } from 'lucide-react';
import { TabId } from '../types/kas';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'iuran', label: 'Iuran', icon: Users },
  { id: 'mutasi', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'arsip', label: 'Arsip', icon: Archive },
  { id: 'pengaturan', label: 'Setelan', icon: Settings },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-md border-t border-purple-100 px-2 py-1.5 z-30"
    >
      <div className="grid grid-cols-5 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#F3E8FF] text-purple-800 font-semibold'
                  : 'text-slate-500 hover:bg-purple-50/60 hover:text-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className="text-[11px] leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
