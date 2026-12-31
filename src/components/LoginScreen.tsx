import React, { useMemo, useState } from 'react';
import { Lock, User, ShieldCheck, ArrowRight, Eye, EyeOff, CheckCircle2, Calendar } from 'lucide-react';
import { api } from '../utils/api';
import type { UserSession } from '../types';
import { AnimatedLogo, SiJalanRoadBanner } from './AnimatedLogo';
import { OfficialLogoStrip } from './OfficialLogoStrip';
import { UserAvatar } from './Mascot';

export const BASE_START_YEAR = 2026;
export const SELECTED_YEAR_STORAGE_KEY = 'sijalan_active_year_v1';
export const KNOWN_YEARS_STORAGE_KEY = 'sijalan_known_years_v1';

export function buildAutoYearList(extraYears: number[] = []): number[] {
  const currentYear = new Date().getFullYear();
  const yearSet = new Set<number>();
  // Mulai dari tahun peluncuran (2026) sampai tahun berjalan sekarang — otomatis bertambah tiap ganti tahun!
  const minStart = Math.min(BASE_START_YEAR, currentYear);
  for (let y = minStart; y <= currentYear; y++) {
    yearSet.add(y);
  }
  try {
    const raw = localStorage.getItem(KNOWN_YEARS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const y of parsed) {
          const n = Number(y);
          if (n >= 2024 && n <= 2050) yearSet.add(n);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  for (const y of extraYears) {
    if (y >= 2024 && y <= 2050) yearSet.add(y);
  }
  return Array.from(yearSet).sort((a, b) => b - a);
}

interface LoginScreenProps {
  onLoginSuccess: (user: UserSession, selectedYear: number) => void;
}

const BIDANG_ACCOUNTS = [
  {
    username: 'sekretariat',
    label: 'Sekretariat',
    kode: 'SEK',
    desc: 'SPJ Sekretariat + Monitoring Bidang',
    dot: '#4FB6F8',
    softBg: '#EAF6FF',
  },
  {
    username: 'lalulintas',
    label: 'Bidang Lalu Lintas',
    kode: 'LL',
    desc: 'SPJ & Pegawai Bidang Lalu Lintas',
    dot: '#F6B744',
    softBg: '#FFF7E6',
  },
  {
    username: 'angkutan',
    label: 'Bidang Angkutan',
    kode: 'ANG',
    desc: 'SPJ & Pegawai Bidang Angkutan',
    dot: '#7482D6',
    softBg: '#F0F2FD',
  },
  {
    username: 'tspk',
    label: 'Bidang TSPK',
    kode: 'TSPK',
    desc: 'Teknik Sarana, Prasarana & Keselamatan',
    dot: '#53D3D1',
    softBg: '#EBFBF9',
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const currentYear = new Date().getFullYear();
  const availableYears = useMemo(() => buildAutoYearList(), []);
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SELECTED_YEAR_STORAGE_KEY));
      if (saved && availableYears.includes(saved)) return saved;
    } catch {
      // ignore
    }
    return currentYear;
  });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await api.login(username.trim(), password);
      try {
        localStorage.setItem(SELECTED_YEAR_STORAGE_KEY, String(selectedYear));
      } catch {
        // ignore
      }
      onLoginSuccess(user, selectedYear);
    } catch (err: any) {
      setError(err.message || 'Gagal masuk. Periksa username & password.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (uname: string) => {
    setUsername(uname);
    setPassword('');
    setError('');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full bg-white flex flex-col justify-between">
      <div className="flex-1 min-h-0 w-full grid lg:grid-cols-12">
        {/* Left Clean Onboarding Panel */}
        <div className="lg:col-span-6 bg-white px-6 sm:px-10 lg:px-12 py-4 lg:py-5 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white border border-slate-100 p-1 flex items-center justify-center shadow-[0_4px_14px_rgba(15,23,42,0.08)] shrink-0">
                <img
                  src="/logo-sitransisi-mark.png"
                  alt="Logo SI-JALAN"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-extrabold text-base text-[#1E293B] leading-tight">SI-JALAN</div>
                <div className="text-[11px] font-medium text-slate-400">
                  Dinas Perhubungan Kab. Lampung Selatan
                </div>
              </div>
            </div>

            {/* 3 Logo Resmi: Pemkab Lampung Selatan • City Branding • Dishub Lampung Selatan */}
            <div className="rounded-2xl bg-white border border-[#D4E4F4] px-3 py-2">
              <OfficialLogoStrip compact />
            </div>
          </div>

          <div className="my-2 flex flex-col items-center text-center max-w-md mx-auto">
            <AnimatedLogo size="md" />
            <p className="text-xs sm:text-[13px] text-slate-500 mt-3 leading-relaxed">
              Kelola SPJ SPPD (7 berkas), Laporan Lembur (SPT, Absen, Tanda Terima &amp; Foto),
              serta Nota Dinas Pengajuan Pencairan Anggaran dalam satu aplikasi terpadu.
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {['7 Berkas SPPD A4', 'Laporan Lembur Lengkap', 'Nota Dinas Pencairan', 'Alur SRIKANDI'].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F8FD] text-[11px] font-semibold text-slate-600"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4FB6F8]" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-start gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#53D3D1]" />
            <span>Akses login terpisah untuk Lalu Lintas, Angkutan, TSPK, dan Sekretariat.</span>
          </div>
        </div>

        {/* Right Clean Sign-In Form */}
        <div className="lg:col-span-6 bg-white px-6 sm:px-10 lg:px-12 py-4 lg:py-5 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
                Selamat Datang 👋
              </h2>
              <span className="inline-block px-3 py-1 rounded-full bg-[#EAF6FF] text-[#228BE6] text-[11px] font-bold">
                Masuk Akun Bidang
              </span>
            </div>

            {/* Soft Pastel Bidang Quick Pills (Admin Utama disembunyikan — tetap bisa login via input Username & Password) */}
            <div className="mb-3.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Pilih Cepat Akun Bidang
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BIDANG_ACCOUNTS.map((acc) => {
                  const active = username === acc.username;
                  return (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => quickFill(acc.username)}
                      className={`soft-pill text-left px-3 py-2 rounded-2xl border-[1.5px] flex items-center gap-2.5 cursor-pointer ${
                        active
                          ? 'bg-[#4FB6F8] text-white border-[#4FB6F8] shadow-[0_6px_16px_rgba(79,182,248,0.28)]'
                          : 'bg-white text-[#1E293B] border-[#CFE0F2] hover:border-[#4FB6F8] shadow-[0_3px_10px_rgba(30,64,115,0.05)]'
                      }`}
                    >
                      <UserAvatar kode={acc.kode} size="sm" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs leading-tight truncate">{acc.label}</div>
                        <div
                          className={`text-[10.5px] truncate ${
                            active ? 'text-white/85' : 'text-slate-400'
                          }`}
                        >
                          @{acc.username}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="soft-card rounded-3xl p-4 sm:p-5 space-y-3">
              {/* Filter Tahun Anggaran (Sistem Dropdown List — Otomatis bertambah tiap ganti tahun) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="login-tahun-anggaran"
                    className="text-xs font-bold text-slate-600 flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#0F8B8D]" /> Tahun Anggaran
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBFBF9] text-[#0F8B8D]">
                    {selectedYear === currentYear ? 'Tahun Berjalan' : `Arsip TA ${selectedYear}`}
                  </span>
                </div>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#0F8B8D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="login-tahun-anggaran"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] focus:bg-white focus:border-[#0F8B8D] focus:ring-4 focus:ring-[#0F8B8D]/15 focus:outline-none text-xs sm:text-sm font-extrabold text-[#0F172A] cursor-pointer transition"
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr} className="font-bold text-[#0F172A]">
                        TA {yr} {yr === currentYear ? '(Tahun Berjalan / Terbaru)' : '(Arsip)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Username</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="sekretariat / ..."
                      className="w-full pl-10 pr-3 py-2.5 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-xs sm:text-sm font-semibold text-[#1E293B] transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-xs sm:text-sm font-semibold text-[#1E293B] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      aria-label="Tampilkan password"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="soft-pill w-full py-3 px-6 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-sm shadow-[0_8px_20px_rgba(79,182,248,0.32)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Memeriksa Akun...' : 'Masuk ke SI-JALAN'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Full-Width Edge-to-Edge SI-JALAN Highway Animation (menyatu dengan background putih, tanpa frame kartu) */}
      <SiJalanRoadBanner className="shrink-0" />
    </div>
  );
};
