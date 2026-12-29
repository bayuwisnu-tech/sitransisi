import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PlusCircle,
  LogOut,
  FileText,
  FolderOpen,
  Database,
  Printer,
  Trash2,
  Edit3,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Sparkles,
  Users,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import type { BidangId, MasterData, SpjRecord, UserSession } from './types';
import { api } from './utils/api';
import { formatHariTanggalID, formatRupiah, hitungTotalBiaya } from './utils/format';
import { LoginScreen } from './components/LoginScreen';
import { Mascot } from './components/Mascot';
import { SpjFormModal } from './components/SpjFormModal';
import { SpjDocuments } from './components/SpjDocuments';
import { MasterDataView } from './components/MasterDataView';

type MainView = 'beranda' | 'arsip' | 'master' | 'form' | 'dokumen';

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [master, setMaster] = useState<MasterData | null>(null);
  const [spjList, setSpjList] = useState<SpjRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [view, setView] = useState<MainView>('beranda');
  const [selectedSpj, setSelectedSpj] = useState<SpjRecord | null>(null);
  const [editingSpj, setEditingSpj] = useState<SpjRecord | null>(null);

  const [filterBidang, setFilterBidang] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadAppData = useCallback(async (bidangFilter?: string) => {
    setLoadingData(true);
    try {
      const [mRes, sRes] = await Promise.all([
        api.getMaster(),
        api.getSpjList(bidangFilter),
      ]);
      setMaster(mRes);
      setSpjList(sRes.spjList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (user) {
      loadAppData(user.role === 'admin_sekretariat' ? filterBidang : undefined);
    }
  }, [user, filterBidang, loadAppData]);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setMaster(null);
    setSpjList([]);
    setSelectedSpj(null);
    setEditingSpj(null);
    setView('beranda');
  };

  const handleDeleteSpj = async (spj: SpjRecord) => {
    if (!confirm(`Hapus SPJ "${spj.peruntukan}" (${spj.nomorSPPD})?`)) return;
    await api.deleteSpj(spj.id);
    setSpjList((prev) => prev.filter((item) => item.id !== spj.id));
    if (selectedSpj?.id === spj.id) {
      setSelectedSpj(null);
      setView('beranda');
    }
  };

  const openCreatePage = () => {
    setEditingSpj(null);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditPage = (spj: SpjRecord) => {
    setEditingSpj(spj);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocumentPage = (spj: SpjRecord) => {
    setSelectedSpj(spj);
    setView('dokumen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredSpj = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return spjList;
    return spjList.filter((s) => {
      const names = s.pegawai.map((p) => p.nama.toLowerCase()).join(' ');
      return (
        s.peruntukan.toLowerCase().includes(q) ||
        s.nomorST.toLowerCase().includes(q) ||
        s.nomorSPPD.toLowerCase().includes(q) ||
        s.tempatTujuan.toLowerCase().includes(q) ||
        names.includes(q)
      );
    });
  }, [spjList, searchQuery]);

  const stats = useMemo(() => {
    const total = spjList.length;
    const srikandiPending = spjList.filter(
      (s) => s.penandatanganId === 'bupati' && s.srikandiStatus !== 'selesai_tte'
    ).length;
    const verified = spjList.filter((s) => s.statusVerifikasi === 'terverifikasi').length;
    const totalDana = spjList.reduce((acc, s) => acc + hitungTotalBiaya(s).grandTotal, 0);
    return { total, srikandiPending, verified, totalDana };
  }, [spjList]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center p-6">
        <div className="text-center">
          <Mascot bubbleText="Memuat..." size="md" />
          <div className="font-display font-bold text-lg text-[#1B2A4A] mt-2">
            Menyiapkan SITRANSISI...
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={(u) => setUser(u)} />;
  }

  const isAdmin = user.role === 'admin_sekretariat';

  const getBidangBadge = (bidangId: BidangId) => {
    const b = master?.bidangList.find((x) => x.id === bidangId);
    if (!b) return null;
    return (
      <span
        className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
        style={{
          backgroundColor: b.color,
          color: b.id === 'lalulintas' ? '#1B2A4A' : '#FFFFFF',
        }}
      >
        {b.nama}
      </span>
    );
  };

  const getPenandatanganLabel = (id: string) => {
    return master?.pejabatPenandatangan.find((p) => p.id === id)?.jabatanLabel || id;
  };

  const getStatusChip = (spj: SpjRecord) => {
    if (spj.penandatanganId === 'bupati' && spj.srikandiStatus !== 'selesai_tte') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#FFE5DF] text-[#9E280E] border border-[#F26444]">
          <AlertTriangle className="w-3 h-3" /> Urus ke SRIKANDI (Bupati)
        </span>
      );
    }
    if (spj.statusVerifikasi === 'terverifikasi') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#E3F7ED] text-[#146B40] border border-[#3AB879]">
          <CheckCircle2 className="w-3 h-3" /> Terverifikasi
        </span>
      );
    }
    if (spj.statusVerifikasi === 'revisi') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#FFF3CD] text-[#855800] border border-[#FFD147]">
          <Clock className="w-3 h-3" /> Perlu Revisi
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#EEF7FF] text-[#1E5AA8] border border-[#57B8FF]">
        <Clock className="w-3 h-3" /> Siap Cetak / Proses
      </span>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFDF7] text-[#1B2A4A] flex flex-col print:bg-white">
      {/* Full-Width Header (No constraining outer frame!) */}
      <header className="no-print w-full bg-[#FEF9EA] border-b-2 border-[#1B2A4A]/10 px-4 sm:px-8 lg:px-10 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-display font-bold text-xs px-3 py-1 rounded-full border-b-2 border-black/20"
                  style={{
                    backgroundColor: user.color,
                    color: user.bidangId === 'lalulintas' ? '#1B2A4A' : '#FFFFFF',
                  }}
                >
                  {user.bidangNama}
                </span>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 bg-[#1B2A4A] text-[#FFD147] font-display font-bold text-[11px] px-2.5 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" /> Koordinator Transparansi
                  </span>
                )}
              </div>
              <h1
                onClick={() => setView('beranda')}
                className="font-display text-2xl sm:text-3xl font-bold text-[#1B2A4A] mt-1 leading-none cursor-pointer"
              >
                SITRANSISI
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#1B2A4A]/70 mt-0.5">
                Sistem Informasi Transparansi Administrasi • Dinas Perhubungan Kabupaten Lampung Selatan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <div className="hidden sm:block">
              <Mascot bubbleText={`Halo, ${user.bidangKode}!`} size="sm" />
            </div>
            <div className="text-right hidden md:block">
              <div className="text-xs font-extrabold text-[#1B2A4A]">{user.nama}</div>
              <div className="text-[11px] font-semibold text-[#1B2A4A]/60">@{user.username}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="tactile-card px-3.5 py-2.5 rounded-2xl bg-white hover:bg-[#FFE5DF] text-[#1B2A4A] font-display font-bold text-xs border-2 border-b-4 border-[#1B2A4A]/20 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#F26444]" />
              Keluar
            </button>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedSpj(null);
                setView('beranda');
              }}
              className={`tactile-card px-5 py-2.5 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
                view === 'beranda'
                  ? 'bg-[#F26444] text-white border-[#B83D20]'
                  : 'bg-white text-[#1B2A4A]/75 border-[#E2DFD5] hover:bg-[#FFF4D6]'
              }`}
            >
              <Sparkles className="w-4 h-4" /> Beranda
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedSpj(null);
                setView('arsip');
              }}
              className={`tactile-card px-5 py-2.5 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
                view === 'arsip'
                  ? 'bg-[#FFD147] text-[#1B2A4A] border-[#D9A300]'
                  : 'bg-white text-[#1B2A4A]/75 border-[#E2DFD5] hover:bg-[#FFF4D6]'
              }`}
            >
              <FolderOpen className="w-4 h-4" /> Arsip SPJ ({spjList.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedSpj(null);
                setView('master');
              }}
              className={`tactile-card px-5 py-2.5 rounded-2xl font-display font-bold text-sm border-b-4 cursor-pointer flex items-center gap-2 ${
                view === 'master'
                  ? 'bg-[#3AB879] text-white border-[#228B56]'
                  : 'bg-white text-[#1B2A4A]/75 border-[#E2DFD5] hover:bg-[#FFF4D6]'
              }`}
            >
              <Database className="w-4 h-4" /> Data Master &amp; Dasar Surat
            </button>
          </div>

          <button
            type="button"
            onClick={openCreatePage}
            className={`tactile-card px-5 py-2.5 rounded-2xl font-display font-bold text-sm border-b-4 flex items-center gap-2 cursor-pointer ${
              view === 'form' && !editingSpj
                ? 'bg-[#1B2A4A] text-[#FFD147] border-black'
                : 'bg-[#1E5AA8] hover:bg-[#174C91] text-white border-[#113568]'
            }`}
          >
            <PlusCircle className="w-5 h-5 text-[#FFD147]" />
            Buat SPJ SPPD Baru
          </button>
        </div>
      </header>

      {/* Full-Width Main Content */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-10 py-6 print:p-0">
        {!master || loadingData ? (
          <div className="py-16 text-center font-display font-bold text-[#1B2A4A]/60">
            Memuat data administrasi SPJ...
          </div>
        ) : view === 'form' ? (
          <SpjFormModal
            user={user}
            master={master}
            initialSpj={editingSpj}
            onClose={() => {
              setEditingSpj(null);
              setView(selectedSpj ? 'dokumen' : 'beranda');
            }}
            onMasterRefresh={() => loadAppData(isAdmin ? filterBidang : undefined)}
            onSaved={(saved) => {
              setEditingSpj(null);
              setSpjList((prev) => {
                const exists = prev.some((x) => x.id === saved.id);
                return exists
                  ? prev.map((x) => (x.id === saved.id ? saved : x))
                  : [saved, ...prev];
              });
              setSelectedSpj(saved);
              setView('dokumen');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : view === 'dokumen' && selectedSpj ? (
          <SpjDocuments
            spj={selectedSpj}
            master={master}
            user={user}
            onBack={() => {
              setSelectedSpj(null);
              setView('beranda');
            }}
            onEdit={(s) => openEditPage(s)}
            onUpdated={(updated) => {
              setSelectedSpj(updated);
              setSpjList((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
            }}
          />
        ) : view === 'master' ? (
          <MasterDataView
            user={user}
            master={master}
            onRefresh={() => loadAppData(isAdmin ? filterBidang : undefined)}
          />
        ) : (
          <div className="space-y-6">
            {view === 'beranda' && (
              <>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <button
                    type="button"
                    onClick={openCreatePage}
                    className="tactile-card text-left p-5 rounded-3xl bg-[#FFD147] border-b-[6px] border-[#D9A300] text-[#1B2A4A] cursor-pointer flex flex-col justify-between min-h-[144px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-11 h-11 rounded-2xl bg-white/75 flex items-center justify-center">
                        <PlusCircle className="w-6 h-6 text-[#1B2A4A]" />
                      </span>
                      <span className="text-[11px] font-extrabold bg-[#1B2A4A] text-[#FFD147] px-2.5 py-1 rounded-full">
                        CEPAT
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-display font-bold text-xl leading-tight">
                        Buat SPJ SPPD
                      </div>
                      <div className="text-xs font-bold opacity-80 mt-1">
                        Input nama, dasar, TTD, hari/jam &amp; peruntukan → 7 berkas jadi!
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('arsip')}
                    className="tactile-card text-left p-5 rounded-3xl bg-[#7378DF] border-b-[6px] border-[#4D52B8] text-white cursor-pointer flex flex-col justify-between min-h-[144px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
                        <FileText className="w-6 h-6" />
                      </span>
                      <span className="font-display text-3xl font-bold">{stats.total}</span>
                    </div>
                    <div className="mt-3">
                      <div className="font-display font-bold text-lg leading-tight">
                        Total Berkas SPJ
                      </div>
                      <div className="text-xs opacity-90 mt-1">
                        Anggaran: {formatRupiah(stats.totalDana)}
                      </div>
                    </div>
                  </button>

                  <div className="p-5 rounded-3xl bg-[#3AB879] border-b-[6px] border-[#228B56] text-white flex flex-col justify-between min-h-[144px]">
                    <div className="flex items-center justify-between">
                      <span className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </span>
                      <span className="font-display text-3xl font-bold">{stats.verified}</span>
                    </div>
                    <div className="mt-3">
                      <div className="font-display font-bold text-lg leading-tight">
                        SPJ Terverifikasi
                      </div>
                      <div className="text-xs opacity-90 mt-1">
                        7 Dokumen lengkap &amp; sesuai format resmi
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-3xl bg-[#1E5AA8] border-b-[6px] border-[#123D78] text-white flex flex-col justify-between min-h-[144px]">
                    <div className="flex items-center justify-between">
                      <span className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
                        <AlertTriangle className="w-6 h-6 text-[#FFD147]" />
                      </span>
                      <span className="font-display text-3xl font-bold">
                        {stats.srikandiPending}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-display font-bold text-lg leading-tight">
                        Antrean SRIKANDI
                      </div>
                      <div className="text-xs opacity-90 mt-1 flex items-center justify-between gap-2">
                        <span>ST TTD Bupati</span>
                        <a
                          href={master.instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-[#FFD147] text-[#1B2A4A] font-bold px-2 py-0.5 rounded-lg text-[10px]"
                        >
                          Buka <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 7 Auto-Generated Documents Strip */}
                <div className="p-4 sm:p-5 rounded-3xl bg-[#FEF9EA] border-2 border-[#1B2A4A]/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="font-display font-bold text-base text-[#1B2A4A]">
                      1× Input Langsung Menghasilkan 7 Dokumen Resmi SPJ SPPD Pemkab Lampung Selatan:
                    </div>
                    <span className="text-xs font-bold text-[#1B2A4A]/60">
                      Siap Cetak A4 / Simpan PDF
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      '1. Surat Tugas (ST)',
                      '2. Blangko SPD (Lembar I & II)',
                      '3. Tanda Terima Biaya SPPD',
                      '4. Rincian Biaya & SPPD Rampung',
                      '5. Lampiran (Surat Pernyataan)',
                      '6. Laporan Hasil Perjalanan Dinas',
                      '7. Foto Kegiatan SPPD',
                    ].map((doc) => (
                      <span
                        key={doc}
                        className="px-3 py-1.5 rounded-xl bg-white border-2 border-[#1B2A4A]/12 text-xs font-extrabold text-[#1B2A4A]"
                      >
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Search & Sekretariat Bidang Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px] max-w-lg">
                <Search className="w-4 h-4 text-[#1B2A4A]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama pegawai, peruntukan, tujuan, atau nomor..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                />
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterBidang('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                      filterBidang === 'all'
                        ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                        : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15'
                    }`}
                  >
                    Semua Bidang
                  </button>
                  {master.bidangList.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setFilterBidang(b.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                        filterBidang === b.id
                          ? 'bg-[#1E5AA8] text-white border-[#1B2A4A]'
                          : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15'
                      }`}
                    >
                      {b.singkatan}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* SPJ List */}
            {filteredSpj.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#FEF9EA] border-2 border-dashed border-[#1B2A4A]/20 text-center space-y-3">
                <Mascot bubbleText="Belum ada SPJ!" size="md" />
                <div className="font-display font-bold text-lg text-[#1B2A4A]">
                  Belum ada data SPJ SPPD untuk ditampilkan
                </div>
                <p className="text-sm text-[#1B2A4A]/65 max-w-md mx-auto">
                  Klik tombol di bawah untuk membuat SPJ SPPD pertama Anda dengan cepat.
                </p>
                <button
                  type="button"
                  onClick={openCreatePage}
                  className="tactile-card inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F26444] text-white font-display font-bold text-sm border-b-4 border-[#B83D20] cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" /> Buat SPJ SPPD Sekarang
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSpj.map((spj) => {
                  const totalBiaya = hitungTotalBiaya(spj).grandTotal;
                  return (
                    <div
                      key={spj.id}
                      className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-b-4 border-[#1B2A4A]/15 hover:border-[#1E5AA8]/50 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {getBidangBadge(spj.bidangId)}
                          {getStatusChip(spj)}
                          <span className="text-[11px] font-bold text-[#1B2A4A]/55">
                            {spj.nomorSPPD}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base sm:text-lg text-[#1B2A4A] leading-snug">
                          {spj.peruntukan}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1B2A4A]/75 font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#7378DF]" />
                            {spj.pegawai.map((p) => p.nama).join(', ')}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#3AB879]" />
                            {formatHariTanggalID(spj.tanggalBerangkat)} • {spj.jamPelaksanaan}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1B2A4A]/65">
                          <span>
                            TTD ST: <strong>{getPenandatanganLabel(spj.penandatanganId)}</strong>
                          </span>
                          <span>
                            Tujuan: <strong>{spj.tempatTujuan}</strong>
                          </span>
                          <span>
                            Total SPPD:{' '}
                            <strong className="text-[#1E5AA8]">{formatRupiah(totalBiaya)}</strong>
                          </span>
                          <span>
                            Foto: <strong>{spj.fotoKegiatan?.length || 0}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openDocumentPage(spj)}
                          className="tactile-card px-4 py-2.5 rounded-2xl bg-[#FFD147] hover:bg-[#F5C531] text-[#1B2A4A] font-display font-bold text-xs sm:text-sm border-b-4 border-[#D9A300] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" /> Buka &amp; Cetak 7 Berkas
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPage(spj)}
                          className="p-2.5 rounded-2xl bg-[#EEF7FF] text-[#1E5AA8] hover:bg-[#DCEEFF] cursor-pointer"
                          title="Edit SPJ"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSpj(spj)}
                          className="p-2.5 rounded-2xl bg-[#FFE5DF] text-[#F26444] hover:bg-[#FFD2C7] cursor-pointer"
                          title="Hapus SPJ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
