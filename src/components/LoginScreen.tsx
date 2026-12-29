import React, { useState } from 'react';
import { Lock, User, ShieldCheck, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { api } from '../utils/api';
import type { UserSession } from '../types';
import { Mascot, SkyBackdropDecor } from './Mascot';

interface LoginScreenProps {
  onLoginSuccess: (user: UserSession) => void;
}

const BIDANG_ACCOUNTS = [
  {
    username: 'lalulintas',
    label: 'Bidang Lalu Lintas',
    kode: 'LL',
    desc: 'Akses khusus SPJ & Pegawai Bidang Lalu Lintas',
    bg: 'bg-[#FFD147]',
    border: 'border-[#D9A300]',
    text: 'text-[#1B2A4A]',
  },
  {
    username: 'angkutan',
    label: 'Bidang Angkutan',
    kode: 'ANG',
    desc: 'Akses khusus SPJ & Pegawai Bidang Angkutan',
    bg: 'bg-[#7378DF]',
    border: 'border-[#4D52B8]',
    text: 'text-white',
  },
  {
    username: 'tspk',
    label: 'Bidang TSPK',
    kode: 'TSPK',
    desc: 'Akses khusus SPJ & Pegawai Bidang TSPK',
    bg: 'bg-[#3AB879]',
    border: 'border-[#228B56]',
    text: 'text-white',
  },
  {
    username: 'sekretariat',
    label: 'Sekretariat',
    kode: 'SEK',
    desc: 'SPJ Sekretariat + Koordinator Verifikasi & Master Data',
    bg: 'bg-[#1E5AA8]',
    border: 'border-[#123D78]',
    text: 'text-white',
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

  const quickFill = (uname: string) => {
    setUsername(uname);
    setPassword('dishub123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#57B8FF] flex items-center justify-center p-4 sm:p-6 relative">
      <SkyBackdropDecor />

      <div className="relative z-10 w-full max-w-4xl bg-[#FFFDF7] rounded-[2.25rem] border-[6px] border-[#1B2A4A] shadow-[0_14px_0_rgba(27,42,74,0.22)] overflow-hidden">
        <div className="grid md:grid-cols-12">
          {/* Left Hero / Branding & Quick Bidang Selector */}
          <div className="md:col-span-7 p-6 sm:p-8 bg-[#FEF9EA] border-b-4 md:border-b-0 md:border-r-4 border-[#1B2A4A]/10 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 bg-[#F26444] text-white font-display font-bold text-xs tracking-wide px-3.5 py-1 rounded-full shadow-[0_3px_0_#C24326]">
                    <Sparkles className="w-3.5 h-3.5" /> DINAS PERHUBUNGAN
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1B2A4A] mt-3 leading-tight">
                    SITRANSISI
                  </h1>
                  <p className="text-sm font-semibold text-[#1B2A4A]/75 mt-1">
                    Sistem Informasi Transparansi Administrasi
                  </p>
                </div>
                <Mascot bubbleText="Selamat Datang!" size="md" />
              </div>

              <div className="mt-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1B2A4A]/60 mb-3">
                  Pilih Akses Bidang (Klik untuk isi akun demo):
                </p>
                <div className="space-y-2.5">
                  {BIDANG_ACCOUNTS.map((acc) => {
                    const active = username === acc.username;
                    return (
                      <button
                        key={acc.username}
                        type="button"
                        onClick={() => quickFill(acc.username)}
                        className={`tactile-card w-full text-left px-4 py-3 rounded-2xl border-b-4 ${acc.bg} ${acc.border} ${acc.text} flex items-center justify-between gap-3 cursor-pointer ${
                          active ? 'ring-4 ring-[#1B2A4A]/30 scale-[1.01]' : 'opacity-95 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-display font-bold text-xs bg-black/15 px-2.5 py-1 rounded-xl shrink-0">
                            {acc.kode}
                          </span>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-base leading-tight">
                              {acc.label}
                            </div>
                            <div className="text-xs opacity-85 truncate">{acc.desc}</div>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-lg shrink-0">
                          {acc.username}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#1B2A4A]/10 flex items-center gap-2 text-xs text-[#1B2A4A]/70">
              <ShieldCheck className="w-4 h-4 text-[#3AB879] shrink-0" />
              <span>
                Setiap bidang memiliki hak akses terpisah. Password default demo: <code className="font-bold bg-[#1B2A4A]/10 px-1.5 py-0.5 rounded">dishub123</code>
              </span>
            </div>
          </div>

          {/* Right Login Form */}
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-center bg-[#FFFDF7]">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-[#1B2A4A]">Masuk Aplikasi</h2>
              <p className="text-sm text-[#1B2A4A]/65 mt-1">
                Login terlebih dahulu sesuai bidang Anda untuk membuat & mencetak SPJ SPPD.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-[#1B2A4A]/75 mb-1.5">
                  Username Bidang
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#1B2A4A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: lalulintas / angkutan / tspk / sekretariat"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border-2 border-[#1B2A4A]/20 focus:border-[#1E5AA8] focus:outline-none font-semibold text-sm text-[#1B2A4A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-[#1B2A4A]/75 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#1B2A4A]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-white border-2 border-[#1B2A4A]/20 focus:border-[#1E5AA8] focus:outline-none font-semibold text-sm text-[#1B2A4A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1B2A4A]/50 hover:text-[#1B2A4A] p-1 cursor-pointer"
                    aria-label="Tampilkan password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-2xl bg-[#FFE5DF] border-2 border-[#F26444] text-[#9E280E] text-xs font-bold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="tactile-card w-full py-3.5 px-5 rounded-2xl bg-[#F26444] hover:bg-[#E55434] text-white font-display font-bold text-base border-b-4 border-[#B83D20] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Memeriksa Akun...' : 'Masuk ke SITRANSISI'}
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            <div className="mt-6 p-3.5 rounded-2xl bg-[#EEF7FF] border-2 border-[#57B8FF]/40 text-xs text-[#1B2A4A]/80">
              <div className="font-bold text-[#1E5AA8] mb-1">Kelengkapan 7 Berkas SPJ SPPD:</div>
              <p className="leading-relaxed">
                Surat Tugas (ST), Blangko SPPD, Tanda Terima SPPD, Rincian SPPD, Lampiran SPPD,
                Laporan Hasil Perjalanan, & Foto Kegiatan SPPD.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
