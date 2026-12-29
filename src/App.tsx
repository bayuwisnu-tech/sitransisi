import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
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
  Home,
  Users,
  ShieldCheck,
  Calendar,
  SlidersHorizontal,
  Sparkles,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { BidangId, MasterData, SpjRecord, UserSession } from './types';
import { api } from './utils/api';
import { formatHariTanggalID, formatRupiah, hitungTotalBiaya } from './utils/format';
import { LoginScreen } from './components/LoginScreen';
import {
  CuteTotalSpjIcon,
  CuteVerifiedIcon,
  HeroBannerIllustration,
  UserAvatar,
} from './components/Mascot';
import { AnimatedLogo } from './components/AnimatedLogo';
import { DashboardCalendarClock } from './components/DashboardCalendarClock';
import { SpjFormModal } from './components/SpjFormModal';
import { SpjDocuments } from './components/SpjDocuments';
import { MasterDataView } from './components/MasterDataView';

const BULAN_NAMA_ID = [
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

function getMonthKey(dateStr?: string): string {
  const s = String(dateStr || '').slice(0, 7);
  return /^\d{4}-\d{2}$/.test(s) ? s : '0000-00';
}

function formatMonthLabel(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey) || monthKey === '0000-00') return 'Tanggal Belum Diatur';
  const [y, m] = monthKey.split('-').map(Number);
  return `${BULAN_NAMA_ID[m - 1] || 'Bulan'} ${y}`;
}

