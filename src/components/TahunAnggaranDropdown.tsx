import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface TahunAnggaranDropdownProps {
  value: number;
  years: number[];
  onChange: (year: number) => void;
  variant?: 'full' | 'header';
}

const CalendarBadgeIcon: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dim =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-6 h-6' : 'w-[22px] h-[22px]';
  return (
    <div className="flex flex-col items-center justify-center">
      <svg viewBox="0 0 28 28" className={dim} aria-hidden="true">
        {/* Calendar body */}
        <rect
          x="3"
          y="5.5"
          width="22"
          height="18.5"
          rx="3.5"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="1.9"
        />
        {/* Sky-blue header strip */}
        <path
          d="M4 9 C4 7.2 5.2 6.4 6.5 6.4 H21.5 C22.8 6.4 24 7.2 24 9 V11.5 H4 Z"
          fill="#93C5FD"
        />
        <line x1="3.5" y1="11.5" x2="24.5" y2="11.5" stroke="#0F172A" strokeWidth="1.7" />
        {/* Top binder rings */}
        <line
          x1="9"
          y1="3.2"
          x2="9"
          y2="7.2"
          stroke="#0F172A"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <line
          x1="19"
          y1="3.2"
          x2="19"
          y2="7.2"
          stroke="#0F172A"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Crisp date grid dots */}
        <rect x="7" y="14.2" width="2.8" height="2.4" rx="0.6" fill="#0F172A" />
        <rect x="12.6" y="14.2" width="2.8" height="2.4" rx="0.6" fill="#0F172A" />
        <rect x="18.2" y="14.2" width="2.8" height="2.4" rx="0.6" fill="#0F172A" />
        <rect x="7" y="18.6" width="2.8" height="2.4" rx="0.6" fill="#0F172A" />
        <rect x="12.6" y="18.6" width="2.8" height="2.4" rx="0.6" fill="#0F172A" />
        <rect x="18.2" y="18.6" width="2.8" height="2.4" rx="0.6" fill="#60A5FA" />
      </svg>
      <span className="mt-0.5 block w-4 h-[2px] rounded-full bg-slate-300/80" />
    </div>
  );
};

export const TahunAnggaranDropdown: React.FC<TahunAnggaranDropdownProps> = ({
  value,
  years,
  onChange,
  variant = 'full',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const isHeader = variant === 'header';

  return (
    <div ref={rootRef} className={`relative ${isHeader ? 'inline-block' : 'w-full'}`}>
      {/* Trigger Button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`group flex items-center justify-between gap-2.5 bg-white text-left transition cursor-pointer ${
          isHeader
            ? `rounded-2xl px-2.5 py-1.5 border-[1.5px] ${
                open
                  ? 'border-[#4DA3FF] shadow-[0_0_0_3px_rgba(77,163,255,0.22)]'
                  : 'border-[#BFD6EE] hover:border-[#4DA3FF] shadow-xs'
              }`
            : `w-full rounded-2xl px-3.5 py-2.5 border-[1.5px] ${
                open
                  ? 'border-[#4DA3FF] shadow-[0_0_0_4px_rgba(77,163,255,0.22)]'
                  : 'border-[#BFD6EE] hover:border-[#60A5FA] shadow-xs'
              }`
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`shrink-0 flex items-center justify-center bg-[#EEF2F8] ${
              isHeader ? 'w-8 h-8 rounded-xl' : 'w-11 h-11 rounded-xl'
            }`}
          >
            <CalendarBadgeIcon size={isHeader ? 'sm' : 'md'} />
          </div>
          <div className="min-w-0">
            <div
              className={`font-extrabold text-[#0F172A] leading-tight truncate ${
                isHeader ? 'text-xs' : 'text-sm sm:text-[15px]'
              }`}
            >
              Tahun Anggaran {value}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-block shrink-0 rounded-[3px] bg-[#0F266E] ${
                  isHeader ? 'w-2.5 h-2.5' : 'w-3 h-3'
                }`}
              />
              <span
                className={`font-medium text-[#94A3B8] leading-none truncate ${
                  isHeader ? 'text-[10.5px]' : 'text-xs'
                }`}
              >
                Tahun Anggaran
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-1">
          <span
            className={`w-px bg-slate-200 ${isHeader ? 'h-5' : 'h-7'}`}
            aria-hidden="true"
          />
          <ChevronDown
            className={`text-[#0F172A] transition-transform duration-200 ${
              isHeader ? 'w-4 h-4' : 'w-5 h-5'
            } ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {/* Rich Dropdown List Menu matching reference screenshot */}
      {open && (
        <div
          role="listbox"
          aria-label="Pilih Tahun Anggaran"
          className={`absolute z-50 mt-2 rounded-2xl bg-white border border-slate-200/90 shadow-[0_18px_44px_rgba(15,23,42,0.16)] p-2.5 space-y-1.5 ${
            isHeader ? 'right-0 w-72' : 'left-0 right-0'
          }`}
        >
          {years.map((yr) => {
            const selected = yr === value;
            return (
              <button
                key={yr}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(yr);
                  setOpen(false);
                }}
                className={`w-full rounded-xl px-3.5 py-3 flex items-center gap-3.5 text-left transition cursor-pointer ${
                  selected
                    ? 'bg-[#4368FA] text-white shadow-[0_8px_20px_rgba(67,104,250,0.3)]'
                    : 'bg-white hover:bg-[#F3F6FD] text-[#0F172A]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center ${
                    selected ? 'bg-white shadow-xs' : 'bg-[#EEF2F8]'
                  }`}
                >
                  <CalendarBadgeIcon size="lg" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`font-extrabold text-[15px] leading-tight truncate ${
                      selected ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    Tahun Anggaran {yr}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="inline-block w-3 h-3 rounded-[3px] bg-[#0F266E] shrink-0" />
                    <span
                      className={`text-xs font-medium leading-none truncate ${
                        selected ? 'text-white/75' : 'text-[#94A3B8]'
                      }`}
                    >
                      Tahun Anggaran
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
