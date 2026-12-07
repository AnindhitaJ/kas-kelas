import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface TahunAjaranPickerProps {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function TahunAjaranPicker({
  value,
  onChange,
  disabled,
  compact,
}: TahunAjaranPickerProps) {
  const [open, setOpen] = useState(false);
  const parsedStart = parseInt(value.split('/')[0] ?? '', 10);
  const initialBase = Number.isNaN(parsedStart) ? 2024 : Math.floor(parsedStart / 9) * 9;
  const [baseYear, setBaseYear] = useState(
    initialBase >= 2020 ? initialBase : 2024
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const years = Array.from({ length: 9 }, (_, i) => baseYear + i);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 text-left border focus:outline-none focus:ring-2 focus:ring-purple-300 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          compact
            ? 'bg-[#FAF8F5] border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800'
            : 'bg-white border-purple-100 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800'
        }`}
      >
        <span>{value || 'Pilih Tahun Ajaran'}</span>
        <Calendar className="w-4 h-4 text-purple-600 shrink-0" />
      </button>

      {open && !disabled && (
        <div className="absolute right-0 mt-1.5 w-64 z-50 bg-white rounded-2xl border border-purple-200 shadow-xl p-3">
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={() => setBaseYear((y) => Math.max(2015, y - 9))}
              className="p-1.5 rounded-xl hover:bg-purple-50 text-slate-600 cursor-pointer"
              aria-label="Tahun sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold text-slate-700">
              {years[0]} – {years[years.length - 1] + 1}
            </span>
            <button
              type="button"
              onClick={() => setBaseYear((y) => y + 9)}
              className="p-1.5 rounded-xl hover:bg-purple-50 text-slate-600 cursor-pointer"
              aria-label="Tahun berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {years.map((start) => {
              const label = `${start}/${start + 1}`;
              const isSelected = value === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onChange(label);
                    setOpen(false);
                  }}
                  className={`py-2 px-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-[#FAF8F5] text-slate-700 hover:bg-[#F3E8FF] hover:text-purple-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
