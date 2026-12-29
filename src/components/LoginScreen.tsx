import React, { useState } from 'react';
import { Lock, User, ShieldCheck, ArrowRight, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { api } from '../utils/api';
import type { UserSession } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (user: UserSession) => void;
}

const ADMIN_UTAMA_ACCOUNT = {
  username: 'admin',
  password: 'admin123',
  label: 'Admin Utama',
  kode: 'ADM',
  desc: 'Generate Pegawai dari Dokumen (Excel/Word) & Ubah Pejabat TTD',
};

const BIDANG_ACCOUNTS = [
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
    desc: 'SPJ & Pegawai Bidang TSPK',
    dot: '#53D3D1',
    softBg: '#EBFBF9',
  },
  {
    username: 'sekretariat',
    label: 'Sekretariat',
    kode: 'SEK',
    desc: 'SPJ Sekretariat + Koordinator & Master Data',
    dot: '#4FB6F8',
    softBg: '#EAF6FF',
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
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
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Gagal masuk. Periksa username & password.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (uname: string, pass = 'dishub123') => {
    setUsername(uname);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F8FD] grid lg:grid-cols-12">
      {/* Left Clean Onboarding Panel (Inspired by reference's airy white + blush illustration) */}
      <div className="lg:col-span-6 bg-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white border border-slate-100 p-1 flex items-center justify-center shadow-[0_6px_18px_rgba(15,23,42,0.08)] shrink-0">
            <img
              src="/logo-sitransisi-mark.png"
              alt="Logo SITRANSISI"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="font-extrabold text-lg text-[#1E293B] leading-tight">SITRANSISI</div>
            <div className="text-xs font-medium text-slate-400">
              Dinas Perhubungan Kab. Lampung Selatan
            </div>
          </div>
        </div>

        <div className="my-8 flex flex-col items-center text-center max-w-md mx-auto">
          <img
            src="/logo-sitransisi.png"
            alt="SITRANSISI — Sistem Informasi Transparansi Administrasi"
            className="w-60 sm:w-72 h-auto object-contain drop-shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
          />
          <p className="text-sm text-slate-500 mt-5 leading-relaxed">
            Buat 7 berkas resmi SPJ SPPD (Surat Tugas, Blangko SPD, Tanda Terima, Rincian Biaya,
            Surat Pernyataan, Laporan Hasil, &amp; Foto Kegiatan) hanya dengan sekali input.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {['7 Berkas Resmi A4', 'Dasar Surat Otomatis', 'Alur SRIKANDI Bupati'].map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F4F8FD] text-xs font-semibold text-slate-600"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4FB6F8]" />
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center lg:justify-start gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#53D3D1]" />
          <span>Akses login terpisah untuk Lalu Lintas, Angkutan, TSPK, dan Sekretariat.</span>
        </div>
      </div>

      {/* Right Clean Sign-In Form */}
      <div className="lg:col-span-6 p-6 sm:p-12 lg:p-16 flex flex-col justify-center">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-7">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#EAF6FF] text-[#228BE6] text-xs font-bold mb-3">
              Masuk Akun Bidang
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
              Selamat Datang 👋
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Pilih akses bidang Anda atau masukkan username &amp; password untuk mulai membuat SPJ.
            </p>
          </div>

          {/* Soft Pastel Bidang Quick Pills */}
          <div className="mb-6 space-y-2.5">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Pilih Cepat Akun Akses
            </div>

            {/* Admin Utama Highlight Card */}
            <button
              type="button"
              onClick={() => quickFill(ADMIN_UTAMA_ACCOUNT.username, ADMIN_UTAMA_ACCOUNT.password)}
              className={`soft-pill w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer ${
                username === ADMIN_UTAMA_ACCOUNT.username
                  ? 'bg-[#1E293B] text-white border-[#1E293B] shadow-[0_8px_22px_rgba(30,41,59,0.28)]'
                  : 'bg-white text-[#1E293B] border-[#4FB6F8]/40 hover:border-[#4FB6F8] shadow-[0_4px_14px_rgba(30,64,115,0.05)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                  style={{
                    backgroundColor:
                      username === ADMIN_UTAMA_ACCOUNT.username ? '#4FB6F8' : '#EAF6FF',
                    color: username === ADMIN_UTAMA_ACCOUNT.username ? '#FFFFFF' : '#1C7ED6',
                  }}
                >
                  {ADMIN_UTAMA_ACCOUNT.kode}
                </span>
                <div className="min-w-0">
                  <div className="font-extrabold text-xs sm:text-sm leading-tight">
                    {ADMIN_UTAMA_ACCOUNT.label}{' '}
                    <span className="font-normal opacity-75">(@admin / admin123)</span>
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      username === ADMIN_UTAMA_ACCOUNT.username ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {ADMIN_UTAMA_ACCOUNT.desc}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#4FB6F8]/15 text-[#4FB6F8] shrink-0">
                MASTER
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              {BIDANG_ACCOUNTS.map((acc) => {
                const active = username === acc.username;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => quickFill(acc.username, 'dishub123')}
                    className={`soft-pill text-left p-3 rounded-2xl border flex items-center gap-2.5 cursor-pointer ${
                      active
                        ? 'bg-[#4FB6F8] text-white border-[#4FB6F8] shadow-[0_8px_20px_rgba(79,182,248,0.3)]'
                        : 'bg-white text-[#1E293B] border-slate-100 hover:border-[#4FB6F8]/50 shadow-[0_4px_14px_rgba(30,64,115,0.04)]'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : acc.softBg,
                        color: active ? '#FFFFFF' : acc.dot,
                      }}
                    >
                      {acc.kode}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-xs leading-tight truncate">{acc.label}</div>
                      <div
                        className={`text-[11px] truncate ${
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

          <form onSubmit={handleSubmit} className="soft-card rounded-3xl p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Username</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="lalulintas / angkutan / tspk / sekretariat"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-11 pr-11 py-3 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label="Tampilkan password"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="soft-pill w-full py-3.5 px-6 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-sm shadow-[0_10px_24px_rgba(79,182,248,0.35)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Memeriksa Akun...' : 'Masuk ke SITRANSISI'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
