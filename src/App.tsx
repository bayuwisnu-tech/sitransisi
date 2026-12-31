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
  FileSpreadsheet,
  Timer,
} from 'lucide-react';
import type {
  BidangId,
  LemburRecord,
  MasterData,
  NotaDinasRecord,
  SpjRecord,
  UserSession,
} from './types';
import {
  api,
  getCachedBootstrap,
  getCachedUserSession,
  getStoredToken,
} from './utils/api';
import {
  formatHariTanggalID,
  formatRupiah,
  formatTanggalID,
  hitungBiayaLembur,
  hitungTotalBiaya,
  hitungTotalNotaDinas,
} from './utils/format';
import {
  buildAutoYearList,
  KNOWN_YEARS_STORAGE_KEY,
  LoginScreen,
  SELECTED_YEAR_STORAGE_KEY,
} from './components/LoginScreen';
import {
  CuteNotaDinasIcon,
  CuteTotalSpjIcon,
  CuteVerifiedIcon,
  HeroBannerIllustration,
  UserAvatar,
} from './components/Mascot';
import { AnimatedLogo } from './components/AnimatedLogo';
import { OfficialLogoStrip } from './components/OfficialLogoStrip';
import { DashboardCalendarClock } from './components/DashboardCalendarClock';
import { SpjFormModal } from './components/SpjFormModal';
import { SpjDocuments } from './components/SpjDocuments';
import { LemburFormPage } from './components/LemburFormPage';
import { LemburDocuments } from './components/LemburDocuments';
import { NotaDinasFormPage } from './components/NotaDinasFormPage';
import { NotaDinasDocument } from './components/NotaDinasDocument';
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

type MainView =
  | 'beranda'
  | 'arsip'
  | 'lembur'
  | 'nota_dinas'
  | 'master'
  | 'form'
  | 'dokumen'
  | 'lembur_form'
  | 'lembur_dokumen'
  | 'nota_form'
  | 'nota_dokumen';
type StatusFilter = 'all' | 'proses' | 'terverifikasi' | 'srikandi';

