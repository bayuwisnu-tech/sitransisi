import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Printer,
  Users,
} from 'lucide-react';
import type { SpjRecord, UserSession } from '../types';
import { formatHariTanggalID, todayISO } from '../utils/format';

interface DashboardCalendarClockProps {
  user: UserSession;
  accountSpjList: SpjRecord[];
  onOpenSpj: (spj: SpjRecord) => void;
  onCreateOnDate: (dateISO: string) => void;
}

const BULAN_NAMA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_NAMA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_SINGKAT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function toISODate(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function expandDateRange(startISO: string, endISO: string): string[] {
  const startStr = String(startISO || '').slice(0, 10);
  const endStr = String(endISO || startISO || '').slice(0, 10);
  if (!startStr) return [];
  const sParts = startStr.split('-').map(Number);
  const eParts = (endStr < startStr ? startStr : endStr).split('-').map(Number);
  if (sParts.length !== 3 || eParts.length !== 3) return [];
  const cur = new Date(sParts[0], sParts[1] - 1, sParts[2]);
  const end = new Date(eParts[0], eParts[1] - 1, eParts[2]);
  const dates: string[] = [];
  let guard = 0;
  while (cur <= end && guard < 62) {
    dates.push(toISODate(cur.getFullYear(), cur.getMonth(), cur.getDate()));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return dates;
}

export const DashboardCalendarClock: React.FC<DashboardCalendarClockProps> = ({
  user,
  accountSpjList,
  onOpenSpj,
  onCreateOnDate,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const todayStr = todayISO();
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Map every date ISO -> list of SPJs for THIS ACCOUNT ONLY
  const tripsByDate = useMemo(() => {
    const map = new Map<string, SpjRecord[]>();
    for (const spj of accountSpjList) {
      const dates = expandDateRange(spj.tanggalBerangkat, spj.tanggalKembali);
      for (const d of dates) {
        const list = map.get(d) || [];
        if (!list.some((x) => x.id === spj.id)) {
          list.push(spj);
        }
        map.set(d, list);
      }
    }
    return map;
  }, [accountSpjList]);

  // Accent palette matched to the logged-in account
  const theme = useMemo(() => {
    if (user.role === 'super_admin') {
      return {
        label: 'Admin Utama',
        dot: '#0B2A4A',
        softBg: '#EAF6FF',
        border: '#4FB6F8',
        text: '#0B2A4A',
        pillBg: '#4FB6F8',
      };
    }
    if (user.bidangId === 'lalulintas') {
      return {
        label: user.bidangNama,
        dot: '#F6B744',
        softBg: '#FFF7E6',
        border: '#F6B744',
        text: '#B4690E',
        pillBg: '#F6B744',
      };
    }
    if (user.bidangId === 'angkutan') {
      return {
        label: user.bidangNama,
        dot: '#7482D6',
        softBg: '#F0F2FD',
        border: '#7482D6',
        text: '#5260B8',
        pillBg: '#7482D6',
      };
    }
    if (user.bidangId === 'tspk') {
      return {
        label: user.bidangNama,
        dot: '#53D3D1',
        softBg: '#EBFBF9',
        border: '#53D3D1',
        text: '#0F8B8D',
        pillBg: '#53D3D1',
      };
    }
    return {
      label: user.bidangNama,
      dot: '#4FB6F8',
      softBg: '#EAF6FF',
      border: '#4FB6F8',
      text: '#1C7ED6',
      pillBg: '#4FB6F8',
    };
  }, [user]);

  // Build calendar cells (Monday-first grid)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekdayMon0 = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      iso: string;
      day: number;
      inCurrentMonth: boolean;
      isSunday: boolean;
    }[] = [];

    for (let i = startWeekdayMon0 - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({
        iso: toISODate(prevY, prevM, d),
        day: d,
        inCurrentMonth: false,
        isSunday: (cells.length + 1) % 7 === 0,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: toISODate(viewYear, viewMonth, day),
        day,
        inCurrentMonth: true,
        isSunday: (cells.length + 1) % 7 === 0,
      });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= trailing; day++) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({
        iso: toISODate(nextY, nextM, day),
        day,
        inCurrentMonth: false,
        isSunday: (cells.length + 1) % 7 === 0,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const markedDaysInViewMonth = useMemo(() => {
    let count = 0;
    for (const [iso, list] of tripsByDate.entries()) {
      if (iso.startsWith(monthPrefix) && list.length > 0) count++;
    }
    return count;
  }, [tripsByDate, monthPrefix]);

  const selectedDayTrips = tripsByDate.get(selectedDate) || [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(todayISO());
  };

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const liveDateLabel = `${HARI_NAMA[now.getDay()]}, ${now.getDate()} ${BULAN_NAMA[now.getMonth()]} ${now.getFullYear()}`;

  return (
    <div className="grid lg:grid-cols-12 gap-5">
      {/* Left Column: Digital Clock + Selected Date Agenda */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        {/* Live Digital Clock Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#0B2A4A] via-[#123A63] to-[#1A4E82] text-white p-6 shadow-[0_14px_34px_rgba(11,42,74,0.22)] relative overflow-hidden">
          <div
            className="absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-20 blur-xl pointer-events-none"
            style={{ backgroundColor: '#4FB6F8' }}
          />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-[#53D3D1] animate-pulse" />
                JAM DIGITAL LIVE
              </span>
              <span className="text-[11px] font-bold text-[#4FB6F8] bg-white/10 px-2.5 py-1 rounded-full">
                WIB
              </span>
            </div>

            <div>
              <div className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums leading-none flex items-baseline gap-1">
                <span>{hh}</span>
                <span className="text-[#4FB6F8] animate-pulse">:</span>
                <span>{mm}</span>
                <span className="text-[#4FB6F8] animate-pulse">:</span>
                <span className="text-[#F6B744] text-3xl sm:text-4xl">{ss}</span>
              </div>
              <div className="text-sm font-semibold text-white/90 mt-2.5 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#53D3D1] shrink-0" />
                <span>{liveDateLabel}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs">
              <span className="text-white/75">Akun Kalender Aktif</span>
              <span className="font-bold text-white px-2.5 py-0.5 rounded-full bg-white/15">
                {theme.label}
              </span>
            </div>
          </div>
        </div>

        {/* Selected Date Detail Card */}
        <div className="rounded-3xl p-5 flex-1 flex flex-col justify-between gap-4 bg-gradient-to-br from-[#F1F8FF] via-white to-[#EEFBF9] border border-[#C5DFF8] shadow-[0_10px_28px_rgba(30,64,115,0.07)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCEBFA]">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#1C7ED6]">
                  Jadwal Perjalanan Dinas
                </div>
                <div className="font-extrabold text-sm sm:text-base text-[#1E293B] mt-0.5">
                  {formatHariTanggalID(selectedDate)}
                </div>
              </div>
              <span
                className="px-3 py-1 rounded-full text-[11px] font-extrabold shrink-0 border"
                style={{
                  backgroundColor: selectedDayTrips.length > 0 ? theme.softBg : '#FFFFFF',
                  color: selectedDayTrips.length > 0 ? theme.text : '#475569',
                  borderColor: selectedDayTrips.length > 0 ? theme.border : '#CBD5E1',
                }}
              >
                {selectedDayTrips.length} SPPD
              </span>
            </div>

            {selectedDayTrips.length === 0 ? (
              <div className="rounded-2xl bg-white/85 border border-dashed border-[#B7D6F5] p-4 text-center space-y-2">
                <div className="text-xs font-semibold text-slate-600">
                  Belum ada jadwal perjalanan dinas <strong>{theme.label}</strong> pada tanggal ini.
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                {selectedDayTrips.map((spj) => (
                  <div
                    key={spj.id}
                    className="rounded-2xl p-3.5 border transition hover:shadow-sm"
                    style={{
                      backgroundColor: theme.softBg,
                      borderColor: `${theme.border}55`,
                    }}
                  >
                    <div className="font-extrabold text-xs text-[#1E293B] line-clamp-2">
                      {spj.peruntukan}
                    </div>
                    <div className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 shrink-0" style={{ color: theme.text }} />
                        <span className="truncate font-semibold">{spj.tempatTujuan}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                        <span>{spj.jamPelaksanaan}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3 h-3 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {spj.pegawai.map((p) => p.nama).join(', ')}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSpj(spj)}
                      className="mt-2.5 w-full py-1.5 px-3 rounded-full bg-white text-[#1E293B] hover:text-[#1C7ED6] text-[11px] font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3 h-3" /> Buka &amp; Cetak 7 Berkas
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onCreateOnDate(selectedDate)}
            className="soft-pill w-full py-2.5 px-4 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_6px_16px_rgba(79,182,248,0.28)] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Buat SPJ di Tanggal Ini
          </button>
        </div>
      </div>

      {/* Right Column: Big Interactive Monthly Calendar */}
      <div className="lg:col-span-8 rounded-3xl p-5 sm:p-6 bg-white border border-[#C9E1F8] shadow-[0_12px_32px_rgba(30,64,115,0.08)] flex flex-col justify-between">
        <div>
          {/* Calendar Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3.5 border-b border-[#E3EFFB]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-extrabold text-[#1E293B]">
                  {BULAN_NAMA[viewMonth]} {viewYear}
                </h3>
                <span
                  className="text-[11px] font-bold px-3 py-1 rounded-full"
                  style={{ backgroundColor: theme.softBg, color: theme.text }}
                >
                  Khusus {theme.label} • {markedDaysInViewMonth} hari terjadwal
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Tanggal bertanda otomatis menampilkan perjalanan dinas milik akun{' '}
                <strong>{theme.label}</strong> saja. Klik tanggal untuk lihat detail.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                className="w-9 h-9 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center transition cursor-pointer"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="px-3.5 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#4FB6F8] text-slate-600 hover:text-white text-xs font-bold transition cursor-pointer"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                className="w-9 h-9 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center transition cursor-pointer"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 mb-2.5">
            {HARI_SINGKAT.map((h, idx) => (
              <div
                key={h}
                className={`text-center text-[11px] sm:text-xs font-extrabold uppercase tracking-wider py-2 rounded-xl border ${
                  idx === 6
                    ? 'text-rose-600 bg-[#FFF1F3] border-[#FACDD5]'
                    : 'text-[#1E4E79] bg-[#EAF4FE] border-[#CFE4FA]'
                }`}
              >
                {h}
              </div>
            ))}
          </div>

          {/* Big Day Grid */}
          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell) => {
              const dayTrips = tripsByDate.get(cell.iso) || [];
              const hasTrip = dayTrips.length > 0;
              const isToday = cell.iso === todayStr;
              const isSelected = cell.iso === selectedDate;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell.iso);
                    if (!cell.inCurrentMonth) {
                      const [y, m] = cell.iso.split('-').map(Number);
                      setViewYear(y);
                      setViewMonth(m - 1);
                    }
                  }}
                  style={
                    hasTrip && cell.inCurrentMonth
                      ? {
                          backgroundColor: theme.softBg,
                          borderColor: isSelected ? '#0B2A4A' : theme.border,
                        }
                      : undefined
                  }
                  className={`min-h-[68px] sm:min-h-[84px] p-1.5 sm:p-2 rounded-2xl border-[1.5px] text-left flex flex-col justify-between transition cursor-pointer ${
                    !cell.inCurrentMonth
                      ? 'bg-[#F1F5F9]/80 border-[#E2E8F0] text-slate-400'
                      : hasTrip
                        ? 'shadow-sm'
                        : isToday
                          ? 'bg-[#E6F4FF] border-[#4FB6F8] shadow-xs'
                          : cell.isSunday
                            ? 'bg-[#FFF5F7] border-[#FBD3DC] hover:border-rose-400 hover:bg-[#FFEBF0]'
                            : 'bg-[#F6FAFF] border-[#D5E6F7] hover:border-[#4FB6F8] hover:bg-[#EAF5FF]'
                  } ${isSelected ? 'ring-2 ring-[#0B2A4A] border-[#0B2A4A]' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm font-extrabold ${
                        isToday
                          ? 'bg-[#4FB6F8] text-white shadow-sm'
                          : !cell.inCurrentMonth
                            ? 'text-slate-300'
                            : cell.isSunday
                              ? 'text-rose-500'
                              : 'text-[#1E293B]'
                      }`}
                    >
                      {cell.day}
                    </span>

                    {hasTrip && (
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold text-white leading-none"
                        style={{ backgroundColor: theme.pillBg }}
                      >
                        {dayTrips.length}
                      </span>
                    )}
                  </div>

                  {hasTrip && cell.inCurrentMonth && (
                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      <div
                        className="text-[10px] font-bold truncate leading-tight"
                        style={{ color: theme.text }}
                        title={dayTrips[0].peruntukan}
                      >
                        {dayTrips[0].tempatTujuan || dayTrips[0].peruntukan}
                      </div>
                      {dayTrips.length > 1 && (
                        <div className="text-[9px] font-semibold text-slate-500 leading-tight">
                          +{dayTrips.length - 1} lainnya
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Legend */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#4FB6F8]" /> Hari Ini
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-sm border"
                style={{ backgroundColor: theme.softBg, borderColor: theme.border }}
              />
              Ada Perjalanan Dinas ({theme.label})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border-2 border-[#1E293B]" /> Tanggal Dipilih
            </span>
          </div>
          <span className="text-slate-400">
            Total {accountSpjList.length} SPPD akun ini
          </span>
        </div>
      </div>
    </div>
  );
};