type MainView = 'beranda' | 'arsip' | 'master' | 'form' | 'dokumen';
type StatusFilter = 'all' | 'proses' | 'terverifikasi' | 'srikandi';

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [master, setMaster] = useState<MasterData | null>(null);
  const [spjList, setSpjList] = useState<SpjRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [view, setView] = useState<MainView>('beranda');
  const [selectedSpj, setSelectedSpj] = useState<SpjRecord | null>(null);
  const [editingSpj, setEditingSpj] = useState<SpjRecord | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);

  const [filterBidang, setFilterBidang] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  // Prioritas default: semua bulan HIDE, hanya SHOW ketika diklik
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadAppData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [mRes, sRes] = await Promise.all([api.getMaster(), api.getSpjList('all')]);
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
      loadAppData();
    }
  }, [user, loadAppData]);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setMaster(null);
    setSpjList([]);
    setSelectedSpj(null);
    setEditingSpj(null);
    setPrefillDate(undefined);
    setFilterBidang('all');
    setMonthFilter('all');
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

  const openCreatePage = (dateISO?: string) => {
    setEditingSpj(null);
    setPrefillDate(typeof dateISO === 'string' ? dateISO : undefined);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditPage = (spj: SpjRecord) => {
    setEditingSpj(spj);
    setPrefillDate(undefined);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocumentPage = (spj: SpjRecord) => {
    setSelectedSpj(spj);
    setView('dokumen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SPJs strictly scoped to the currently logged-in account (for Dashboard Calendar marking)
  const accountOwnSpjList = useMemo(() => {
    if (!user) return [];
    if (user.role === 'super_admin') {
      return spjList.filter((s) => s.createdBy === user.nama);
    }
    return spjList.filter((s) => s.bidangId === user.bidangId);
  }, [spjList, user]);

  // SPJs scoped by bidang filter (for Admin / Sekretariat switching bidang tabs)
  const bidangScopedSpj = useMemo(() => {
    if (!user) return [];
    const elevated = user.role === 'super_admin' || user.role === 'admin_sekretariat';
    if (!elevated || filterBidang === 'all') return spjList;
    return spjList.filter((s) => s.bidangId === filterBidang);
  }, [spjList, user, filterBidang]);

  // Available months from currently scoped SPJs (sorted newest month first)
  const availableMonths = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of bidangScopedSpj) {
      const mk = getMonthKey(s.tanggalBerangkat || s.tanggalSurat);
      counts.set(mk, (counts.get(mk) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, count]) => ({ key, label: formatMonthLabel(key), count }));
  }, [bidangScopedSpj]);

  const filteredSpj = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bidangScopedSpj.filter((s) => {
      if (monthFilter !== 'all') {
        const mk = getMonthKey(s.tanggalBerangkat || s.tanggalSurat);
        if (mk !== monthFilter) return false;
      }
      if (statusFilter === 'terverifikasi' && s.statusVerifikasi !== 'terverifikasi') return false;
      if (
        statusFilter === 'srikandi' &&
        !(s.penandatanganId === 'bupati' && s.srikandiStatus !== 'selesai_tte')
      ) {
        return false;
      }
      if (
        statusFilter === 'proses' &&
        (s.statusVerifikasi === 'terverifikasi' ||
          (s.penandatanganId === 'bupati' && s.srikandiStatus !== 'selesai_tte'))
      ) {
        return false;
      }
      if (!q) return true;
      const names = s.pegawai.map((p) => p.nama.toLowerCase()).join(' ');
      return (
        s.peruntukan.toLowerCase().includes(q) ||
        s.nomorST.toLowerCase().includes(q) ||
        s.nomorSPPD.toLowerCase().includes(q) ||
        s.tempatTujuan.toLowerCase().includes(q) ||
        names.includes(q)
      );
    });
  }, [bidangScopedSpj, monthFilter, searchQuery, statusFilter]);

  // Group filtered SPJs by month (newest month first, newest date first inside each month)
  const groupedSpjByMonth = useMemo(() => {
    const map = new Map<string, SpjRecord[]>();
    for (const spj of filteredSpj) {
      const mk = getMonthKey(spj.tanggalBerangkat || spj.tanggalSurat);
      const arr = map.get(mk) || [];
      arr.push(spj);
      map.set(mk, arr);
    }
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, items]) => {
        const sortedItems = [...items].sort((a, b) =>
          (b.tanggalBerangkat || b.createdAt).localeCompare(a.tanggalBerangkat || a.createdAt)
        );
        const totalBiayaBulan = sortedItems.reduce(
          (sum, item) => sum + hitungTotalBiaya(item).grandTotal,
          0
        );
        return {
          key,
          label: formatMonthLabel(key),
          items: sortedItems,
          totalBiayaBulan,
        };
      });
  }, [filteredSpj]);

  const stats = useMemo(() => {
    const total = bidangScopedSpj.length;
    const srikandiPending = bidangScopedSpj.filter(
      (s) => s.penandatanganId === 'bupati' && s.srikandiStatus !== 'selesai_tte'
    ).length;
    const verified = bidangScopedSpj.filter((s) => s.statusVerifikasi === 'terverifikasi').length;
    const totalDana = bidangScopedSpj.reduce((acc, s) => acc + hitungTotalBiaya(s).grandTotal, 0);
    return { total, srikandiPending, verified, totalDana };
  }, [bidangScopedSpj]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center p-6">
        <div className="text-center">
          <AnimatedLogo size="md" />
          <div className="font-bold text-sm text-slate-500 mt-4">Menyiapkan SITRANSISI...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onLoginSuccess={(u) => {
          setUser(u);
          setView(u.role === 'super_admin' ? 'master' : 'beranda');
        }}
      />
    );
  }

  const isSuperAdmin = user.role === 'super_admin';
  const isAdmin = isSuperAdmin || user.role === 'admin_sekretariat';

  const getBidangCardStyle = (bidangId: BidangId) => {
    const map: Record<
      BidangId,
      { bg: string; border: string; accentBar: string; footerBg: string }
    > = {
      lalulintas: {
        bg: 'linear-gradient(155deg, #FFFFFF 0%, #FFF8EA 100%)',
        border: '#F3D08A',
        accentBar: '#F6B744',
        footerBg: '#FFF4DC',
      },
      angkutan: {
        bg: 'linear-gradient(155deg, #FFFFFF 0%, #F1F3FE 100%)',
        border: '#C5CCF0',
        accentBar: '#7482D6',
        footerBg: '#EAEFFD',
      },
      tspk: {
        bg: 'linear-gradient(155deg, #FFFFFF 0%, #ECFCF9 100%)',
        border: '#A0E4E2',
        accentBar: '#53D3D1',
        footerBg: '#E1F8F6',
      },
      sekretariat: {
        bg: 'linear-gradient(155deg, #FFFFFF 0%, #ECF6FF 100%)',
        border: '#B4DAFA',
        accentBar: '#4FB6F8',
        footerBg: '#E3F2FF',
      },
    };
    return map[bidangId] || map.sekretariat;
  };

  const getBidangPill = (bidangId: BidangId) => {
    const styles: Record<BidangId, { bg: string; text: string; label: string }> = {
      lalulintas: { bg: '#FFF7E6', text: '#C27803', label: 'Bidang Lalu Lintas' },
      angkutan: { bg: '#F0F2FD', text: '#5562B8', label: 'Bidang Angkutan' },
      tspk: { bg: '#EBFBF9', text: '#0F8B8D', label: 'Bidang TSPK' },
      sekretariat: { bg: '#EAF6FF', text: '#1C7ED6', label: 'Sekretariat' },
    };
    const st = styles[bidangId] || styles.sekretariat;
    return (
      <span
        className="text-[11px] font-bold px-3 py-1 rounded-full"
        style={{ backgroundColor: st.bg, color: st.text }}
      >
        {st.label}
      </span>
    );
  };

  const getPenandatanganLabel = (id: string) => {
    return master?.pejabatPenandatangan.find((p) => p.id === id)?.jabatanLabel || id;
  };

  const getCompletionMeta = (spj: SpjRecord) => {
    const hasFoto = (spj.fotoKegiatan?.length || 0) > 0;
    const isSrikandiPending =
      spj.penandatanganId === 'bupati' && spj.srikandiStatus !== 'selesai_tte';
    if (isSrikandiPending) {
      return {
        pct: hasFoto ? 85 : 70,
        label: 'Menunggu SRIKANDI (TTD Bupati)',
        accent: '#F6B744',
        softBg: '#FFF8EB',
        textColor: '#B4690E',
        cardGradient: 'from-[#F6B744] to-[#F3A529]',
      };
    }
    if (spj.statusVerifikasi === 'terverifikasi') {
      return {
        pct: 100,
        label: 'Terverifikasi • 7/7 Berkas Lengkap',
        accent: '#53D3D1',
        softBg: '#EBFBF9',
        textColor: '#0F8B8D',
        cardGradient: 'from-[#53D3D1] to-[#36C2BF]',
      };
    }
    return {
      pct: hasFoto ? 100 : 86,
      label: hasFoto ? '7/7 Berkas Siap Cetak' : '6/7 Berkas (Foto Opsional)',
      accent: '#7482D6',
      softBg: '#F1F3FD',
      textColor: '#5260B8',
      cardGradient: 'from-[#7482D6] to-[#6170CB]',
    };
  };

  const avatarColor =
    user.bidangId === 'lalulintas'
      ? '#F6B744'
      : user.bidangId === 'angkutan'
        ? '#7482D6'
        : user.bidangId === 'tspk'
          ? '#53D3D1'
          : '#4FB6F8';

  return (
    <div className="min-h-screen w-full bg-[#F4F8FD] text-[#1E293B] flex flex-col pb-24 md:pb-10 print-reset-layout print:bg-white print:pb-0">
      {/* Clean Full-Width Sticky Header (No outer frame!) */}
      <header className="no-print sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-slate-100/90 px-4 sm:px-8 lg:px-10 py-3.5">
        <div className="flex items-center justify-between gap-4">
          {/* Left Greeting matching "Hello, Alonzo Lee 👋" */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              onClick={() => {
                setSelectedSpj(null);
                setView('beranda');
              }}
              className="w-11 h-11 rounded-2xl bg-white border border-slate-100 p-1 flex items-center justify-center shadow-[0_4px_14px_rgba(15,23,42,0.08)] hover:scale-105 transition cursor-pointer shrink-0"
              title="Beranda SITRANSISI"
            >
              <img
                src="/logo-sitransisi-mark.png"
                alt="Logo SITRANSISI"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 leading-none">
                SITRANSISI • Halo,
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <h1
                  onClick={() => {
                    setSelectedSpj(null);
                    setView('beranda');
                  }}
                  className="font-extrabold text-base sm:text-lg text-[#1E293B] truncate cursor-pointer"
                >
                  {user.bidangNama}
                </h1>
                <span aria-hidden="true">👋</span>
                {isAdmin && (
                  <span className="hidden sm:inline-flex items-center gap-1 bg-[#EAF6FF] text-[#1C7ED6] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> {isSuperAdmin ? 'Admin Utama' : 'Koordinator'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Desktop Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1.5 bg-[#F4F8FD] p-1.5 rounded-full">
            {[
              { id: 'beranda', label: 'Beranda', icon: Home },
              { id: 'arsip', label: `Arsip SPJ (${spjList.length})`, icon: FolderOpen },
              { id: 'master', label: 'Data Master', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSpj(null);
                    setView(item.id as MainView);
                  }}
                  className={`soft-pill px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#4FB6F8] text-white shadow-[0_6px_16px_rgba(79,182,248,0.35)]'
                      : 'text-slate-500 hover:text-[#1E293B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action + Avatar + Logout */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openCreatePage()}
              className="soft-pill hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_8px_20px_rgba(79,182,248,0.32)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Buat SPJ Baru
            </button>
            <UserAvatar kode={user.bidangKode} color={avatarColor} />
            <button
              type="button"
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-[#F4F8FD] hover:bg-rose-50 text-slate-500 hover:text-rose-500 flex items-center justify-center transition cursor-pointer"
              title="Keluar / Ganti Bidang"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (Full Width, Airy Spacing) */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-10 py-6 print-reset-layout print:p-0">
        {!master || loadingData ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-400">
            Memuat data administrasi SPJ...
          </div>
        ) : view === 'form' ? (
          <SpjFormModal
            user={user}
            master={master}
            initialSpj={editingSpj}
            initialDate={prefillDate}
            onClose={() => {
              setEditingSpj(null);
              setPrefillDate(undefined);
              setView(selectedSpj ? 'dokumen' : 'beranda');
            }}
            onMasterRefresh={() => loadAppData()}
            onSaved={(saved) => {
              setEditingSpj(null);
              setPrefillDate(undefined);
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
            onRefresh={() => loadAppData()}
          />
        ) : (
          <div className="space-y-6">
            {/* Hero Banner + Stat Cards (Beranda) */}
            {view === 'beranda' && (
              <div className="grid lg:grid-cols-12 gap-5">
                {/* Sky Blue Hero Banner matching "Find a course you want to learn! [Check Now]" */}
                <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#4FB6F8] to-[#349FE8] text-white p-6 sm:p-7 shadow-[0_14px_34px_rgba(79,182,248,0.28)] flex items-center justify-between gap-4 overflow-hidden relative">
                  <div className="space-y-3 z-10 max-w-sm">
                    <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1 rounded-full">
                      <Sparkles className="w-3.5 h-3.5" /> 1× Input → 7 Berkas Resmi A4
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                      Buat SPJ SPPD Lebih Cepat &amp; Rapi!
                    </h2>
                    <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                      Dasar surat otomatis tersimpan per bidang. Pilih penandatangan (termasuk alur
                      SRIKANDI Bupati) dan langsung cetak 7 berkas.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCreatePage()}
                      className="soft-pill inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#1E293B] font-bold text-xs sm:text-sm shadow-sm hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#4FB6F8]" />
                      Buat SPJ Sekarang
                    </button>
                  </div>
                  <HeroBannerIllustration className="hidden sm:block w-44 h-36 shrink-0" />
                </div>

                {/* 3 Colorful Pastel Stat Cards with Cute Icons & Official SRIKANDI Logo */}
                <div className="lg:col-span-6 grid sm:grid-cols-3 gap-4">
                  {/* Periwinkle Card — Total SPJ + Cute Folder Mascot */}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setView('arsip');
                    }}
                    className="soft-pill text-left rounded-3xl bg-gradient-to-br from-[#7482D6] to-[#6170CB] text-white p-5 shadow-[0_12px_28px_rgba(116,130,214,0.28)] flex flex-col justify-between min-h-[168px] cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <CuteTotalSpjIcon className="w-16 h-16 -ml-1 -mt-1 drop-shadow-sm shrink-0" />
                      <span className="text-4xl font-extrabold leading-none mt-1">
                        {stats.total}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-extrabold text-base">Total SPJ</div>
                      <div className="text-xs text-white/90 font-medium mt-0.5">
                        {formatRupiah(stats.totalDana)}
                      </div>
                    </div>
                  </button>

                  {/* Aqua / Mint Card — Terverifikasi + Cute Verified Medal Mascot */}
                  <button
                    type="button"
                    onClick={() => setStatusFilter('terverifikasi')}
                    className="soft-pill text-left rounded-3xl bg-gradient-to-br from-[#53D3D1] to-[#36C2BF] text-white p-5 shadow-[0_12px_28px_rgba(83,211,209,0.28)] flex flex-col justify-between min-h-[168px] cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <CuteVerifiedIcon className="w-16 h-16 -ml-1 -mt-1 drop-shadow-sm shrink-0" />
                      <span className="text-4xl font-extrabold leading-none mt-1">
                        {stats.verified}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-extrabold text-base">Terverifikasi</div>
                      <div className="text-xs text-white/90 font-medium mt-0.5">
                        7 berkas siap arsip
                      </div>
                    </div>
                  </button>

                  {/* Warm Amber Card — Antrean SRIKANDI + Official SRIKANDI Logo */}
                  <div className="rounded-3xl bg-gradient-to-br from-[#F6B744] to-[#F0A422] text-white p-5 shadow-[0_12px_28px_rgba(246,183,68,0.28)] flex flex-col justify-between min-h-[168px] relative overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-16 h-16 rounded-2xl bg-white/95 p-1.5 shadow-sm flex items-center justify-center shrink-0">
                        <img
                          src="/logo-srikandi.png"
                          alt="Logo Resmi SRIKANDI"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="text-4xl font-extrabold leading-none mt-1">
                        {stats.srikandiPending}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="font-extrabold text-base">Antrean SRIKANDI</div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-xs text-white/95 font-medium">TTD Bupati</span>
                        <a
                          href={master.instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#C27803] text-[10px] font-bold shadow-xs hover:bg-amber-50"
                        >
                          Buka <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Big Interactive Dashboard Calendar + Live Digital Clock (Account-Scoped) */}
            {view === 'beranda' && (
              <DashboardCalendarClock
                user={user}
                accountSpjList={accountOwnSpjList}
                onOpenSpj={openDocumentPage}
                onCreateOnDate={(dateISO) => openCreatePage(dateISO)}
              />
            )}

            {/* Search Pill Bar + Circular-Icon Category Pills (Signature look from reference!) */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama pegawai, peruntukan, lokasi tujuan, atau nomor SPPD..."
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white shadow-[0_6px_20px_rgba(30,64,115,0.05)] border border-slate-100 focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-medium text-[#1E293B]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openCreatePage()}
                  className="soft-pill h-[50px] px-5 rounded-2xl bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-sm shadow-[0_8px_20px_rgba(79,182,248,0.3)] flex items-center gap-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 sm:hidden" />
                  <Plus className="w-4 h-4 hidden sm:block" />
                  <span>Buat SPJ SPPD</span>
                </button>
              </div>

              {/* Category Filter Pills with Circular Colored Icons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {[
                    {
                      id: 'all',
                      label: 'Semua SPJ',
                      icon: FileText,
                      color: '#4FB6F8',
                    },
                    {
                      id: 'proses',
                      label: 'Sedang Proses',
                      icon: Clock,
                      color: '#F6B744',
                    },
                    {
                      id: 'terverifikasi',
                      label: 'Terverifikasi',
                      icon: CheckCircle2,
                      color: '#53D3D1',
                    },
                    {
                      id: 'srikandi',
                      label: 'SRIKANDI Bupati',
                      icon: AlertTriangle,
                      color: '#7482D6',
                    },
                  ].map((pill) => {
                    const Icon = pill.icon;
                    const active = statusFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setStatusFilter(pill.id as StatusFilter)}
                        className={`soft-pill pl-1.5 pr-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer ${
                          active
                            ? 'bg-[#4FB6F8] text-white shadow-[0_8px_20px_rgba(79,182,248,0.3)]'
                            : 'bg-white text-slate-600 shadow-[0_4px_14px_rgba(30,64,115,0.04)] hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: active ? '#FFFFFF' : pill.color,
                            color: active ? '#4FB6F8' : '#FFFFFF',
                          }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {/* Bidang filter for Sekretariat */}
                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFilterBidang('all')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                        filterBidang === 'all'
                          ? 'bg-[#1E293B] text-white'
                          : 'bg-white text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      Semua Bidang
                    </button>
                    {master.bidangList.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setFilterBidang(b.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                          filterBidang === b.id
                            ? 'bg-[#4FB6F8] text-white'
                            : 'bg-white text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {b.singkatan}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Month Filter Bar */}
            {availableMonths.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 mr-1 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#4FB6F8]" /> Filter Bulan:
                </span>
                <button
                  type="button"
                  onClick={() => setMonthFilter('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                    monthFilter === 'all'
                      ? 'bg-[#0B2A4A] text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-100'
                  }`}
                >
                  Semua Bulan ({bidangScopedSpj.length})
                </button>
                {availableMonths.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMonthFilter(m.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                      monthFilter === m.key
                        ? 'bg-[#4FB6F8] text-white shadow-[0_6px_14px_rgba(79,182,248,0.3)]'
                        : 'bg-white text-slate-600 hover:bg-[#EAF6FF] border border-slate-100'
                    }`}
                  >
                    {m.label} ({m.count})
                  </button>
                ))}
              </div>
            )}

            {/* Section Title + Global Show/Hide All Months */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#1E293B]">
                  {view === 'arsip'
                    ? 'Arsip SPJ SPPD per Bulan'
                    : 'Daftar SPJ SPPD Dikelompokkan per Bulan'}
                </h3>
                <span className="text-xs font-semibold text-slate-400">
                  Menampilkan {filteredSpj.length} berkas dalam {groupedSpjByMonth.length} bulan
                </span>
              </div>

              {groupedSpjByMonth.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      for (const g of groupedSpjByMonth) next[g.key] = true;
                      setExpandedMonths(next);
                    }}
                    className="soft-pill px-3.5 py-1.5 rounded-full bg-[#EAF6FF] hover:bg-[#4FB6F8] text-[#1C7ED6] hover:text-white border border-[#BFE0FA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Show Semua Bulan
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedMonths({})}
                    className="soft-pill px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Hide Semua Bulan
                  </button>
                </div>
              )}
            </div>

            {/* SPJ Cards Grouped by Month */}
            {filteredSpj.length === 0 ? (
              <div className="soft-card rounded-3xl p-10 text-center space-y-3 border border-[#D4E6F8]">
                <img
                  src="/logo-sitransisi.png"
                  alt="Logo SITRANSISI"
                  className="w-40 h-auto mx-auto object-contain"
                />
                <div className="font-extrabold text-lg text-[#1E293B]">
                  Belum ada data SPJ SPPD
                </div>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Klik tombol di bawah untuk membuat SPJ SPPD baru. Cukup 1× input untuk
                  menghasilkan 7 dokumen resmi siap cetak.
                </p>
                <button
                  type="button"
                  onClick={() => openCreatePage()}
                  className="soft-pill inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4FB6F8] text-white font-bold text-sm shadow-[0_10px_24px_rgba(79,182,248,0.35)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Buat SPJ SPPD Sekarang
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedSpjByMonth.map((group) => {
                  const isCollapsed = !expandedMonths[group.key];
                  return (
                    <section key={group.key} className="space-y-3.5">
                      {/* Month Group Header (Colored Pastel Bar with Explicit Show/Hide Button) */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMonths((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className="w-full rounded-2xl px-5 py-3.5 bg-gradient-to-r from-[#E6F3FF] via-[#F0F7FF] to-[#E9FBF8] border-[1.5px] border-[#BCDCF8] shadow-[0_6px_18px_rgba(30,64,115,0.06)] flex flex-wrap items-center justify-between gap-3 hover:border-[#4FB6F8] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-xl bg-[#4FB6F8] text-white shadow-xs flex items-center justify-center shrink-0">
                            <Calendar className="w-5 h-5" />
                          </span>
                          <div className="text-left">
                            <div className="font-extrabold text-sm sm:text-base text-[#0B2A4A]">
                              {group.label}
                            </div>
                            <div className="text-xs font-semibold text-slate-600">
                              {group.items.length} berkas SPPD • Total{' '}
                              <span className="text-[#1C7ED6] font-extrabold">
                                {formatRupiah(group.totalBiayaBulan)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-white border border-[#C6E1FA] text-xs font-extrabold text-[#0B2A4A]">
                            {group.items.length} SPPD
                          </span>
                          <span
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition ${
                              isCollapsed
                                ? 'bg-[#4FB6F8] text-white border-[#4FB6F8]'
                                : 'bg-white text-[#1E293B] border-[#C6E1FA]'
                            }`}
                          >
                            {isCollapsed ? (
                              <>
                                <Eye className="w-3.5 h-3.5" /> Show
                                <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" /> Hide
                                <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            )}
                          </span>
                        </div>
                      </button>

                      {!isCollapsed && (
                        <div className="grid md:grid-cols-2 gap-4">
                          {group.items.map((spj) => {
                            const totalBiaya = hitungTotalBiaya(spj).grandTotal;
                            const meta = getCompletionMeta(spj);
                            const cardStyle = getBidangCardStyle(spj.bidangId);
                            return (
                              <div
                                key={spj.id}
                                style={{
                                  background: cardStyle.bg,
                                  borderColor: cardStyle.border,
                                  borderTopColor: cardStyle.accentBar,
                                }}
                                className="soft-card-hover rounded-3xl p-5 flex flex-col justify-between gap-4 border-[1.5px] border-t-4 shadow-[0_8px_24px_rgba(30,64,115,0.07)]"
                              >
                                <div className="space-y-3">
                                  {/* Top row: Bidang pill + Status pill */}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {getBidangPill(spj.bidangId)}
                                      <span
                                        className="text-[11px] font-bold px-3 py-1 rounded-full border border-white/80"
                                        style={{ backgroundColor: meta.softBg, color: meta.textColor }}
                                      >
                                        {meta.label}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-500 bg-white/80 px-2.5 py-0.5 rounded-full border border-slate-200/70">
                                      {spj.nomorSPPD}
                                    </span>
                                  </div>

                                  {/* Title */}
                                  <h4
                                    onClick={() => openDocumentPage(spj)}
                                    className="font-extrabold text-base text-[#1E293B] leading-snug hover:text-[#1C7ED6] transition cursor-pointer line-clamp-2"
                                  >
                                    {spj.peruntukan}
                                  </h4>

                                  {/* Metadata rows */}
                                  <div className="space-y-1.5 text-xs text-slate-600">
                                    <div className="flex items-center gap-2">
                                      <Users className="w-3.5 h-3.5 text-[#7482D6] shrink-0" />
                                      <span className="truncate font-semibold text-slate-800">
                                        {spj.pegawai.map((p) => p.nama).join(', ')}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                      <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-[#0F8B8D]" />
                                        {formatHariTanggalID(spj.tanggalBerangkat)} • {spj.jamPelaksanaan}
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        <Camera className="w-3.5 h-3.5 text-[#C27803]" />
                                        {spj.fotoKegiatan?.length || 0} Foto
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                                      <span>
                                        TTD ST:{' '}
                                        <strong className="text-slate-700">
                                          {getPenandatanganLabel(spj.penandatanganId)}
                                        </strong>
                                      </span>
                                      <span>
                                        Tujuan: <strong className="text-slate-700">{spj.tempatTujuan}</strong>
                                      </span>
                                      <span>
                                        Biaya:{' '}
                                        <strong className="text-[#1C7ED6]">{formatRupiah(totalBiaya)}</strong>
                                      </span>
                                    </div>
                                  </div>

                                  {/* Progress Bar */}
                                  <div className="pt-1">
                                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                      <span className="text-slate-500">Kelengkapan Berkas</span>
                                      <span style={{ color: meta.textColor }}>{meta.pct}%</span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-white/90 border border-slate-200/70 overflow-hidden">
                                      <div
                                        className={`h-full rounded-full bg-gradient-to-r ${meta.cardGradient}`}
                                        style={{ width: `${meta.pct}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div
                                  className="pt-3 border-t flex items-center justify-between gap-2"
                                  style={{ borderColor: `${cardStyle.border}AA` }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openDocumentPage(spj)}
                                    className="soft-pill flex-1 py-2.5 px-4 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_6px_16px_rgba(79,182,248,0.28)] flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    Buka &amp; Cetak 7 Berkas
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditPage(spj)}
                                    className="w-9 h-9 rounded-full bg-white border border-slate-200/80 hover:bg-[#EAF6FF] text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center transition cursor-pointer"
                                    title="Edit SPJ"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSpj(spj)}
                                    className="w-9 h-9 rounded-full bg-white border border-slate-200/80 hover:bg-rose-50 text-slate-500 hover:text-rose-500 flex items-center justify-center transition cursor-pointer"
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
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Floating Bottom Navigation Bar (exact signature from uploaded mockup!) */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-100 px-3 py-2.5 flex items-center justify-around shadow-[0_-6px_24px_rgba(30,64,115,0.06)]">
        {[
          { id: 'beranda', label: 'Beranda', icon: Home, onClick: () => { setSelectedSpj(null); setView('beranda'); } },
          { id: 'arsip', label: 'Arsip', icon: FolderOpen, onClick: () => { setSelectedSpj(null); setView('arsip'); } },
          { id: 'form', label: 'Buat SPJ', icon: Plus, onClick: () => openCreatePage() },
          { id: 'master', label: 'Master', icon: Database, onClick: () => { setSelectedSpj(null); setView('master'); } },
        ].map((nav) => {
          const Icon = nav.icon;
          const active = view === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={nav.onClick}
              className={`soft-pill px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-[#4FB6F8] text-white shadow-[0_6px_16px_rgba(79,182,248,0.35)]'
                  : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              {active && <span>{nav.label}</span>}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