export default function App() {
  const initialCachedUser = getCachedUserSession();
  const initialCachedData = initialCachedUser ? getCachedBootstrap() : null;

  const [user, setUser] = useState<UserSession | null>(initialCachedUser);
  const [checkingAuth, setCheckingAuth] = useState<boolean>(
    Boolean(getStoredToken() && !initialCachedUser)
  );
  const [master, setMaster] = useState<MasterData | null>(initialCachedData?.master || null);
  const [spjList, setSpjList] = useState<SpjRecord[]>(initialCachedData?.spjList || []);
  const [lemburList, setLemburList] = useState<LemburRecord[]>(initialCachedData?.lemburList || []);
  const [notaDinasList, setNotaDinasList] = useState<NotaDinasRecord[]>(
    initialCachedData?.notaDinasList || []
  );
  const [loadingData, setLoadingData] = useState(false);

  const [view, setView] = useState<MainView>(
    initialCachedUser?.role === 'super_admin' ? 'master' : 'beranda'
  );
  const [selectedSpj, setSelectedSpj] = useState<SpjRecord | null>(null);
  const [editingSpj, setEditingSpj] = useState<SpjRecord | null>(null);
  const [selectedLembur, setSelectedLembur] = useState<LemburRecord | null>(null);
  const [editingLembur, setEditingLembur] = useState<LemburRecord | null>(null);
  const [selectedNota, setSelectedNota] = useState<NotaDinasRecord | null>(null);
  const [editingNota, setEditingNota] = useState<NotaDinasRecord | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);

  const [filterBidang, setFilterBidang] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  // Prioritas default: semua bulan HIDE, hanya SHOW ketika diklik
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedLemburMonths, setExpandedLemburMonths] = useState<Record<string, boolean>>({});
  const [expandedNotaMonths, setExpandedNotaMonths] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [realtimeNow, setRealtimeNow] = useState<Date>(() => new Date());
  const [activeYear, setActiveYear] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SELECTED_YEAR_STORAGE_KEY));
      if (saved >= 2024 && saved <= 2050) return saved;
    } catch {
      // ignore
    }
    return new Date().getFullYear();
  });

  const handleChangeActiveYear = (yr: number) => {
    setActiveYear(yr);
    setMonthFilter('all');
    try {
      localStorage.setItem(SELECTED_YEAR_STORAGE_KEY, String(yr));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => setRealtimeNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadAppData = useCallback(async (silent = false) => {
    const cached = getCachedBootstrap();
    if (cached) {
      setMaster(cached.master);
      setSpjList(cached.spjList);
      setLemburList(cached.lemburList);
      setNotaDinasList(cached.notaDinasList);
    } else if (!silent) {
      setLoadingData(true);
    }
    try {
      const boot = await api.getBootstrap();
      setMaster(boot.master);
      setSpjList(boot.spjList);
      setLemburList(boot.lemburList);
      setNotaDinasList(boot.notaDinasList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!getStoredToken()) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (user) {
      // Jika data baru saja dikirim langsung dalam respons login, tampil instan lalu refresh senyap
      const cached = getCachedBootstrap();
      if (cached) {
        setMaster(cached.master);
        setSpjList(cached.spjList);
        setLemburList(cached.lemburList);
        setNotaDinasList(cached.notaDinasList);
        setLoadingData(false);
        // Tetap sinkronkan data terbaru di latar belakang tanpa memblokir layar
        api
          .getBootstrap()
          .then((boot) => {
            setMaster(boot.master);
            setSpjList(boot.spjList);
            setLemburList(boot.lemburList);
            setNotaDinasList(boot.notaDinasList);
          })
          .catch(() => {
            // keep cached data
          });
      } else {
        loadAppData();
      }
    }
  }, [user, loadAppData]);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setMaster(null);
    setSpjList([]);
    setLemburList([]);
    setNotaDinasList([]);
    setSelectedSpj(null);
    setEditingSpj(null);
    setSelectedLembur(null);
    setEditingLembur(null);
    setSelectedNota(null);
    setEditingNota(null);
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

  const handleDeleteLembur = async (l: LemburRecord) => {
    if (!confirm(`Hapus Laporan Lembur "${l.peruntukan}"?`)) return;
    await api.deleteLembur(l.id);
    setLemburList((prev) => prev.filter((x) => x.id !== l.id));
    if (selectedLembur?.id === l.id) {
      setSelectedLembur(null);
      setView('lembur');
    }
  };

  const handleDeleteNota = async (n: NotaDinasRecord) => {
    if (!confirm(`Hapus Nota Dinas "${n.hal}"?`)) return;
    await api.deleteNotaDinas(n.id);
    setNotaDinasList((prev) => prev.filter((x) => x.id !== n.id));
    if (selectedNota?.id === n.id) {
      setSelectedNota(null);
      setView('nota_dinas');
    }
  };

  const openCreateLembur = () => {
    setEditingLembur(null);
    setView('lembur_form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditLembur = (l: LemburRecord) => {
    setEditingLembur(l);
    setView('lembur_form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocLembur = (l: LemburRecord) => {
    setSelectedLembur(l);
    setView('lembur_dokumen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreateNota = () => {
    setEditingNota(null);
    setView('nota_form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditNota = (n: NotaDinasRecord) => {
    setEditingNota(n);
    setView('nota_form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocNota = (n: NotaDinasRecord) => {
    setSelectedNota(n);
    setView('nota_dokumen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const getRecordYear = (dateStr?: string): number => {
    const y = Number(String(dateStr || '').slice(0, 4));
    return y >= 2024 && y <= 2050 ? y : new Date().getFullYear();
  };

  // Daftar Tahun Anggaran otomatis bertambah saat pergantian tahun & selalu menyertakan tahun yang memiliki arsip data
  const availableYears = useMemo(() => {
    const dataYears: number[] = [];
    for (const s of spjList) dataYears.push(getRecordYear(s.tanggalBerangkat || s.tanggalSurat));
    for (const l of lemburList) dataYears.push(getRecordYear(l.tanggalMulai || l.tanggalSurat));
    for (const n of notaDinasList) {
      dataYears.push(Number(n.tahunAnggaran) || getRecordYear(n.tanggalNota));
    }
    return buildAutoYearList(dataYears);
  }, [spjList, lemburList, notaDinasList, realtimeNow]);

  useEffect(() => {
    try {
      localStorage.setItem(KNOWN_YEARS_STORAGE_KEY, JSON.stringify(availableYears));
    } catch {
      // ignore
    }
  }, [availableYears]);

  // Filter data sesuai Tahun Anggaran aktif (data tahun sebelumnya tetap aman & bisa dilihat kapan saja!)
  const yearScopedSpj = useMemo(
    () => spjList.filter((s) => getRecordYear(s.tanggalBerangkat || s.tanggalSurat) === activeYear),
    [spjList, activeYear]
  );

  const yearScopedLembur = useMemo(
    () => lemburList.filter((l) => getRecordYear(l.tanggalMulai || l.tanggalSurat) === activeYear),
    [lemburList, activeYear]
  );

  const yearScopedNota = useMemo(
    () =>
      notaDinasList.filter(
        (n) => (Number(n.tahunAnggaran) || getRecordYear(n.tanggalNota)) === activeYear
      ),
    [notaDinasList, activeYear]
  );

  // SPJs strictly scoped to the currently logged-in account & activeYear (for Dashboard Calendar marking)
  const accountOwnSpjList = useMemo(() => {
    if (!user) return [];
    if (user.role === 'super_admin') {
      return yearScopedSpj.filter((s) => s.createdBy === user.nama);
    }
    return yearScopedSpj.filter((s) => s.bidangId === user.bidangId);
  }, [yearScopedSpj, user]);

  // SPJs scoped by bidang filter + activeYear (for Admin / Sekretariat switching bidang tabs)
  const bidangScopedSpj = useMemo(() => {
    if (!user) return [];
    const elevated = user.role === 'super_admin' || user.role === 'admin_sekretariat';
    if (!elevated || filterBidang === 'all') return yearScopedSpj;
    return yearScopedSpj.filter((s) => s.bidangId === filterBidang);
  }, [yearScopedSpj, user, filterBidang]);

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

  const groupedLemburByMonth = useMemo(() => {
    const elevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';
    const q = searchQuery.trim().toLowerCase();
    const scoped = yearScopedLembur.filter((l) => {
      if (elevated && filterBidang !== 'all' && l.bidangId !== filterBidang) return false;
      if (!q) return true;
      const names = l.pegawai.map((p) => p.nama.toLowerCase()).join(' ');
      return (
        l.peruntukan.toLowerCase().includes(q) ||
        l.lokasi.toLowerCase().includes(q) ||
        names.includes(q)
      );
    });
    const map = new Map<string, LemburRecord[]>();
    for (const item of scoped) {
      const mk = getMonthKey(item.tanggalMulai || item.tanggalSurat);
      const arr = map.get(mk) || [];
      arr.push(item);
      map.set(mk, arr);
    }
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, items]) => ({
        key,
        label: formatMonthLabel(key),
        items,
        totalBiaya: items.reduce((s, x) => s + hitungBiayaLembur(x).totalBersih, 0),
      }));
  }, [yearScopedLembur, user, filterBidang, searchQuery]);

  const groupedNotaByMonth = useMemo(() => {
    const elevated = user?.role === 'super_admin' || user?.role === 'admin_sekretariat';
    const q = searchQuery.trim().toLowerCase();
    const scoped = yearScopedNota.filter((n) => {
      if (elevated && filterBidang !== 'all' && n.bidangId !== filterBidang) return false;
      if (!q) return true;
      return (
        n.hal.toLowerCase().includes(q) ||
        n.namaSubKegiatan.toLowerCase().includes(q) ||
        n.nomorNota.toLowerCase().includes(q)
      );
    });
    const map = new Map<string, NotaDinasRecord[]>();
    for (const item of scoped) {
      const mk = `${item.tahunAnggaran}-${String(item.bulanPencairan || 1).padStart(2, '0')}`;
      const arr = map.get(mk) || [];
      arr.push(item);
      map.set(mk, arr);
    }
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, items]) => ({
        key,
        label: formatMonthLabel(key),
        items,
        totalUsulan: items.reduce((s, x) => s + hitungTotalNotaDinas(x), 0),
      }));
  }, [yearScopedNota, user, filterBidang, searchQuery]);

  // Lembur scoped by bidang filter + activeYear (matches bidangScopedSpj)
  const bidangScopedLembur = useMemo(() => {
    if (!user) return [];
    const elevated = user.role === 'super_admin' || user.role === 'admin_sekretariat';
    if (!elevated || filterBidang === 'all') return yearScopedLembur;
    return yearScopedLembur.filter((l) => l.bidangId === filterBidang);
  }, [yearScopedLembur, user, filterBidang]);

  const stats = useMemo(() => {
    const BULAN_SHORT = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    const nowYear = realtimeNow.getFullYear();
    const m = realtimeNow.getMonth() + 1;
    const d = realtimeNow.getDate();
    const isCurrentYear = activeYear === nowYear;
    const yearStart = `${activeYear}-01-01`;
    const cutoffStr = isCurrentYear
      ? `${nowYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      : `${activeYear}-12-31`;
    const bulanLabel = isCurrentYear ? `${BULAN_SHORT[m - 1]} ${activeYear}` : `Des ${activeYear}`;
    const todayLabel = isCurrentYear
      ? `${d} ${BULAN_SHORT[m - 1]} ${nowYear}`
      : `Arsip Penuh TA ${activeYear}`;

    const sppdYtd = bidangScopedSpj.filter((s) => {
      const tgl = String(s.tanggalBerangkat || s.tanggalSurat || '').slice(0, 10);
      return tgl >= yearStart && tgl <= cutoffStr;
    });

    const lemburYtd = bidangScopedLembur.filter((l) => {
      const tgl = String(l.tanggalMulai || l.tanggalSurat || '').slice(0, 10);
      return tgl >= yearStart && tgl <= cutoffStr;
    });

    const sppdYtdCount = sppdYtd.length;
    const sppdYtdDana = sppdYtd.reduce((acc, s) => acc + hitungTotalBiaya(s).grandTotal, 0);

    const lemburYtdCount = lemburYtd.length;
    const lemburYtdDana = lemburYtd.reduce((acc, l) => acc + hitungBiayaLembur(l).totalBersih, 0);

    const totalGabunganYtd = sppdYtdDana + lemburYtdDana;

    const total = bidangScopedSpj.length;
    const srikandiPending = bidangScopedSpj.filter(
      (s) => s.penandatanganId === 'bupati' && s.srikandiStatus !== 'selesai_tte'
    ).length;
    const verified = bidangScopedSpj.filter((s) => s.statusVerifikasi === 'terverifikasi').length;
    const totalDana = bidangScopedSpj.reduce((acc, s) => acc + hitungTotalBiaya(s).grandTotal, 0);

    return {
      total,
      srikandiPending,
      verified,
      totalDana,
      sppdYtdCount,
      sppdYtdDana,
      lemburYtdCount,
      lemburYtdDana,
      totalGabunganYtd,
      bulanLabel,
      todayLabel,
      isCurrentYear,
    };
  }, [bidangScopedSpj, bidangScopedLembur, realtimeNow, activeYear]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#DCE7F4] flex items-center justify-center p-6">
        <div className="text-center">
          <AnimatedLogo size="md" />
          <div className="font-bold text-sm text-slate-500 mt-4">Menyiapkan SI-JALAN...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onLoginSuccess={(u, selectedYr) => {
          handleChangeActiveYear(selectedYr);
          const freshBoot = getCachedBootstrap();
          if (freshBoot) {
            setMaster(freshBoot.master);
            setSpjList(freshBoot.spjList);
            setLemburList(freshBoot.lemburList);
            setNotaDinasList(freshBoot.notaDinasList);
          }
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
    const styles: Record<BidangId, { bg: string; text: string; label: string; kode: string }> = {
      lalulintas: { bg: '#FFF7E6', text: '#C27803', label: 'Bidang Lalu Lintas', kode: 'LL' },
      angkutan: { bg: '#F0F2FD', text: '#5562B8', label: 'Bidang Angkutan', kode: 'ANG' },
      tspk: { bg: '#EBFBF9', text: '#0F8B8D', label: 'Bidang TSPK', kode: 'TSPK' },
      sekretariat: { bg: '#EAF6FF', text: '#1C7ED6', label: 'Sekretariat', kode: 'SEK' },
    };
    const st = styles[bidangId] || styles.sekretariat;
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-bold pl-1.5 pr-3 py-1 rounded-full"
        style={{ backgroundColor: st.bg, color: st.text }}
      >
        <UserAvatar kode={st.kode} size="xs" />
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
    <div className="min-h-screen w-full bg-[#DCE7F4] text-[#1E293B] flex flex-col pb-24 md:pb-10 print-reset-layout print:bg-white print:pb-0">
      {/* Clean Full-Width Sticky Header */}
      <header className="no-print sticky top-0 z-30 w-full bg-white/98 backdrop-blur-md border-b-2 border-[#BED4EC] px-4 sm:px-8 lg:px-10 py-3.5 shadow-[0_4px_16px_rgba(15,39,71,0.08)]">
        <div className="flex items-center justify-between gap-4">
          {/* Left Greeting matching "Hello, Alonzo Lee 👋" */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              onClick={() => {
                setSelectedSpj(null);
                setView('beranda');
              }}
              className="w-11 h-11 rounded-2xl bg-white border border-slate-100 p-1 flex items-center justify-center shadow-[0_4px_14px_rgba(15,23,42,0.08)] hover:scale-105 transition cursor-pointer shrink-0"
              title="Beranda SI-JALAN"
            >
              <img
                src="/logo-sitransisi-mark.png"
                alt="Logo SI-JALAN"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 leading-none">
                SI-JALAN • Halo,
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
          <nav className="hidden md:flex items-center gap-1 bg-[#F4F8FD] p-1.5 rounded-full">
            {[
              { id: 'beranda', label: 'Beranda', icon: Home },
              { id: 'arsip', label: `SPPD (${yearScopedSpj.length})`, icon: FolderOpen },
              { id: 'lembur', label: `Lembur (${yearScopedLembur.length})`, icon: Timer },
              { id: 'nota_dinas', label: `Nota Dinas (${yearScopedNota.length})`, icon: FileSpreadsheet },
              { id: 'master', label: 'Data Master', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              const active =
                view === item.id ||
                (item.id === 'lembur' && (view === 'lembur_form' || view === 'lembur_dokumen')) ||
                (item.id === 'nota_dinas' && (view === 'nota_form' || view === 'nota_dokumen'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSpj(null);
                    setSelectedLembur(null);
                    setSelectedNota(null);
                    setView(item.id as MainView);
                  }}
                  className={`soft-pill px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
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

          {/* Right Tahun Anggaran Switcher (ganti tahun tanpa logout) + Avatar + Logout */}
          <div className="flex items-center gap-2.5">
            <div
              title="Ganti Tahun Anggaran tanpa logout"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EBFBF9] border-[1.5px] border-[#8EE6E4] text-[#0F8B8D] shadow-xs"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <select
                aria-label="Pilih Tahun Anggaran"
                value={activeYear}
                onChange={(e) => handleChangeActiveYear(Number(e.target.value))}
                className="bg-transparent text-xs font-extrabold text-[#0F8B8D] focus:outline-none cursor-pointer pr-1"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="text-[#0F172A] font-bold">
                    Tahun Anggaran {yr}
                  </option>
                ))}
              </select>
            </div>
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
        {activeYear !== realtimeNow.getFullYear() && (
          <div className="no-print mb-5 p-3.5 rounded-2xl bg-[#FFF7E6] border-[1.5px] border-[#F3D08A] text-[#9A5804] text-xs font-bold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>
                Anda sedang melihat <strong>Arsip Tahun Anggaran {activeYear}</strong>. Data tahun sebelumnya tetap aman dan dapat dicek kapan saja.
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleChangeActiveYear(realtimeNow.getFullYear())}
              className="px-3.5 py-1.5 rounded-full bg-[#F6B744] text-white font-extrabold text-[11px] hover:bg-[#E89B1C] cursor-pointer"
            >
              Kembali ke TA {realtimeNow.getFullYear()} (Sekarang)
            </button>
          </div>
        )}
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
            onMasterRefresh={() => loadAppData(true)}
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
        ) : view === 'lembur_form' ? (
          <LemburFormPage
            user={user}
            master={master}
            initialLembur={editingLembur}
            onClose={() => {
              setEditingLembur(null);
              setView(selectedLembur ? 'lembur_dokumen' : 'lembur');
            }}
            onSaved={(saved) => {
              setEditingLembur(null);
              setLemburList((prev) => {
                const exists = prev.some((x) => x.id === saved.id);
                return exists
                  ? prev.map((x) => (x.id === saved.id ? saved : x))
                  : [saved, ...prev];
              });
              setSelectedLembur(saved);
              setView('lembur_dokumen');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : view === 'lembur_dokumen' && selectedLembur ? (
          <LemburDocuments
            lembur={selectedLembur}
            master={master}
            onBack={() => {
              setSelectedLembur(null);
              setView('lembur');
            }}
            onEdit={(l) => openEditLembur(l)}
            onUpdated={(updated) => {
              setSelectedLembur(updated);
              setLemburList((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
            }}
          />
        ) : view === 'nota_form' ? (
          <NotaDinasFormPage
            user={user}
            master={master}
            spjList={spjList}
            lemburList={lemburList}
            initialNota={editingNota}
            onClose={() => {
              setEditingNota(null);
              setView(selectedNota ? 'nota_dokumen' : 'nota_dinas');
            }}
            onSaved={(saved) => {
              setEditingNota(null);
              setNotaDinasList((prev) => {
                const exists = prev.some((x) => x.id === saved.id);
                return exists
                  ? prev.map((x) => (x.id === saved.id ? saved : x))
                  : [saved, ...prev];
              });
              setSelectedNota(saved);
              setView('nota_dokumen');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : view === 'nota_dokumen' && selectedNota ? (
          <NotaDinasDocument
            nota={selectedNota}
            master={master}
            onBack={() => {
              setSelectedNota(null);
              setView('nota_dinas');
            }}
            onEdit={(n) => openEditNota(n)}
          />
        ) : view === 'lembur' ? (
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-br from-[#7482D6] to-[#5B6AC4] text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-2">
                  4 Berkas Resmi: SPT • Absen Lembur • Tanda Terima • Foto Lembur
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold">Laporan Kerja Lembur</h2>
                <p className="text-xs sm:text-sm text-white/90 mt-1">
                  Dikelompokkan berdasarkan bulan (klik bulan untuk Show/Hide).
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateLembur}
                className="soft-pill px-5 py-3 rounded-full bg-white text-[#1E293B] font-extrabold text-xs sm:text-sm shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#7482D6]" /> Buat Laporan Lembur
              </button>
            </div>

            {groupedLemburByMonth.length === 0 ? (
              <div className="soft-card rounded-3xl p-10 text-center space-y-3 border border-[#D4E6F8]">
                <div className="font-extrabold text-lg text-[#1E293B]">
                  Belum ada Laporan Lembur
                </div>
                <button
                  type="button"
                  onClick={openCreateLembur}
                  className="soft-pill inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7482D6] text-white font-bold text-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Buat Laporan Lembur Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {groupedLemburByMonth.map((group) => {
                  const isCollapsed = !expandedLemburMonths[group.key];
                  return (
                    <section key={group.key} className="space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLemburMonths((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className="w-full rounded-2xl px-5 py-3.5 bg-gradient-to-r from-[#EFF1FE] via-[#F5F7FF] to-[#EAF6FF] border-[1.5px] border-[#C5CCF0] flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-xl bg-[#7482D6] text-white flex items-center justify-center">
                            <Timer className="w-5 h-5" />
                          </span>
                          <div className="text-left">
                            <div className="font-extrabold text-sm sm:text-base text-[#0B2A4A]">
                              {group.label}
                            </div>
                            <div className="text-xs font-semibold text-slate-600">
                              {group.items.length} Laporan Lembur • Total{' '}
                              <span className="text-[#5260B8] font-extrabold">
                                {formatRupiah(group.totalBiaya)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
                            isCollapsed
                              ? 'bg-[#7482D6] text-white border-[#7482D6]'
                              : 'bg-white text-[#1E293B] border-[#C5CCF0]'
                          }`}
                        >
                          {isCollapsed ? (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Show <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Hide <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          )}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <div className="grid md:grid-cols-2 gap-4">
                          {group.items.map((l) => {
                            const total = hitungBiayaLembur(l).totalBersih;
                            const cardStyle = getBidangCardStyle(l.bidangId);
                            return (
                              <div
                                key={l.id}
                                style={{
                                  background: cardStyle.bg,
                                  borderColor: cardStyle.border,
                                  borderTopColor: '#7482D6',
                                }}
                                className="rounded-3xl p-5 border-[1.5px] border-t-4 shadow-sm flex flex-col justify-between gap-4"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    {getBidangPill(l.bidangId)}
                                    <span className="text-[11px] font-bold text-slate-500">
                                      {l.jamMulai} – {l.jamSelesai} WIB
                                    </span>
                                  </div>
                                  <h4
                                    onClick={() => openDocLembur(l)}
                                    className="font-extrabold text-base text-[#1E293B] hover:text-[#5260B8] cursor-pointer line-clamp-2"
                                  >
                                    {l.peruntukan}
                                  </h4>
                                  <div className="text-xs text-slate-600 space-y-1">
                                    <div className="truncate font-semibold">
                                      {l.pegawai.map((p) => p.nama).join(', ')}
                                    </div>
                                    <div>
                                      {formatHariTanggalID(l.tanggalMulai)} • Total:{' '}
                                      <strong className="text-[#5260B8]">{formatRupiah(total)}</strong>
                                    </div>
                                  </div>
                                </div>
                                <div className="pt-3 border-t border-slate-200/70 flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => openDocLembur(l)}
                                    className="soft-pill flex-1 py-3.5 px-5 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-4 h-4" /> Buka &amp; Cetak 4 Berkas
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditLembur(l)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLembur(l)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-rose-500 flex items-center justify-center cursor-pointer"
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
        ) : view === 'nota_dinas' ? (
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-br from-[#53D3D1] to-[#2BB8B5] text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-2">
                  Usulan Pencairan Anggaran • Mekanisme UP / GU / TU / LS
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold">
                  Nota Dinas Pengajuan Pencairan Anggaran
                </h2>
                <p className="text-xs sm:text-sm text-white/95 mt-1">
                  Dari Bidang ke Pengguna Anggaran / Kuasa Pengguna Anggaran (PA/KPA) Dinas Perhubungan Kab. Lampung Selatan.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateNota}
                className="soft-pill px-5 py-3 rounded-full bg-white text-[#1E293B] font-extrabold text-xs sm:text-sm shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#0F8B8D]" /> Buat Nota Dinas Pencairan
              </button>
            </div>

            {groupedNotaByMonth.length === 0 ? (
              <div className="soft-card rounded-3xl p-10 text-center space-y-3 border border-[#D4E6F8]">
                <div className="font-extrabold text-lg text-[#1E293B]">
                  Belum ada Nota Dinas Pencairan
                </div>
                <button
                  type="button"
                  onClick={openCreateNota}
                  className="soft-pill inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#53D3D1] text-white font-bold text-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Buat Nota Dinas Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {groupedNotaByMonth.map((group) => {
                  const isCollapsed = !expandedNotaMonths[group.key];
                  return (
                    <section key={group.key} className="space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedNotaMonths((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className="w-full rounded-2xl px-5 py-3.5 bg-gradient-to-r from-[#E8FBF9] via-[#F2FDFB] to-[#EAF6FF] border-[1.5px] border-[#9FE4E2] flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-xl bg-[#53D3D1] text-white flex items-center justify-center">
                            <FileSpreadsheet className="w-5 h-5" />
                          </span>
                          <div className="text-left">
                            <div className="font-extrabold text-sm sm:text-base text-[#0B2A4A]">
                              {group.label}
                            </div>
                            <div className="text-xs font-semibold text-slate-600">
                              {group.items.length} Nota Dinas • Total Usulan{' '}
                              <span className="text-[#0F8B8D] font-extrabold">
                                {formatRupiah(group.totalUsulan)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
                            isCollapsed
                              ? 'bg-[#53D3D1] text-white border-[#53D3D1]'
                              : 'bg-white text-[#1E293B] border-[#9FE4E2]'
                          }`}
                        >
                          {isCollapsed ? (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Show <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Hide <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          )}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <div className="grid md:grid-cols-2 gap-4">
                          {group.items.map((n) => {
                            const total = hitungTotalNotaDinas(n);
                            const cardStyle = getBidangCardStyle(n.bidangId);
                            return (
                              <div
                                key={n.id}
                                style={{
                                  background: cardStyle.bg,
                                  borderColor: cardStyle.border,
                                  borderTopColor: '#53D3D1',
                                }}
                                className="rounded-3xl p-5 border-[1.5px] border-t-4 shadow-sm flex flex-col justify-between gap-4"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      {getBidangPill(n.bidangId)}
                                      <span className="px-2.5 py-0.5 rounded-full bg-[#0B2A4A] text-white text-[10px] font-extrabold">
                                        {n.mekanismeDefault}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-semibold text-slate-500">
                                      {formatTanggalID(n.tanggalNota)}
                                    </span>
                                  </div>
                                  <h4
                                    onClick={() => openDocNota(n)}
                                    className="font-extrabold text-base text-[#1E293B] hover:text-[#0F8B8D] cursor-pointer line-clamp-2"
                                  >
                                    {n.hal}
                                  </h4>
                                  <div className="text-xs text-slate-600 space-y-1">
                                    <div className="truncate">Sub Kegiatan: {n.namaSubKegiatan}</div>
                                    <div>
                                      {n.rincianBelanja.length} jenis belanja • Total:{' '}
                                      <strong className="text-[#0F8B8D]">{formatRupiah(total)}</strong>
                                    </div>
                                  </div>
                                </div>
                                <div className="pt-3 border-t border-slate-200/70 flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => openDocNota(n)}
                                    className="soft-pill flex-1 py-3.5 px-5 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-4 h-4" /> Buka &amp; Cetak Nota Dinas
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditNota(n)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteNota(n)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-rose-500 flex items-center justify-center cursor-pointer"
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
        ) : view === 'master' ? (
          <MasterDataView
            user={user}
            master={master}
            onRefresh={() => loadAppData(true)}
          />
        ) : (
          <div className="space-y-6">
            {/* Hero Banner Card khusus tab SPPD (seragam dengan tab Lembur & Nota Dinas) */}
            {view === 'arsip' && (
              <div className="rounded-3xl bg-gradient-to-br from-[#4FB6F8] to-[#2B9BE8] text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-2">
                    7 Berkas Resmi: ST • SPD • Tanda Terima • Rincian • Lampiran • Laporan • Foto
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold">
                    SPJ Perjalanan Dinas (SPPD)
                  </h2>
                  <p className="text-xs sm:text-sm text-white/95 mt-1">
                    Dikelompokkan berdasarkan bulan (klik bulan untuk Show/Hide).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreatePage()}
                  className="soft-pill px-5 py-3 rounded-full bg-white text-[#1E293B] font-extrabold text-xs sm:text-sm shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#2B9BE8]" /> Buat SPJ SPPD
                </button>
              </div>
            )}

            {/* Swapped Layout: 3 Colorful Feature Action Cards (Left) + Big Rekap/Laporan Card (Right) */}
            {view === 'beranda' && (
              <div className="grid lg:grid-cols-12 gap-5">
                {/* LEFT: 3 Colorful Action Cards (Buat SPPD, Laporan Lembur, Nota Dinas) */}
                <div className="lg:col-span-6 grid sm:grid-cols-3 gap-4">
                  {/* Card 1: Buat SPPD */}
                  <button
                    type="button"
                    onClick={() => openCreatePage()}
                    className="soft-pill text-left rounded-3xl bg-gradient-to-br from-[#7482D6] to-[#5B6AC4] text-white p-5 border-2 border-[#9CA7E8]/75 shadow-[0_12px_28px_rgba(116,130,214,0.3)] flex flex-col justify-between min-h-[214px] cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20">
                        7 BERKAS A4
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="my-1 flex justify-center">
                      <CuteTotalSpjIcon className="w-36 h-36 sm:w-40 sm:h-40 drop-shadow-lg" />
                    </div>
                    <div>
                      <div className="font-extrabold text-base leading-tight">Buat SPPD</div>
                      <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#5260B8] text-[11px] font-extrabold shadow-xs">
                        <Plus className="w-3 h-3" /> Buat Sekarang
                      </div>
                    </div>
                  </button>

                  {/* Card 2: Laporan Lembur */}
                  <button
                    type="button"
                    onClick={openCreateLembur}
                    className="soft-pill text-left rounded-3xl bg-gradient-to-br from-[#53D3D1] to-[#2BB8B5] text-white p-5 border-2 border-[#8EE6E4]/75 shadow-[0_12px_28px_rgba(83,211,209,0.3)] flex flex-col justify-between min-h-[214px] cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20">
                        4 BERKAS
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                        <Timer className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="my-1 flex justify-center">
                      <CuteVerifiedIcon className="w-36 h-36 sm:w-40 sm:h-40 drop-shadow-lg" />
                    </div>
                    <div>
                      <div className="font-extrabold text-base leading-tight">Laporan Lembur</div>
                      <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#0F8B8D] text-[11px] font-extrabold shadow-xs">
                        <Plus className="w-3 h-3" /> Buat Lembur
                      </div>
                    </div>
                  </button>

                  {/* Card 3: Nota Dinas */}
                  <button
                    type="button"
                    onClick={openCreateNota}
                    className="soft-pill text-left rounded-3xl bg-gradient-to-br from-[#F6B744] to-[#E89B1C] text-white p-5 border-2 border-[#FAD37F]/80 shadow-[0_12px_28px_rgba(246,183,68,0.3)] flex flex-col justify-between min-h-[214px] cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20">
                        UP/GU/TU/LS
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                        <FileSpreadsheet className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="my-1 flex justify-center">
                      <CuteNotaDinasIcon className="w-36 h-36 sm:w-40 sm:h-40 drop-shadow-lg" />
                    </div>
                    <div>
                      <div className="font-extrabold text-base leading-tight">Nota Dinas</div>
                      <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#B4690E] text-[11px] font-extrabold shadow-xs">
                        <Plus className="w-3 h-3" /> Ajukan Dana
                      </div>
                    </div>
                  </button>
                </div>

                {/* RIGHT: Big Sky-Blue Card — Rekap & Laporan Ringkas (Real-Time Akumulasi s.d. Hari Ini) */}
                <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#4FB6F8] to-[#2F98E6] text-white p-5 sm:p-6 border-2 border-[#7CC8FA]/75 shadow-[0_14px_34px_rgba(79,182,248,0.3)] flex flex-col justify-between gap-3.5 overflow-hidden relative">
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1 rounded-full">
                          <Sparkles className="w-3.5 h-3.5" /> Rekap {user.bidangNama}
                        </span>
                        <span className="inline-flex items-center gap-1.5 bg-[#0B2A4A]/30 border border-white/25 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                          Real-Time s.d. {stats.todayLabel}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                        Akumulasi SPPD &amp; Lembur
                      </h2>
                    </div>
                    <HeroBannerIllustration className="hidden sm:block w-24 h-20 shrink-0" />
                  </div>

                  {/* 3 Clean Recap Boxes inside the Big Card */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setView('arsip');
                      }}
                      className="text-left rounded-2xl bg-white/18 hover:bg-white/26 border border-white/30 p-3 transition cursor-pointer"
                    >
                      <div className="text-[10px] font-bold uppercase text-white/85">
                        Total SPPD
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold leading-tight mt-0.5">
                        {stats.sppdYtdCount}
                      </div>
                      <div className="text-[11px] font-extrabold text-white truncate mt-0.5">
                        {formatRupiah(stats.sppdYtdDana)}
                      </div>
                      <div className="text-[9px] font-semibold text-white/80 truncate mt-0.5">
                        Jan – {stats.bulanLabel}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('lembur')}
                      className="text-left rounded-2xl bg-white/18 hover:bg-white/26 border border-white/30 p-3 transition cursor-pointer"
                    >
                      <div className="text-[10px] font-bold uppercase text-white/85">
                        Total Lembur
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold leading-tight mt-0.5">
                        {stats.lemburYtdCount}
                      </div>
                      <div className="text-[11px] font-extrabold text-white truncate mt-0.5">
                        {formatRupiah(stats.lemburYtdDana)}
                      </div>
                      <div className="text-[9px] font-semibold text-white/80 truncate mt-0.5">
                        Jan – {stats.bulanLabel}
                      </div>
                    </button>

                    <div className="rounded-2xl bg-white/18 border border-white/30 p-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-1">
                        <div className="animate-cute-float-badge w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                          <img
                            src="/logo-srikandi.png"
                            alt="Logo SRIKANDI"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="text-2xl sm:text-3xl font-extrabold leading-none">
                          {stats.srikandiPending}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-white/95 truncate">
                          SRIKANDI
                        </span>
                        <a
                          href={master.instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white text-[#1C7ED6] text-[10px] font-extrabold hover:bg-slate-50 shrink-0"
                        >
                          Buka <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Total Akumulasi Gabungan Bar */}
                  <div className="rounded-2xl bg-[#0B2A4A]/25 border border-white/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-white/90">
                      Total Akumulasi SPPD + Lembur (s.d. {stats.todayLabel})
                    </div>
                    <div className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                      {formatRupiah(stats.totalGabunganYtd)}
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
                                  className="pt-3 border-t flex items-center justify-between gap-2.5"
                                  style={{ borderColor: `${cardStyle.border}AA` }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openDocumentPage(spj)}
                                    className="soft-pill flex-1 py-3.5 px-5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-extrabold text-sm shadow-[0_6px_16px_rgba(79,182,248,0.28)] flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-4 h-4" />
                                    Buka &amp; Cetak 7 Berkas
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditPage(spj)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200/80 hover:bg-[#EAF6FF] text-slate-600 hover:text-[#1C7ED6] flex items-center justify-center transition cursor-pointer"
                                    title="Edit SPJ"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSpj(spj)}
                                    className="w-11 h-11 rounded-full bg-white border border-slate-200/80 hover:bg-rose-50 text-slate-500 hover:text-rose-500 flex items-center justify-center transition cursor-pointer"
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

            {/* Daftar Laporan Lembur Dikelompokkan per Bulan (juga tampil di Beranda!) */}
            {view === 'beranda' && (
              <div className="space-y-4 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-base sm:text-lg text-[#1E293B]">
                      Daftar Laporan Lembur Dikelompokkan per Bulan
                    </h3>
                    <p className="text-xs text-slate-500">
                      Menampilkan {groupedLemburByMonth.reduce((s, g) => s + g.items.length, 0)} berkas lembur dalam {groupedLemburByMonth.length} bulan
                    </p>
                  </div>
                  {groupedLemburByMonth.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allOpen: Record<string, boolean> = {};
                          for (const g of groupedLemburByMonth) allOpen[g.key] = true;
                          setExpandedLemburMonths(allOpen);
                        }}
                        className="soft-pill px-3.5 py-1.5 rounded-full bg-white border border-[#C5CCF0] text-[#5260B8] hover:bg-[#F0F2FD] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Show Semua Bulan
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedLemburMonths({})}
                        className="soft-pill px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> Hide Semua Bulan
                      </button>
                    </div>
                  )}
                </div>

                {groupedLemburByMonth.length === 0 ? (
                  <div className="soft-card rounded-3xl p-8 text-center space-y-2.5 border border-[#C5CCF0]">
                    <div className="font-extrabold text-sm text-[#1E293B]">
                      Belum ada Laporan Lembur pada TA {activeYear}
                    </div>
                    <button
                      type="button"
                      onClick={openCreateLembur}
                      className="soft-pill inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Buat Laporan Lembur
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groupedLemburByMonth.map((group) => {
                      const isCollapsed = !expandedLemburMonths[group.key];
                      return (
                        <section key={group.key} className="space-y-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLemburMonths((prev) => ({
                                ...prev,
                                [group.key]: !prev[group.key],
                              }))
                            }
                            className="w-full rounded-2xl px-5 py-3.5 bg-gradient-to-r from-[#EFF1FE] via-[#F5F7FF] to-[#EAF6FF] border-[1.5px] border-[#C5CCF0] flex flex-wrap items-center justify-between gap-3 cursor-pointer shadow-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-10 h-10 rounded-xl bg-[#7482D6] text-white flex items-center justify-center shrink-0">
                                <Timer className="w-5 h-5" />
                              </span>
                              <div className="text-left">
                                <div className="font-extrabold text-sm sm:text-base text-[#0B2A4A]">
                                  {group.label}
                                </div>
                                <div className="text-xs font-semibold text-slate-600">
                                  {group.items.length} berkas Lembur • Total{' '}
                                  <span className="text-[#5260B8] font-extrabold">
                                    {formatRupiah(group.totalBiaya)}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-3 py-1 rounded-full bg-white text-[#5260B8] border border-[#C5CCF0] text-[11px] font-extrabold">
                                {group.items.length} Lembur
                              </span>
                              <span
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
                                  isCollapsed
                                    ? 'bg-[#7482D6] text-white border-[#7482D6]'
                                    : 'bg-white text-[#1E293B] border-[#C5CCF0]'
                                }`}
                              >
                                {isCollapsed ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" /> Show <ChevronDown className="w-3.5 h-3.5" />
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" /> Hide <ChevronUp className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </span>
                            </div>
                          </button>

                          {!isCollapsed && (
                            <div className="grid md:grid-cols-2 gap-4">
                              {group.items.map((l) => {
                                const total = hitungBiayaLembur(l).totalBersih;
                                const cardStyle = getBidangCardStyle(l.bidangId);
                                return (
                                  <div
                                    key={l.id}
                                    style={{
                                      background: cardStyle.bg,
                                      borderColor: cardStyle.border,
                                      borderTopColor: '#7482D6',
                                    }}
                                    className="rounded-3xl p-5 border-[1.5px] border-t-4 shadow-sm flex flex-col justify-between gap-4"
                                  >
                                    <div className="space-y-2.5">
                                      <div className="flex items-center justify-between gap-2">
                                        {getBidangPill(l.bidangId)}
                                        <span className="text-[11px] font-bold text-slate-500">
                                          {l.jamMulai} – {l.jamSelesai} WIB
                                        </span>
                                      </div>
                                      <h4
                                        onClick={() => openDocLembur(l)}
                                        className="font-extrabold text-base text-[#1E293B] hover:text-[#5260B8] cursor-pointer line-clamp-2"
                                      >
                                        {l.peruntukan}
                                      </h4>
                                      <div className="text-xs text-slate-600 space-y-1">
                                        <div className="truncate font-semibold">
                                          {l.pegawai.map((p) => p.nama).join(', ')}
                                        </div>
                                        <div>
                                          {formatHariTanggalID(l.tanggalMulai)} • Total:{' '}
                                          <strong className="text-[#5260B8]">{formatRupiah(total)}</strong>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="pt-3 border-t border-slate-200/70 flex items-center gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() => openDocLembur(l)}
                                        className="soft-pill flex-1 py-3.5 px-5 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                                      >
                                        <Printer className="w-4 h-4" /> Buka &amp; Cetak 4 Berkas
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openEditLembur(l)}
                                        className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-[#5260B8] flex items-center justify-center cursor-pointer"
                                        title="Edit Lembur"
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteLembur(l)}
                                        className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                                        title="Hapus Lembur"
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
          </div>
        )}
      </main>

      {/* Official 3-Logo Institutional Footer Bar (1. Pemkab Lamsel, 2. City Branding, 3. Dishub) */}
      <footer className="no-print w-full px-4 sm:px-8 lg:px-10 pb-6 pt-2">
        <div className="soft-card rounded-3xl px-5 py-4 flex flex-col items-center justify-center gap-2.5">
          <OfficialLogoStrip />
          <div className="text-[11px] font-semibold text-slate-500 text-center">
            SI-JALAN — Sistem Informasi Pertanggungjawaban &amp; Pelaporan • Dinas Perhubungan Kabupaten Lampung Selatan
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Navigation Bar */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-100 px-2 py-2.5 flex items-center justify-around shadow-[0_-6px_24px_rgba(30,64,115,0.06)]">
        {[
          { id: 'beranda', label: 'Beranda', icon: Home, onClick: () => { setSelectedSpj(null); setView('beranda'); } },
          { id: 'lembur', label: 'Lembur', icon: Timer, onClick: () => { setSelectedLembur(null); setView('lembur'); } },
          { id: 'nota_dinas', label: 'Nota', icon: FileSpreadsheet, onClick: () => { setSelectedNota(null); setView('nota_dinas'); } },
          { id: 'form', label: 'SPPD', icon: Plus, onClick: () => openCreatePage() },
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
