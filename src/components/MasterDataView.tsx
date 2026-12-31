import React, { useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Trash2,
  Building2,
  UserCheck,
  Save,
  CheckCircle2,
  Lock,
  BookOpen,
  Plus,
  FileSpreadsheet,
  Upload,
  Download,
  Search,
  Edit3,
  X,
  Sparkles,
  ClipboardPaste,
  FileText,
  Cloud,
  RefreshCw,
  Copy,
  ExternalLink,
  Check,
  HardDrive,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {
  BidangId,
  CloudStatus,
  DpaBelanjaItem,
  InstansiConfig,
  MasterData,
  Pegawai,
  PejabatPenandatangan,
  UserAccountItem,
  UserSession,
} from '../types';
import { api, getStoredCloudConfig } from '../utils/api';
import gasScriptSource from '../../google-apps-script/Code.gs?raw';
import setupScriptSource from '../../google-apps-script/Setup.gs?raw';
import {
  formatRupiah,
  getTanggalLahirFromNip,
  resolveTanggalLahir,
  sortPegawaiByHierarchy,
} from '../utils/format';
import {
  PANGKAT_GOLONGAN_GROUPS,
  PANGKAT_GOLONGAN_OPTIONS,
  downloadPegawaiTemplateXlsx,
  normalizePangkatOrPppk,
  parsePegawaiFromFile,
  parsePegawaiFromText,
  type ParsedPegawaiRow,
} from '../utils/docImport';
import {
  downloadDpaTemplateXlsx,
  parseDpaFromFile,
  parseDpaFromText,
  type ParsedDpaRow,
} from '../utils/dpaImport';

interface MasterDataViewProps {
  user: UserSession;
  master: MasterData;
  onRefresh: () => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({ user, master, onRefresh }) => {
  const isSuperAdmin = user.role === 'super_admin';
  const canEditMaster = isSuperAdmin;
  const canSwitchDasarBidang = isSuperAdmin;

  const [subTab, setSubTab] = useState<'pegawai' | 'dpa' | 'pejabat' | 'dasar' | 'instansi' | 'akun' | 'cloud'>(
    isSuperAdmin ? 'pegawai' : 'dpa'
  );
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Dasar Surat per Bidang state
  const [dasarBidangId, setDasarBidangId] = useState<BidangId>(user.bidangId);
  const [dasarItems, setDasarItems] = useState<string[]>(
    master.dasarSuratPerBidang?.[user.bidangId] || []
  );
  const [newDasar, setNewDasar] = useState('');

  useEffect(() => {
    setDasarItems(master.dasarSuratPerBidang?.[dasarBidangId] || []);
  }, [dasarBidangId, master.dasarSuratPerBidang]);

  // Pegawai Search (General Data — berlaku umum seluruh Dinas Perhubungan)
  const [pegawaiSearch, setPegawaiSearch] = useState('');

  // Add / Edit Single Pegawai state
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [pangkat, setPangkat] = useState('PPPK');
  const [jabatan, setJabatan] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [editingPegawai, setEditingPegawai] = useState<Pegawai | null>(null);

  // Document Importer (Excel / Word / CSV / Paste Text) — General Data Pegawai
  const [parsedPreview, setParsedPreview] = useState<ParsedPegawaiRow[]>([]);
  const [parsingDoc, setParsingDoc] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // DPA SIPD Importer & Master State (Admin Utama: semua bidang; Akun Bidang: khusus bidangnya sendiri)
  const [dpaSearch, setDpaSearch] = useState('');
  const [dpaBidangFilter, setDpaBidangFilter] = useState<string>(
    isSuperAdmin ? 'all' : user.bidangId
  );
  const [dpaDefaultBidang, setDpaDefaultBidang] = useState<BidangId | 'all'>(
    isSuperAdmin ? 'all' : user.bidangId
  );
  const [dpaPreview, setDpaPreview] = useState<ParsedDpaRow[]>([]);
  const [dpaReplaceAll, setDpaReplaceAll] = useState(false);
  const [parsingDpa, setParsingDpa] = useState(false);
  const [showDpaPasteBox, setShowDpaPasteBox] = useState(false);
  const [dpaPasteText, setDpaPasteText] = useState('');
  const [dpaKode, setDpaKode] = useState('');
  const [dpaJenis, setDpaJenis] = useState('');
  const [dpaUraian, setDpaUraian] = useState('');
  const [dpaSubKegiatan, setDpaSubKegiatan] = useState('');
  const [dpaPagu, setDpaPagu] = useState<number>(0);
  const [dpaBidangInput, setDpaBidangInput] = useState<BidangId | 'all'>(
    isSuperAdmin ? 'all' : user.bidangId
  );
  const [editingDpa, setEditingDpa] = useState<DpaBelanjaItem | null>(null);

  // Pejabat & Instansi editable states
  const [pejabatForm, setPejabatForm] = useState<PejabatPenandatangan[]>(
    master.pejabatPenandatangan
  );
  const [instansiForm, setInstansiForm] = useState<InstansiConfig>(master.instansi);
  const [saving, setSaving] = useState(false);

  // Cloud Google (Sheets & Drive) state
  const [cloudStatus, setCloudStatus] = useState<CloudStatus | null>(null);
  const [cloudScriptUrl, setCloudScriptUrl] = useState(() => getStoredCloudConfig().scriptUrl || '');
  const [cloudToken, setCloudToken] = useState(
    () => getStoredCloudConfig().secretToken || 'SIJALAN-DISHUB-LAMSEL-2026'
  );
  const [cloudBusy, setCloudBusy] = useState(false);
  const [copiedGas, setCopiedGas] = useState(false);
  const [copiedSetup, setCopiedSetup] = useState(false);

  // Akun Login (Username & Password per Bagian — tersimpan di sheet Akun_Pengguna)
  const [userAccounts, setUserAccounts] = useState<UserAccountItem[]>([]);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [savingUsers, setSavingUsers] = useState(false);

  const loadUserAccounts = () => {
    if (!isSuperAdmin) return;
    api
      .getUsers()
      .then((res) => setUserAccounts(res.users || []))
      .catch(() => {});
  };

  const handleSaveUserAccounts = async () => {
    setSavingUsers(true);
    setErrorMsg('');
    try {
      const res = await api.updateUsers(userAccounts);
      setUserAccounts(res.users);
      notify(
        'Username & Password seluruh bagian berhasil disimpan dan disinkronkan ke sheet Akun_Pengguna di Google Spreadsheet!'
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan akun pengguna.');
    } finally {
      setSavingUsers(false);
    }
  };

  const loadCloudStatus = () => {
    api
      .getCloudStatus()
      .then((st) => {
        setCloudStatus(st);
        if (st.scriptUrl && st.scriptUrl.startsWith('https://') && !cloudScriptUrl) {
          setCloudScriptUrl(st.scriptUrl);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCloudStatus();
    loadUserAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveCloudConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudBusy(true);
    setErrorMsg('');
    try {
      const res = await api.saveCloudConfig(cloudScriptUrl, cloudToken);
      loadCloudStatus();
      if (res.connected) {
        notify(
          `Terhubung ke Google Sheets "${res.ping?.spreadsheetName || 'SI-JALAN'}" & Folder Drive "${res.ping?.folderName || 'SI-JALAN Foto Kegiatan'}"!`
        );
      } else {
        notify('Koneksi Google Sheets & Drive diputuskan (kembali ke mode lokal).');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghubungkan ke Google Apps Script.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCloudSync = async (direction: 'push' | 'pull' | 'test') => {
    setCloudBusy(true);
    setErrorMsg('');
    try {
      const res = await api.syncCloud(direction);
      loadCloudStatus();
      if (direction === 'test') {
        notify(
          `Koneksi aktif! Spreadsheet: "${res.ping?.spreadsheetName || '-'}" • Folder Drive: "${res.ping?.folderName || '-'}".`
        );
      } else if (direction === 'push') {
        notify(
          `Backup ke Google Sheets berhasil! (${res.counts?.spj || 0} SPPD, ${res.counts?.lembur || 0} Lembur, ${res.counts?.notaDinas || 0} Nota Dinas, ${res.counts?.pegawai || 0} Pegawai, ${res.counts?.dpaBelanja || 0} DPA).`
        );
      } else {
        onRefresh();
        notify(
          `Berhasil menarik data dari Google Sheets! (${res.counts?.spj || 0} SPPD, ${res.counts?.lembur || 0} Lembur, ${res.counts?.notaDinas || 0} Nota Dinas, ${res.counts?.pegawai || 0} Pegawai, ${res.counts?.dpaBelanja || 0} DPA).`
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Sinkronisasi Google Sheets gagal.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCopyGasCode = async () => {
    try {
      await navigator.clipboard.writeText(gasScriptSource);
      setCopiedGas(true);
      notify('Kode Google Apps Script (Code.gs) berhasil disalin ke clipboard!');
      setTimeout(() => setCopiedGas(false), 2500);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Silakan gunakan tombol Unduh Code.gs.');
    }
  };

  const handleCopySetupCode = async () => {
    try {
      await navigator.clipboard.writeText(setupScriptSource);
      setCopiedSetup(true);
      notify('Kode Setup.gs berhasil disalin! Paste di Apps Script -> pilih setupAwalSpreadsheet -> klik Jalankan.');
      setTimeout(() => setCopiedSetup(false), 2500);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Silakan gunakan tombol Unduh Setup.gs.');
    }
  };

  const handleDownloadGasCode = () => {
    const blob = new Blob([gasScriptSource], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SI-JALAN_Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    setPejabatForm(master.pejabatPenandatangan);
    setInstansiForm(master.instansi);
  }, [master.pejabatPenandatangan, master.instansi]);

  const notify = (msg: string) => {
    setErrorMsg('');
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const filteredPegawai = useMemo(() => {
    const q = pegawaiSearch.trim().toLowerCase();
    const filtered = master.pegawai.filter((p) => {
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.pangkat.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q)
      );
    });
    return sortPegawaiByHierarchy(filtered);
  }, [master.pegawai, pegawaiSearch]);

  const dpaList = useMemo(() => {
    const raw = master.dpaBelanja || [];
    if (isSuperAdmin) return raw;
    // Akun bidang hanya melihat DPA milik bidangnya sendiri (dan referensi umum 'all' bila belum punya)
    return raw.filter((item) => item.bidangId === user.bidangId || !item.bidangId || item.bidangId === 'all');
  }, [master.dpaBelanja, isSuperAdmin, user.bidangId]);

  const myOwnDpaCount = useMemo(
    () => dpaList.filter((item) => item.bidangId === user.bidangId).length,
    [dpaList, user.bidangId]
  );

  const filteredDpa = useMemo(() => {
    const q = dpaSearch.trim().toLowerCase();
    return dpaList.filter((item) => {
      if (isSuperAdmin && dpaBidangFilter !== 'all') {
        const b = item.bidangId || 'all';
        if (b !== 'all' && b !== dpaBidangFilter) return false;
      }
      if (!q) return true;
      return (
        item.kodeRekening.toLowerCase().includes(q) ||
        item.jenisBelanja.toLowerCase().includes(q) ||
        item.uraianRincian.toLowerCase().includes(q) ||
        (item.subKegiatan || '').toLowerCase().includes(q)
      );
    });
  }, [dpaList, dpaSearch, dpaBidangFilter, isSuperAdmin]);

  const canModifyDpaItem = (item: DpaBelanjaItem) =>
    isSuperAdmin || item.bidangId === user.bidangId;

  const handleDpaFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingDpa(true);
    setErrorMsg('');
    try {
      const targetBidang: BidangId | 'all' = isSuperAdmin ? dpaDefaultBidang : user.bidangId;
      const rows = await parseDpaFromFile(file, targetBidang);
      if (rows.length === 0) {
        setErrorMsg(
          'Tidak ditemukan kode rekening belanja (misal: 5.1.02.01.001.00024 atau 5.1.02.04.01.0001) di file tersebut. Pastikan file adalah PDF DPA/RKA SIPD-RI berbasis teks (bukan scan gambar), atau gunakan Paste Teks / Template Excel.'
        );
      } else {
        // Kunci bidangId untuk akun non-admin agar tidak pernah masuk ke bidang lain
        const scopedRows = isSuperAdmin
          ? rows
          : rows.map((r) => ({ ...r, bidangId: user.bidangId }));
        setDpaPreview(scopedRows);
        notify(
          `Berhasil mengekstrak ${scopedRows.length} rekening belanja dari "${file.name}"${isSuperAdmin ? '' : ` khusus untuk ${user.bidangNama}`}. Periksa lalu klik Simpan.`
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membaca file PDF/Excel DPA SIPD.');
    } finally {
      setParsingDpa(false);
      e.target.value = '';
    }
  };

  const handleParseDpaPastedText = () => {
    if (!dpaPasteText.trim()) return;
    const targetBidang: BidangId | 'all' = isSuperAdmin ? dpaDefaultBidang : user.bidangId;
    const rows = parseDpaFromText(dpaPasteText, targetBidang);
    if (rows.length === 0) {
      setErrorMsg(
        'Belum terdeteksi kode rekening belanja (5.1.xx.xx.xx.xxxx) dari teks tersebut. Copy langsung dari PDF DPA SIPD atau tabel Excel.'
      );
    } else {
      const scopedRows = isSuperAdmin
        ? rows
        : rows.map((r) => ({ ...r, bidangId: user.bidangId }));
      setDpaPreview(scopedRows);
      setShowDpaPasteBox(false);
      setDpaPasteText('');
      notify(`Berhasil mengekstrak ${scopedRows.length} rekening belanja DPA SIPD dari teks!`);
    }
  };

  const handleCommitDpaBulk = async () => {
    if (dpaPreview.length === 0) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const targetBidang: BidangId | 'all' = isSuperAdmin ? dpaDefaultBidang : user.bidangId;
      const payloadRows = isSuperAdmin
        ? dpaPreview
        : dpaPreview.map((r) => ({ ...r, bidangId: user.bidangId }));
      const res = await api.bulkAddDpaBelanja(payloadRows, {
        defaultBidangId: targetBidang,
        replaceExisting: dpaReplaceAll,
      });
      setDpaPreview([]);
      setDpaReplaceAll(false);
      onRefresh();
      notify(
        `Sukses! ${res.addedCount} rekening DPA baru ditambahkan & ${res.updatedCount} diperbarui${isSuperAdmin ? '' : ` khusus ${user.bidangNama}`}. Sekarang tinggal cari Jenis Belanja di Nota Dinas!`
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan data DPA SIPD.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDpaManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dpaKode.trim() || !dpaJenis.trim()) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await api.addDpaBelanja({
        kodeRekening: dpaKode.trim(),
        jenisBelanja: dpaJenis.trim(),
        uraianRincian: dpaUraian.trim() || dpaJenis.trim(),
        subKegiatan: dpaSubKegiatan.trim(),
        pagu: Number(dpaPagu) || 0,
        bidangId: isSuperAdmin ? dpaBidangInput : user.bidangId,
      });
      setDpaKode('');
      setDpaJenis('');
      setDpaUraian('');
      setDpaSubKegiatan('');
      setDpaPagu(0);
      onRefresh();
      notify(
        `Data belanja DPA SIPD berhasil ditambahkan${isSuperAdmin ? '' : ` untuk ${user.bidangNama}`}.`
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menambahkan data DPA.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateDpa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDpa) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await api.updateDpaBelanja(editingDpa.id, editingDpa);
      setEditingDpa(null);
      onRefresh();
      notify('Data belanja DPA SIPD berhasil diperbarui.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui data DPA.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDpa = async (id: string) => {
    if (!confirm('Hapus rekening belanja ini dari Master DPA SIPD?')) return;
    try {
      await api.deleteDpaBelanja(id);
      onRefresh();
      notify('Rekening belanja DPA dihapus.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menghapus data DPA.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingDoc(true);
    setErrorMsg('');
    try {
      const rows = await parsePegawaiFromFile(file, 'sekretariat');
      if (rows.length === 0) {
        setErrorMsg(
          'Tidak ditemukan data pegawai pada file tersebut. Pastikan kolom Nama / NIP / Pangkat / Jabatan terbaca, atau gunakan Template Excel.'
        );
      } else {
        setParsedPreview(rows);
        notify(`Berhasil membaca ${rows.length} pegawai dari "${file.name}". Periksa lalu klik Simpan.`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membaca dokumen.');
    } finally {
      setParsingDoc(false);
      e.target.value = '';
    }
  };

  const handleParsePastedText = () => {
    if (!pasteText.trim()) return;
    const rows = parsePegawaiFromText(pasteText, 'sekretariat');
    if (rows.length === 0) {
      setErrorMsg(
        'Belum bisa mendeteksi format pegawai dari teks tersebut. Gunakan format "Nama : ..." / "NIP : ..." atau tabel dari Excel.'
      );
    } else {
      setParsedPreview(rows);
      setShowPasteBox(false);
      setPasteText('');
      notify(`Berhasil meng-generate ${rows.length} data pegawai dari teks!`);
    }
  };

  const handleCommitBulkImport = async () => {
    if (parsedPreview.length === 0) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await api.bulkAddPegawai(parsedPreview, 'sekretariat');
      setParsedPreview([]);
      onRefresh();
      notify(
        `Sukses! ${res.addedCount} pegawai baru ditambahkan & ${res.updatedCount} diperbarui ke General Data Pegawai.`
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan data import.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDasar = async (itemsToSave: string[]) => {
    const cleaned = itemsToSave.map((x) => x.trim()).filter(Boolean);
    setSaving(true);
    try {
      await api.saveDasarSurat(canSwitchDasarBidang ? dasarBidangId : user.bidangId, cleaned);
      setDasarItems(cleaned);
      onRefresh();
      notify('Dasar Surat bidang berhasil disimpan untuk surat berikutnya!');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    setSaving(true);
    try {
      await api.addPegawai({
        nama,
        nip,
        pangkat: normalizePangkatOrPppk(pangkat),
        jabatan,
        tanggalLahir,
        bidangId: 'sekretariat',
      });
      setNama('');
      setNip('');
      setPangkat('PPPK');
      setJabatan('');
      setTanggalLahir('');
      onRefresh();
      notify('Pegawai berhasil ditambahkan ke database.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkFixStripToPppk = async () => {
    const stripRows = master.pegawai.filter((p) => {
      const s = String(p.pangkat || '').trim();
      return !s || /^[-–—]+$/.test(s);
    });
    if (stripRows.length === 0) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const payload = stripRows.map((p) => ({
        nama: p.nama,
        nip: p.nip,
        pangkat: 'PPPK',
        jabatan: p.jabatan,
        tanggalLahir: p.tanggalLahir || '-',
        bidangId: p.bidangId || 'sekretariat',
      }));
      await api.bulkAddPegawai(payload, 'sekretariat');
      onRefresh();
      notify(`Sukses! ${stripRows.length} pegawai berpangkat "-" telah diubah menjadi PPPK dan disimpan.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui data pegawai.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePegawai = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPegawai) return;
    setSaving(true);
    try {
      await api.updatePegawai(editingPegawai.id, editingPegawai);
      setEditingPegawai(null);
      onRefresh();
      notify('Data pegawai berhasil diperbarui.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memperbarui pegawai.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePegawai = async (id: string) => {
    if (!confirm('Hapus pegawai ini dari daftar master?')) return;
    await api.deletePegawai(id);
    onRefresh();
    notify('Pegawai dihapus.');
  };

  const handleSavePejabat = async () => {
    setSaving(true);
    try {
      await api.updatePejabat(pejabatForm);
      onRefresh();
      notify('Data Pejabat Penandatangan (Sekda, Asisten Ekbang, Kepala Dishub, Bupati) berhasil diperbarui!');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInstansi = async () => {
    setSaving(true);
    try {
      await api.updateInstansi(instansiForm);
      onRefresh();
      notify('Pengaturan Kop Surat, PPK & Bendahara berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const getBidangCardTheme = (bId?: BidangId) => {
    const map: Record<
      BidangId,
      { list: string; border: string; pillBg: string; pillText: string; tint: string }
    > = {
      lalulintas: {
        list: '#F6B744',
        border: '#F2D28B',
        pillBg: '#FFF7E6',
        pillText: '#B4690E',
        tint: 'linear-gradient(160deg, #FFFFFF 0%, #FFFBF0 100%)',
      },
      angkutan: {
        list: '#7482D6',
        border: '#C6CDF0',
        pillBg: '#F0F2FD',
        pillText: '#5260B8',
        tint: 'linear-gradient(160deg, #FFFFFF 0%, #F5F6FE 100%)',
      },
      tspk: {
        list: '#53D3D1',
        border: '#A4E5E3',
        pillBg: '#EBFBF9',
        pillText: '#0F8B8D',
        tint: 'linear-gradient(160deg, #FFFFFF 0%, #F1FCFB 100%)',
      },
      sekretariat: {
        list: '#4FB6F8',
        border: '#B8DCFA',
        pillBg: '#EAF6FF',
        pillText: '#1C7ED6',
        tint: 'linear-gradient(160deg, #FFFFFF 0%, #F2F8FF 100%)',
      },
    };
    return (bId && map[bId]) || map.sekretariat;
  };

  const renderPangkatSelect = (
    value: string,
    onChange: (val: string) => void,
    className: string
  ) => {
    const normalized = normalizePangkatOrPppk(value);
    const hasCustomValue =
      normalized && !PANGKAT_GOLONGAN_OPTIONS.includes(normalized);
    return (
      <select
        value={normalized}
        onChange={(e) => onChange(e.target.value)}
        className={`${className} cursor-pointer`}
      >
        {hasCustomValue && <option value={normalized}>{normalized}</option>}
        {PANGKAT_GOLONGAN_GROUPS.map((grp) => (
          <optgroup key={grp.group} label={grp.group}>
            {grp.items.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    );
  };

  const stripPegawaiCount = master.pegawai.filter((p) => {
    const s = String(p.pangkat || '').trim();
    return !s || /^[-–—]+$/.test(s);
  }).length;

  const inputCls =
    'w-full px-4 py-2.5 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] disabled:opacity-65 transition';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#EAF6FF] text-[#1C7ED6] text-[11px] font-bold mb-1.5">
            {isSuperAdmin ? 'Panel Admin Utama' : 'Data Master & Dasar Surat'}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
            {isSuperAdmin
              ? 'Kelola Data Pegawai (Generate Dokumen) & Pejabat TTD'
              : 'Data Master & Dasar Surat Bidang'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {isSuperAdmin
              ? 'Import otomatis pegawai dari Excel/Word agar seluruh bidang cukup mencari nama saat membuat SPT, serta ubah Pejabat Penandatangan ST kapan saja.'
              : 'Kelola dasar surat otomatis per bidang dan lihat daftar pegawai serta pejabat penandatangan.'}
          </p>
        </div>
      </div>

      {toast && (
        <div className="p-4 rounded-2xl bg-[#EBFBF9] border border-[#53D3D1]/40 text-[#0F8B8D] font-bold text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {toast}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 font-bold text-sm">
          {errorMsg}
        </div>
      )}

      {/* Circular-icon Sub-tabs */}
      <div className="flex flex-wrap gap-2.5">
        {[
          {
            id: 'pegawai',
            label: `General Data Pegawai (${master.pegawai.length})`,
            icon: UserPlus,
            color: '#4FB6F8',
          },
          {
            id: 'dpa',
            label: isSuperAdmin
              ? `DPA SIPD — Rekening Belanja (${dpaList.length})`
              : `DPA SIPD ${user.bidangNama} (${myOwnDpaCount})`,
            icon: FileText,
            color: '#0F8B8D',
          },
          {
            id: 'pejabat',
            label: 'Pejabat TTD (Sekda, Asisten, Kadishub)',
            icon: UserCheck,
            color: '#7482D6',
          },
          {
            id: 'dasar',
            label: `Dasar Surat (${dasarItems.length})`,
            icon: BookOpen,
            color: '#F6B744',
          },
          {
            id: 'instansi',
            label: 'Kop Surat, PPK, Bendahara & PPTK',
            icon: Building2,
            color: '#53D3D1',
          },
          ...(isSuperAdmin
            ? [
                {
                  id: 'akun',
                  label: `Akun & Password (${userAccounts.length || 5})`,
                  icon: KeyRound,
                  color: '#E85D75',
                },
              ]
            : []),
          {
            id: 'cloud',
            label: cloudStatus?.connected
              ? 'Cloud Google (Aktif ✓)'
              : 'Cloud Google (Sheets & Drive)',
            icon: Cloud,
            color: '#16A34A',
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as any)}
              className={`soft-pill pl-1.5 pr-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer ${
                active
                  ? 'bg-[#4FB6F8] text-white shadow-[0_8px_20px_rgba(79,182,248,0.3)]'
                  : 'bg-white text-slate-600 shadow-[0_4px_12px_rgba(30,64,115,0.04)] hover:bg-slate-50'
              }`}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: active ? '#FFFFFF' : tab.color,
                  color: active ? '#4FB6F8' : '#FFFFFF',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* TAB PEGAWAI + GENERATE OTOMATIS DARI DOKUMEN (ADMIN UTAMA)     */}
      {/* ============================================================== */}
      {subTab === 'pegawai' && (
        <div className="space-y-5">
          {/* DOCUMENT GENERATOR CARD (Admin Utama) */}
          {isSuperAdmin ? (
            <div className="soft-card rounded-3xl p-6 space-y-4 border border-[#4FB6F8]/25">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF6FF] text-[#4FB6F8] flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-base text-[#1E293B]">
                        Generate Data Pegawai Otomatis dari Dokumen
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EBFBF9] text-[#0F8B8D] text-[10px] font-bold">
                        PDF / EXCEL / WORD / CSV
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload file <strong>PDF</strong> (DUK / Daftar Pegawai / Surat Tugas), Excel (<code>.xlsx</code>/<code>.xls</code>/<code>.csv</code>),
                      atau Word (<code>.docx</code>) — Nama, NIP, Pangkat/Golongan, dan Jabatan akan
                      diekstrak otomatis ke General Data Pegawai!
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={downloadPegawaiTemplateXlsx}
                    className="soft-pill px-3.5 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-[#1C7ED6] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Template Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasteBox((v) => !v)}
                    className="soft-pill px-3.5 py-2 rounded-full bg-[#FFF7E6] hover:bg-[#F6B744] text-[#C27803] hover:text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Paste dari PDF/Word
                  </button>
                </div>
              </div>

              <div>
                <label className="flex items-center justify-center gap-3 p-4 rounded-2xl border-2 border-dashed border-[#4FB6F8]/50 hover:border-[#4FB6F8] bg-[#F8FBFF] cursor-pointer transition">
                  <Upload className="w-5 h-5 text-[#4FB6F8]" />
                  <div className="text-left">
                    <div className="font-bold text-sm text-[#1E293B]">
                      {parsingDoc
                        ? 'Sedang Membaca & Mengekstrak Dokumen...'
                        : 'Pilih File Dokumen Pegawai (.pdf, .xlsx, .xls, .csv, .docx, .txt)'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Mendukung PDF DUK/Surat Tugas, Excel, Word — masuk sebagai <strong>General Data Pegawai</strong> (berlaku umum untuk seluruh bidang)
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.docx,.txt"
                    disabled={parsingDoc}
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </label>
              </div>

              {showPasteBox && (
                <div className="p-4 rounded-2xl bg-[#F4F8FD] space-y-2.5">
                  <label className="block text-xs font-bold text-slate-600">
                    Tempel teks daftar pegawai dari PDF / Word / Excel (format tabel atau Nama / NIP / Pangkat / Jabatan):
                  </label>
                  <textarea
                    rows={5}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Contoh:\n1. Nama : BAYU WISNU SETIAWAN, MM\nPangkat/Golongan : Penata Muda Tk. I (III/b)\nNIP : 19971111 202102 1 001\nJabatan : Kasubag Perencanaan`}
                    className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#4FB6F8]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPasteBox(false)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleParsePastedText}
                      className="soft-pill px-5 py-2 rounded-full bg-[#4FB6F8] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Generate dari Teks
                    </button>
                  </div>
                </div>
              )}

              {/* PREVIEW TABLE BEFORE SAVING */}
              {parsedPreview.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#4FB6F8]/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-sm text-[#1E293B]">
                      Hasil Ekstraksi Dokumen ({parsedPreview.length} Pegawai) — Bisa Diedit Sebelum Disimpan:
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setParsedPreview([])}
                        className="px-3.5 py-1.5 rounded-full bg-white text-slate-500 text-xs font-bold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleCommitBulkImport}
                        className="soft-pill px-5 py-2 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {saving ? 'Menyimpan...' : `Simpan ${parsedPreview.length} Pegawai ke Database`}
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-slate-500 border-b border-slate-200">
                          <th className="py-2 pr-2">Nama</th>
                          <th className="py-2 pr-2">NIP</th>
                          <th className="py-2 pr-2">Pangkat/Golongan</th>
                          <th className="py-2 pr-2">Jabatan</th>
                          <th className="py-2 w-8" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedPreview.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.nama}
                                onChange={(e) =>
                                  setParsedPreview((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, nama: e.target.value } : r))
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.nip}
                                onChange={(e) =>
                                  setParsedPreview((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, nip: e.target.value } : r))
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              {renderPangkatSelect(
                                row.pangkat,
                                (val) =>
                                  setParsedPreview((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, pangkat: val } : r))
                                  ),
                                'w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-[#1E293B]'
                              )}
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.jabatan}
                                onChange={(e) =>
                                  setParsedPreview((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, jabatan: e.target.value } : r))
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                              />
                            </td>
                            <td className="py-1.5 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setParsedPreview((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-rose-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#EAF6FF] text-xs font-bold text-[#1C7ED6] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              Mode Lihat Saja — Penambahan, perubahan, generate dokumen, dan penghapusan <strong>Data Pegawai</strong> hanya dapat dilakukan oleh <strong>Admin Utama</strong> (@admin).
            </div>
          )}

          {/* Manual Single Add Form (Admin Utama ONLY) */}
          {canEditMaster && (
          <form
            onSubmit={handleAddPegawai}
            style={{ borderTopColor: '#53D3D1' }}
            className="soft-card rounded-3xl p-6 space-y-4"
          >
            <div className="font-extrabold text-base text-[#1E293B]">
              Tambah Pegawai Manual (General Data Dinas Perhubungan)
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama Lengkap & Gelar"
                className={inputCls}
              />
              <input
                type="text"
                value={nip}
                onChange={(e) => {
                  const val = e.target.value;
                  setNip(val);
                  const autoTgl = getTanggalLahirFromNip(val);
                  if (autoTgl) setTanggalLahir(autoTgl);
                }}
                placeholder="NIP (otomatis baca tgl lahir)"
                className={inputCls}
              />
              {renderPangkatSelect(pangkat, setPangkat, inputCls)}
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Jabatan"
                className={inputCls}
              />
              <input
                type="text"
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                placeholder="Tanggal Lahir (opsional)"
                className={inputCls}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#1C7ED6] bg-[#EAF6FF] px-3.5 py-1.5 rounded-full">
                General Data — Tersedia untuk seluruh bidang saat membuat SPT
              </span>
              <button
                type="submit"
                disabled={saving}
                className="soft-pill px-5 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_6px_16px_rgba(79,182,248,0.28)] cursor-pointer"
              >
                + Simpan Pegawai
              </button>
            </div>
          </form>
          )}

          {/* Search Directory (General Data Pegawai) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pegawaiSearch}
                onChange={(e) => setPegawaiSearch(e.target.value)}
                placeholder="Cari nama, NIP, pangkat, atau jabatan pegawai..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white shadow-sm border border-[#C0D5EC] text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#4FB6F8]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && stripPegawaiCount > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleBulkFixStripToPppk}
                  className="soft-pill px-4 py-1.5 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                >
                  Ubah {stripPegawaiCount} Data &ldquo;-&rdquo; Jadi PPPK
                </button>
              )}
              <span className="px-4 py-1.5 rounded-full bg-[#1E293B] text-white text-xs font-bold">
                General Data • Total {filteredPegawai.length} Pegawai
              </span>
            </div>
          </div>

          {/* Inline Edit Card */}
          {editingPegawai && (
            <form
              onSubmit={handleUpdatePegawai}
              className="soft-card rounded-3xl p-5 border-2 border-[#4FB6F8] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-sm text-[#1E293B]">
                  Edit Data Pegawai: {editingPegawai.nama}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPegawai(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={editingPegawai.nama}
                  onChange={(e) => setEditingPegawai({ ...editingPegawai, nama: e.target.value })}
                  placeholder="Nama"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={editingPegawai.nip}
                  onChange={(e) => {
                    const val = e.target.value;
                    const autoTgl = getTanggalLahirFromNip(val);
                    setEditingPegawai({
                      ...editingPegawai,
                      nip: val,
                      tanggalLahir: autoTgl || editingPegawai.tanggalLahir,
                    });
                  }}
                  placeholder="NIP"
                  className={inputCls}
                />
                {renderPangkatSelect(
                  editingPegawai.pangkat,
                  (val) => setEditingPegawai({ ...editingPegawai, pangkat: val }),
                  inputCls
                )}
                <input
                  type="text"
                  value={editingPegawai.jabatan}
                  onChange={(e) =>
                    setEditingPegawai({ ...editingPegawai, jabatan: e.target.value })
                  }
                  placeholder="Jabatan"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={editingPegawai.tanggalLahir || ''}
                  onChange={(e) =>
                    setEditingPegawai({ ...editingPegawai, tanggalLahir: e.target.value })
                  }
                  placeholder="Tanggal Lahir"
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPegawai(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-500 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="soft-pill px-5 py-2 rounded-full bg-[#4FB6F8] text-white font-bold text-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          )}

          {/* Employee Cards — General Data Dinas Perhubungan */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredPegawai.map((p) => {
              return (
                <div
                  key={p.id}
                  style={{
                    background: 'linear-gradient(160deg, #FFFFFF 0%, #F2F8FF 100%)',
                    borderColor: '#B8DCFA',
                    borderTopColor: '#4FB6F8',
                    borderLeftColor: '#4FB6F8',
                  }}
                  className="soft-card soft-card-hover rounded-3xl p-4 border-l-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#1E293B]">{p.nama}</div>
                    <div className="text-xs font-semibold text-slate-600 mt-0.5">NIP. {p.nip}</div>
                    <div className="text-xs text-slate-600">
                      {p.pangkat} • {p.jabatan}
                    </div>
                    {resolveTanggalLahir(p) !== '-' && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Tgl Lahir: {resolveTanggalLahir(p)}
                      </div>
                    )}
                    <span className="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF6FF] text-[#1C7ED6]">
                      General Data • Dinas Perhubungan
                    </span>
                  </div>
                  {canEditMaster && (
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingPegawai(p)}
                        className="w-8 h-8 rounded-full bg-[#F4F8FD] text-slate-500 hover:bg-[#EAF6FF] hover:text-[#1C7ED6] flex items-center justify-center cursor-pointer"
                        title="Edit Pegawai"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePegawai(p.id)}
                        className="w-8 h-8 rounded-full bg-[#F4F8FD] text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                        title="Hapus Pegawai"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB DPA SIPD — GENERATE DARI PDF DPA SIPD (PER BIDANG & ADMIN) */}
      {/* ============================================================== */}
      {subTab === 'dpa' && (
        <div className="space-y-5">
          <div
            style={{ borderTopColor: '#0F8B8D' }}
            className="soft-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EBFBF9] text-[#0F8B8D] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      {isSuperAdmin
                        ? 'Generate Data Jenis Belanja Otomatis dari PDF DPA SIPD'
                        : `Generate PDF DPA SIPD Khusus ${user.bidangNama}`}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EBFBF9] text-[#0F8B8D] text-[10px] font-bold">
                      {isSuperAdmin ? 'PDF DPA SIPD / EXCEL / CSV' : `KHUSUS ${user.bidangNama.toUpperCase()}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isSuperAdmin ? (
                      <>
                        Upload file <strong>PDF DPA / RKA dari SIPD</strong> (atau Excel/CSV) — sistem akan
                        otomatis membaca <strong>Kode Rekening</strong>, <strong>Jenis Belanja</strong>,{' '}
                        <strong>Uraian Rincian</strong>, Sub Kegiatan, dan Pagu.
                      </>
                    ) : (
                      <>
                        Upload file <strong>PDF DPA / RKA SIPD</strong> milik <strong>{user.bidangNama}</strong>.
                        Data yang di-generate otomatis terkunci khusus untuk <strong>{user.bidangNama}</strong> dan
                        tidak memengaruhi atau mengubah DPA bidang lain.
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={downloadDpaTemplateXlsx}
                  className="soft-pill px-3.5 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-[#1C7ED6] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Template Excel DPA
                </button>
                <button
                  type="button"
                  onClick={() => setShowDpaPasteBox((v) => !v)}
                  className="soft-pill px-3.5 py-2 rounded-full bg-[#FFF7E6] hover:bg-[#F6B744] text-[#C27803] hover:text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" /> Paste Teks DPA SIPD
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isSuperAdmin ? 'Peruntukan Bidang (Default)' : 'Bidang Pemilik DPA (Terkunci)'}
                </label>
                {isSuperAdmin ? (
                  <select
                    value={dpaDefaultBidang}
                    onChange={(e) => setDpaDefaultBidang(e.target.value as BidangId | 'all')}
                    className={inputCls}
                  >
                    <option value="all">Semua Bidang (Otomatis deteksi dari Sub Kegiatan)</option>
                    {master.bidangList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="w-full px-4 py-2.5 rounded-2xl bg-[#EBFBF9] border-[1.5px] border-[#8EE6E4] text-sm font-extrabold text-[#0F8B8D] flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>{user.bidangNama}</span>
                  </div>
                )}
              </div>
              <div className="sm:col-span-8">
                <label className="flex items-center justify-center gap-3 p-4 rounded-2xl border-2 border-dashed border-[#0F8B8D]/50 hover:border-[#0F8B8D] bg-[#F2FCFB] cursor-pointer transition">
                  <Upload className="w-5 h-5 text-[#0F8B8D]" />
                  <div className="text-left">
                    <div className="font-bold text-sm text-[#1E293B]">
                      {parsingDpa
                        ? 'Sedang Membaca & Mengekstrak PDF DPA SIPD...'
                        : 'Pilih File PDF DPA SIPD (.pdf) atau Excel (.xlsx, .xls, .csv)'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Mendukung Formulir RKA-BELANJA / DPA-BELANJA SIPD-RI (kode 5.1.02.xx.xxx.xxxxx &amp; 5.2.xx)
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.txt"
                    disabled={parsingDpa}
                    onChange={handleDpaFileImport}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

              {showDpaPasteBox && (
                <div className="p-4 rounded-2xl bg-[#F4F8FD] space-y-2.5 border border-[#C0D5EC]">
                  <label className="block text-xs font-bold text-slate-600">
                    Tempel teks dari PDF DPA SIPD atau tabel Excel (Kode Rekening + Jenis Belanja + Uraian):
                  </label>
                  <textarea
                    rows={5}
                    value={dpaPasteText}
                    onChange={(e) => setDpaPasteText(e.target.value)}
                    placeholder={`Contoh copy dari PDF DPA SIPD:\nSub Kegiatan : 2.15.01.2.06.09 Penyelenggaraan Rapat Koordinasi dan Konsultasi SKPD\n5.1.02.04.01.0001 Belanja Perjalanan Dinas Biasa Rp120.000.000,00\n[ # ] Perjalanan Dinas Dalam & Luar Daerah\n5.1.02.02.01.0071 Belanja Lembur Rp45.000.000,00`}
                    className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#0F8B8D]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDpaPasteBox(false)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleParseDpaPastedText}
                      className="soft-pill px-5 py-2 rounded-full bg-[#0F8B8D] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Generate dari Teks DPA
                    </button>
                  </div>
                </div>
              )}

              {dpaPreview.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#F2FCFB] border border-[#0F8B8D]/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-[#1E293B]">
                        Hasil Ekstraksi DPA SIPD ({dpaPreview.length} Jenis Belanja) — Bisa Diedit Sebelum Disimpan:
                      </div>
                      <label className="inline-flex items-center gap-2 mt-1 text-xs font-semibold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dpaReplaceAll}
                          onChange={(e) => setDpaReplaceAll(e.target.checked)}
                          className="rounded accent-[#0F8B8D]"
                        />
                        {isSuperAdmin
                          ? 'Ganti seluruh data DPA lama dengan hasil PDF ini (kosongkan centang untuk tambah/perbarui saja)'
                          : `Ganti seluruh data DPA lama khusus ${user.bidangNama} dengan hasil PDF ini (DPA bidang lain tetap aman)`}
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDpaPreview([])}
                        className="px-3.5 py-1.5 rounded-full bg-white text-slate-500 text-xs font-bold cursor-pointer border border-slate-200"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleCommitDpaBulk}
                        className="soft-pill px-5 py-2 rounded-full bg-[#0F8B8D] hover:bg-[#0B7375] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {saving
                          ? 'Menyimpan...'
                          : `Simpan ${dpaPreview.length} Rekening DPA ke Database`}
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-slate-500 border-b border-slate-200">
                          <th className="py-2 pr-2 w-52">Kode Rekening</th>
                          <th className="py-2 pr-2 w-56">Jenis Belanja</th>
                          <th className="py-2 pr-2">Uraian Rincian</th>
                          <th className="py-2 pr-2 w-32">Bidang</th>
                          <th className="py-2 w-8" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70">
                        {dpaPreview.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.kodeRekening}
                                onChange={(e) =>
                                  setDpaPreview((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, kodeRekening: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-mono text-[11px] font-bold"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.jenisBelanja}
                                onChange={(e) =>
                                  setDpaPreview((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, jenisBelanja: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 font-bold"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={row.uraianRincian}
                                onChange={(e) =>
                                  setDpaPreview((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, uraianRincian: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              {isSuperAdmin ? (
                                <select
                                  value={row.bidangId || 'all'}
                                  onChange={(e) =>
                                    setDpaPreview((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? { ...r, bidangId: e.target.value as BidangId | 'all' }
                                          : r
                                      )
                                    )
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold"
                                >
                                  <option value="all">Semua</option>
                                  {master.bidangList.map((b) => (
                                    <option key={b.id} value={b.id}>
                                      {b.singkatan}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="inline-block px-2.5 py-1 rounded-lg bg-[#EBFBF9] text-[#0F8B8D] font-bold text-[11px]">
                                  {user.bidangNama}
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setDpaPreview((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-rose-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
          </div>

          {/* Manual Single Add DPA Form (Admin Utama & Akun Bidang masing-masing) */}
          <form
            onSubmit={handleAddDpaManual}
            style={{ borderTopColor: '#4FB6F8' }}
            className="soft-card rounded-3xl p-6 space-y-4"
          >
            <div className="font-extrabold text-base text-[#1E293B]">
              {isSuperAdmin
                ? 'Tambah Rekening Belanja DPA Manual'
                : `Tambah Rekening Belanja DPA Manual (${user.bidangNama})`}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={dpaKode}
                onChange={(e) => setDpaKode(e.target.value)}
                placeholder="Kode Rekening (misal: 5.1.02.04.001.00001)"
                className={inputCls}
              />
              <input
                type="text"
                required
                value={dpaJenis}
                onChange={(e) => setDpaJenis(e.target.value)}
                placeholder="Jenis Belanja (misal: Belanja Perjalanan Dinas Biasa)"
                className={inputCls}
              />
              <input
                type="text"
                value={dpaUraian}
                onChange={(e) => setDpaUraian(e.target.value)}
                placeholder="Uraian Rincian Otomatis"
                className={inputCls}
              />
              <input
                type="text"
                value={dpaSubKegiatan}
                onChange={(e) => setDpaSubKegiatan(e.target.value)}
                placeholder="Sub Kegiatan (opsional)"
                className={inputCls}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {isSuperAdmin ? (
                  <select
                    value={dpaBidangInput}
                    onChange={(e) => setDpaBidangInput(e.target.value as BidangId | 'all')}
                    className="px-4 py-2 rounded-full bg-[#EFF5FC] border border-[#C0D5EC] text-xs font-bold text-[#1E293B]"
                  >
                    <option value="all">Semua Bidang</option>
                    {master.bidangList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="px-4 py-2 rounded-full bg-[#EBFBF9] border border-[#8EE6E4] text-xs font-extrabold text-[#0F8B8D]">
                    Khusus {user.bidangNama}
                  </span>
                )}
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={dpaPagu || ''}
                  onChange={(e) => setDpaPagu(Number(e.target.value) || 0)}
                  placeholder="Pagu Anggaran Rp (opsional)"
                  className="w-52 px-4 py-2 rounded-full bg-[#EFF5FC] border border-[#C0D5EC] text-xs font-bold text-[#1E293B]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="soft-pill px-5 py-2.5 rounded-full bg-[#0F8B8D] hover:bg-[#0B7375] text-white font-bold text-xs shadow-sm cursor-pointer"
              >
                + Simpan Rekening DPA
              </button>
            </div>
          </form>

          {/* Inline Edit DPA Card */}
          {editingDpa && canModifyDpaItem(editingDpa) && (
            <form
              onSubmit={handleUpdateDpa}
              className="soft-card rounded-3xl p-5 border-2 border-[#0F8B8D] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-sm text-[#1E293B]">
                  Edit Rekening DPA: {editingDpa.jenisBelanja}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDpa(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={editingDpa.kodeRekening}
                  onChange={(e) =>
                    setEditingDpa({ ...editingDpa, kodeRekening: e.target.value })
                  }
                  placeholder="Kode Rekening"
                  className={inputCls}
                />
                <input
                  type="text"
                  required
                  value={editingDpa.jenisBelanja}
                  onChange={(e) =>
                    setEditingDpa({ ...editingDpa, jenisBelanja: e.target.value })
                  }
                  placeholder="Jenis Belanja"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={editingDpa.uraianRincian}
                  onChange={(e) =>
                    setEditingDpa({ ...editingDpa, uraianRincian: e.target.value })
                  }
                  placeholder="Uraian Rincian"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={editingDpa.subKegiatan || ''}
                  onChange={(e) =>
                    setEditingDpa({ ...editingDpa, subKegiatan: e.target.value })
                  }
                  placeholder="Sub Kegiatan"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={editingDpa.pagu || 0}
                  onChange={(e) =>
                    setEditingDpa({ ...editingDpa, pagu: Number(e.target.value) || 0 })
                  }
                  placeholder="Pagu (Rp)"
                  className={inputCls}
                />
                {isSuperAdmin ? (
                  <select
                    value={editingDpa.bidangId || 'all'}
                    onChange={(e) =>
                      setEditingDpa({
                        ...editingDpa,
                        bidangId: e.target.value as BidangId | 'all',
                      })
                    }
                    className={inputCls}
                  >
                    <option value="all">Semua Bidang</option>
                    {master.bidangList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="px-4 py-2.5 rounded-2xl bg-[#EBFBF9] text-xs font-extrabold text-[#0F8B8D] flex items-center">
                    {user.bidangNama}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDpa(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-500 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="soft-pill px-5 py-2 rounded-full bg-[#0F8B8D] text-white font-bold text-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          )}

          {/* Search & Filter DPA List */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dpaSearch}
                onChange={(e) => setDpaSearch(e.target.value)}
                placeholder="Cari kode rekening, jenis belanja, atau uraian DPA..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white shadow-sm border border-[#C0D5EC] text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#0F8B8D]"
              />
            </div>
            {isSuperAdmin ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setDpaBidangFilter('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    dpaBidangFilter === 'all'
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-white text-slate-600 border border-[#C0D5EC]'
                  }`}
                >
                  Semua ({dpaList.length})
                </button>
                {master.bidangList.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDpaBidangFilter(b.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      dpaBidangFilter === b.id
                        ? 'bg-[#0F8B8D] text-white'
                        : 'bg-white text-slate-600 border border-[#C0D5EC]'
                    }`}
                  >
                    {b.singkatan}
                  </button>
                ))}
              </div>
            ) : (
              <span className="px-4 py-1.5 rounded-full bg-[#0F8B8D] text-white text-xs font-bold">
                DPA {user.bidangNama} ({myOwnDpaCount} rekening)
              </span>
            )}
          </div>

          {/* DPA Catalog Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredDpa.map((item) => {
              const b =
                item.bidangId && item.bidangId !== 'all'
                  ? master.bidangList.find((x) => x.id === item.bidangId)
                  : null;
              const t = b ? getBidangCardTheme(b.id) : {
                list: '#0F8B8D',
                border: '#A4E5E3',
                pillBg: '#EBFBF9',
                pillText: '#0F8B8D',
                tint: 'linear-gradient(160deg, #FFFFFF 0%, #F1FCFB 100%)',
              };
              return (
                <div
                  key={item.id}
                  style={{
                    background: t.tint,
                    borderColor: t.border,
                    borderTopColor: t.list,
                    borderLeftColor: t.list,
                  }}
                  className="soft-card soft-card-hover rounded-3xl p-4 border-l-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-bold text-[#0F8B8D] break-all">
                      {item.kodeRekening}
                    </div>
                    <div className="font-extrabold text-sm text-[#1E293B] mt-1">
                      {item.jenisBelanja}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {item.uraianRincian}
                    </div>
                    {item.subKegiatan && (
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        Sub Keg: {item.subKegiatan}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span
                        className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: t.pillBg, color: t.pillText }}
                      >
                        {b ? b.nama : 'Semua Bidang'}
                      </span>
                      {item.pagu && item.pagu > 0 ? (
                        <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          Pagu: {formatRupiah(item.pagu)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {canModifyDpaItem(item) && (
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingDpa(item)}
                        className="w-8 h-8 rounded-full bg-[#F4F8FD] text-slate-500 hover:bg-[#EBFBF9] hover:text-[#0F8B8D] flex items-center justify-center cursor-pointer"
                        title="Edit Rekening DPA"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDpa(item.id)}
                        className="w-8 h-8 rounded-full bg-[#F4F8FD] text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                        title="Hapus Rekening DPA"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB PEJABAT PENANDATANGAN ST (SEKDA, ASISTEN, KADISHUB, BUPATI) */}
      {/* ============================================================== */}
      {subTab === 'pejabat' && (
        <div className="space-y-4">
          {!canEditMaster ? (
            <div className="p-4 rounded-2xl bg-[#EAF6FF] text-xs font-bold text-[#1C7ED6] flex items-center gap-2">
              <Lock className="w-4 h-4" /> Mode Lihat Saja — Perubahan Nama, NIP &amp; Pangkat/Golongan Pejabat TTD dilakukan oleh <strong>Admin Utama</strong> (@admin).
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#EBFBF9] text-xs font-bold text-[#0F8B8D]">
              Anda login sebagai {user.bidangNama}. Ubah Nama, NIP, Pangkat/Golongan, dan Jabatan Resmi untuk Sekretaris Daerah, Asisten Ekonomi &amp; Pembangunan, Kepala Dinas Perhubungan Kab. Lampung Selatan, maupun Bupati di bawah ini.
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            {pejabatForm.map((pj, idx) => {
              const pjAccent =
                pj.id === 'bupati'
                  ? '#F6B744'
                  : pj.id === 'sekda'
                    ? '#0B2A4A'
                    : pj.id === 'asisten_ekbang'
                      ? '#7482D6'
                      : '#4FB6F8';
              return (
              <div
                key={pj.id}
                style={{ borderTopColor: pjAccent }}
                className="soft-card p-5 rounded-3xl space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#1E293B]">{pj.jabatanLabel}</span>
                  {pj.useSrikandi && (
                    <span className="bg-[#FFF7E6] text-[#C27803] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      VIA SRIKANDI
                    </span>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400">Nama Lengkap &amp; Gelar Pejabat</label>
                  <input
                    type="text"
                    disabled={!canEditMaster}
                    value={pj.nama}
                    onChange={(e) =>
                      setPejabatForm((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, nama: e.target.value } : x))
                      )
                    }
                    className={`mt-1 ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Pangkat / Golongan</label>
                    <input
                      type="text"
                      disabled={!canEditMaster}
                      value={pj.pangkat}
                      onChange={(e) =>
                        setPejabatForm((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, pangkat: e.target.value } : x))
                        )
                      }
                      className={`mt-1 ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">NIP</label>
                    <input
                      type="text"
                      disabled={!canEditMaster}
                      value={pj.nip}
                      onChange={(e) =>
                        setPejabatForm((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, nip: e.target.value } : x))
                        )
                      }
                      className={`mt-1 ${inputCls}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400">
                    Jabatan Resmi Tercetak di Surat
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canEditMaster}
                    value={pj.jabatanResmi}
                    onChange={(e) =>
                      setPejabatForm((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, jabatanResmi: e.target.value } : x
                        )
                      )
                    }
                    className={`mt-1 ${inputCls}`}
                  />
                </div>
              </div>
              );
            })}
          </div>

          {canEditMaster && (
            <button
              type="button"
              onClick={handleSavePejabat}
              disabled={saving}
              className="soft-pill px-6 py-3 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs shadow-[0_8px_20px_rgba(116,130,214,0.3)] cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan Pejabat TTD
            </button>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB DASAR SURAT PER BIDANG                                     */}
      {/* ============================================================== */}
      {subTab === 'dasar' && (
        <div style={{ borderTopColor: '#F6B744' }} className="soft-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-[#1E293B]">
                Daftar Dasar Surat Standar per Bidang
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cukup input satu kali — otomatis muncul pada setiap Surat Tugas berikutnya. Bisa ditambah atau dikurangi kapan saja.
              </p>
            </div>
            {canSwitchDasarBidang && (
              <div className="flex flex-wrap gap-1.5">
                {master.bidangList.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDasarBidangId(b.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      dasarBidangId === b.id
                        ? 'bg-[#4FB6F8] text-white'
                        : 'bg-[#F4F8FD] text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {b.singkatan}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {dasarItems.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className="mt-2.5 w-7 h-7 rounded-full bg-[#FFF7E6] text-[#C27803] font-extrabold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={item}
                  onChange={(e) =>
                    setDasarItems((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v))
                    )
                  }
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => handleSaveDasar(dasarItems.filter((_, i) => i !== idx))}
                  className="mt-2 p-2 rounded-full bg-[#F4F8FD] text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newDasar}
              onChange={(e) => setNewDasar(e.target.value)}
              placeholder="Tambah poin dasar surat baru (misal: DPA / Perda / Surat Undangan)..."
              className={`flex-1 ${inputCls}`}
            />
            <button
              type="button"
              onClick={() => {
                if (!newDasar.trim()) return;
                const next = [...dasarItems, newDasar.trim()];
                setNewDasar('');
                handleSaveDasar(next);
              }}
              className="soft-pill px-5 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Tambah &amp; Simpan
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveDasar(dasarItems)}
              className="soft-pill px-5 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB INSTANSI, PPK & BENDAHARA                                  */}
      {/* ============================================================== */}
      {subTab === 'instansi' && (
        <div className="space-y-4">
          {!canEditMaster && (
            <div className="p-4 rounded-2xl bg-[#EAF6FF] text-xs font-bold text-[#1C7ED6] flex items-center gap-2">
              <Lock className="w-4 h-4" /> Mode Lihat Saja — Pengaturan Kop Surat, PPK &amp; Bendahara dikelola oleh Admin Utama.
            </div>
          )}
          <div style={{ borderTopColor: '#53D3D1' }} className="soft-card p-6 rounded-3xl grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500">Nama Pemerintah Kabupaten</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.kabupaten}
                onChange={(e) => setInstansiForm({ ...instansiForm, kabupaten: e.target.value })}
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">Nama Dinas</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.dinas}
                onChange={(e) => setInstansiForm({ ...instansiForm, dinas: e.target.value })}
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">Alamat Kop Dinas Perhubungan</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.alamat}
                onChange={(e) => setInstansiForm({ ...instansiForm, alamat: e.target.value })}
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">Alamat Kop Sekretariat Daerah</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.alamatSetda}
                onChange={(e) => setInstansiForm({ ...instansiForm, alamatSetda: e.target.value })}
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">Kota Kedudukan (Tempat TTD)</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.kotaKedudukan}
                onChange={(e) =>
                  setInstansiForm({ ...instansiForm, kotaKedudukan: e.target.value })
                }
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">URL Aplikasi SRIKANDI</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.srikandiUrl}
                onChange={(e) => setInstansiForm({ ...instansiForm, srikandiUrl: e.target.value })}
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">
                Pejabat Penatausahaan Keuangan (PPK)
              </label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.ppkKeuangan?.nama || ''}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    ppkKeuangan: { ...instansiForm.ppkKeuangan, nama: e.target.value },
                  })
                }
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">
                NIP Pejabat Penatausahaan Keuangan
              </label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.ppkKeuangan?.nip || ''}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    ppkKeuangan: { ...instansiForm.ppkKeuangan, nip: e.target.value },
                  })
                }
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">Bendahara Pengeluaran</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.bendahara.nama}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    bendahara: { ...instansiForm.bendahara, nama: e.target.value },
                  })
                }
                className={`mt-1 ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500">NIP Bendahara Pengeluaran</label>
              <input
                type="text"
                disabled={!canEditMaster}
                value={instansiForm.bendahara.nip}
                onChange={(e) =>
                  setInstansiForm({
                    ...instansiForm,
                    bendahara: { ...instansiForm.bendahara, nip: e.target.value },
                  })
                }
                className={`mt-1 ${inputCls}`}
              />
            </div>
          </div>

          {/* PPTK per Bidang (untuk Nota Dinas & Absen/Tanda Terima Lembur) */}
          <div className="soft-card p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[#1E293B]">
                Pejabat Pelaksana Teknis Kegiatan (PPTK) per Bidang
              </h3>
              <p className="text-xs text-slate-400">
                Digunakan otomatis sebagai penandatangan pada Nota Dinas Pencairan &amp; Laporan Lembur.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {master.bidangList.map((b) => {
                const cur = instansiForm.pptk?.[b.id] || {
                  nama: '',
                  nip: '',
                  jabatan: b.id === 'sekretariat' ? 'Sekretaris' : `PPTK ${b.nama}`,
                  pangkat: '',
                };
                const patchPptk = (patch: Partial<typeof cur>) =>
                  setInstansiForm({
                    ...instansiForm,
                    pptk: {
                      ...instansiForm.pptk,
                      [b.id]: { ...cur, ...patch },
                    },
                  });
                const t = getBidangCardTheme(b.id);
                return (
                  <div
                    key={b.id}
                    style={{
                      background: t.tint,
                      borderColor: t.border,
                      borderTopColor: t.list,
                      borderLeftColor: t.list,
                    }}
                    className="p-4 rounded-2xl border-[1.5px] border-t-4 border-l-4 space-y-2.5"
                  >
                    <div className="font-extrabold text-xs" style={{ color: t.pillText }}>
                      {b.nama} {b.id === 'sekretariat' ? '(PPTK: Sekretaris)' : ''}
                    </div>
                    <input
                      type="text"
                      disabled={!canEditMaster}
                      value={cur.jabatan || ''}
                      onChange={(e) => patchPptk({ jabatan: e.target.value })}
                      placeholder={b.id === 'sekretariat' ? 'Jabatan PPTK (misal: Sekretaris)' : `Jabatan PPTK ${b.nama}`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      disabled={!canEditMaster}
                      value={cur.nama}
                      onChange={(e) => patchPptk({ nama: e.target.value })}
                      placeholder="Nama Lengkap PPTK"
                      className={inputCls}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        disabled={!canEditMaster}
                        value={cur.pangkat || ''}
                        onChange={(e) => patchPptk({ pangkat: e.target.value })}
                        placeholder="Pangkat / Golongan"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        disabled={!canEditMaster}
                        value={cur.nip}
                        onChange={(e) => patchPptk({ nip: e.target.value })}
                        placeholder="NIP PPTK"
                        className={inputCls}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {canEditMaster && (
            <button
              type="button"
              onClick={handleSaveInstansi}
              disabled={saving}
              className="soft-pill px-6 py-3 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_8px_20px_rgba(79,182,248,0.3)] cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Pengaturan Instansi
            </button>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB AKUN & PASSWORD PER BAGIAN (TERSIMPAN DI SPREADSHEET)      */}
      {/* ============================================================== */}
      {subTab === 'akun' && isSuperAdmin && (
        <div className="space-y-5">
          <div style={{ borderTopColor: '#E85D75' }} className="soft-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-[#E85D75] flex items-center justify-center shrink-0">
                  <KeyRound className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      Username &amp; Password Tiap Bagian (Tersimpan di Google Spreadsheet)
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                      SHEET: Akun_Pengguna
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Ubah username atau password untuk <strong>Admin Utama, Sekretariat, Bidang Lalu Lintas, Bidang Angkutan, dan Bidang TSPK</strong> di bawah ini — otomatis tersimpan ke sheet{' '}
                    <code>Akun_Pengguna</code> di Google Spreadsheet Anda! Anda juga bisa mengedit password langsung dari Google Spreadsheet dan perubahan langsung aktif saat login.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingUsers}
                onClick={handleSaveUserAccounts}
                className="soft-pill px-5 py-2.5 rounded-full bg-[#E85D75] hover:bg-[#D44660] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingUsers ? 'Menyimpan...' : 'Simpan & Sinkron ke Spreadsheet'}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-600 font-extrabold border-b-2 border-[#C5D8EC]">
                    <th className="py-2.5 pr-2">Bagian / Nama Akun</th>
                    <th className="py-2.5 px-2 w-36">Hak Akses</th>
                    <th className="py-2.5 px-2 w-48">Username Login</th>
                    <th className="py-2.5 px-2 w-56">Password</th>
                    <th className="py-2.5 px-2 w-32">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {userAccounts.map((acc, idx) => {
                    const isVisible = Boolean(showPasswords[acc.id]);
                    const roleLabel =
                      acc.role === 'super_admin'
                        ? 'Admin Utama'
                        : acc.role === 'admin_sekretariat'
                          ? 'Koordinator'
                          : 'Bidang';
                    return (
                      <tr key={acc.id}>
                        <td className="py-2.5 pr-2">
                          <input
                            type="text"
                            value={acc.nama}
                            onChange={(e) =>
                              setUserAccounts((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, nama: e.target.value } : x))
                              )
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#EFF5FC] border border-[#B4CCE6] focus:bg-white font-bold text-[#0F172A]"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                              acc.role === 'super_admin'
                                ? 'bg-[#0B2A4A] text-white'
                                : acc.role === 'admin_sekretariat'
                                  ? 'bg-[#EAF6FF] text-[#1C7ED6]'
                                  : 'bg-[#F0F2FD] text-[#5260B8]'
                            }`}
                          >
                            {roleLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={acc.username}
                            onChange={(e) =>
                              setUserAccounts((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, username: e.target.value } : x
                                )
                              )
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#EFF5FC] border border-[#B4CCE6] focus:bg-white font-mono font-bold text-[#0F172A]"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="relative">
                            <input
                              type={isVisible ? 'text' : 'password'}
                              value={acc.password}
                              onChange={(e) =>
                                setUserAccounts((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, password: e.target.value } : x
                                  )
                                )
                              }
                              className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#EFF5FC] border border-[#B4CCE6] focus:bg-white font-mono font-bold text-[#0F172A]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowPasswords((prev) => ({
                                  ...prev,
                                  [acc.id]: !prev[acc.id],
                                }))
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0F172A] cursor-pointer"
                              title={isVisible ? 'Sembunyikan' : 'Tampilkan'}
                            >
                              {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          {acc.role === 'super_admin' ? (
                            <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                              Selalu Aktif
                            </span>
                          ) : (
                            <select
                              value={acc.status || 'Aktif'}
                              onChange={(e) =>
                                setUserAccounts((prev) =>
                                  prev.map((x, i) =>
                                    i === idx
                                      ? {
                                          ...x,
                                          status: e.target.value as 'Aktif' | 'Nonaktif',
                                        }
                                      : x
                                  )
                                )
                              }
                              className={`w-full px-2.5 py-2 rounded-xl border font-bold text-xs ${
                                acc.status === 'Nonaktif'
                                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                                  : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              }`}
                            >
                              <option value="Aktif">Aktif</option>
                              <option value="Nonaktif">Nonaktif</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB CLOUD GOOGLE — BACKUP GOOGLE SPREADSHEET & GOOGLE DRIVE    */}
      {/* ============================================================== */}
      {subTab === 'cloud' && (
        <div className="space-y-5">
          {/* Status Card */}
          <div
            style={{ borderTopColor: cloudStatus?.connected ? '#16A34A' : '#F6B744' }}
            className="soft-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    cloudStatus?.connected
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  <Cloud className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      Penyimpanan Permanen: Google Spreadsheet &amp; Google Drive
                    </h3>
                    <span
                      className={`px-3 py-0.5 rounded-full text-[11px] font-extrabold ${
                        cloudStatus?.connected
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {cloudStatus?.connected
                        ? '● TERHUBUNG & AKTIF'
                        : '● BELUM TERHUBUNG (MODE LOKAL)'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Seluruh data <strong>SPPD, Laporan Lembur, Nota Dinas, General Data Pegawai, DPA SIPD, Pejabat TTD &amp; Dasar Surat</strong> tersimpan otomatis di <strong>Google Spreadsheet</strong>, dan seluruh <strong>Foto Kegiatan SPPD &amp; Lembur</strong> tersimpan otomatis di folder <strong>Google Drive</strong> (rapi per Tahun / Bidang / Kategori) — aman untuk 5–10+ tahun &amp; sinkron di semua komputer kantor!
                  </p>
                </div>
              </div>

              {cloudStatus?.connected && (
                <div className="flex flex-wrap gap-2">
                  {cloudStatus.spreadsheetUrl && (
                    <a
                      href={cloudStatus.spreadsheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="soft-pill px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Buka Google Sheets{' '}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {cloudStatus.folderUrl && (
                    <a
                      href={cloudStatus.folderUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="soft-pill px-4 py-2 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs flex items-center gap-1.5"
                    >
                      <HardDrive className="w-3.5 h-3.5" /> Buka Folder Foto Drive{' '}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {cloudStatus?.lastSyncedAt && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-2xl inline-block">
                Sinkronisasi terakhir: {new Date(cloudStatus.lastSyncedAt).toLocaleString('id-ID')}
                {cloudStatus.source === 'env'
                  ? ' • Sumber: Vercel Environment Variables (Aktif di semua komputer!)'
                  : ' • Sumber: Konfigurasi Browser Admin'}
              </div>
            )}

            {cloudStatus?.lastSyncError && (
              <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 px-4 py-2.5 rounded-2xl">
                Peringatan sinkronisasi terakhir: {cloudStatus.lastSyncError}
              </div>
            )}
          </div>

          {canEditMaster ? (
            <>
              {/* Connection Form */}
              <form
                onSubmit={handleSaveCloudConfig}
                style={{ borderTopColor: '#4FB6F8' }}
                className="soft-card rounded-3xl p-6 space-y-4"
              >
                <div className="font-extrabold text-base text-[#1E293B]">
                  1. Hubungkan Web App Google Apps Script
                </div>
                <div className="grid sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8">
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      URL Web App Google Apps Script (berakhiran <code>/exec</code>)
                    </label>
                    <input
                      type="url"
                      value={cloudScriptUrl}
                      onChange={(e) => setCloudScriptUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Secret Token (harus sama dengan di Code.gs)
                    </label>
                    <input
                      type="text"
                      value={cloudToken}
                      onChange={(e) => setCloudToken(e.target.value)}
                      placeholder="SIJALAN-DISHUB-LAMSEL-2026"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={cloudBusy}
                    className="soft-pill px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {cloudBusy ? 'Menguji Koneksi...' : 'Simpan & Uji Koneksi'}
                  </button>

                  {cloudStatus?.connected && (
                    <>
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={() => handleCloudSync('push')}
                        className="soft-pill px-5 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Upload className="w-4 h-4" /> Backup Semua Data ke Sheets (Push)
                      </button>
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={() => handleCloudSync('pull')}
                        className="soft-pill px-5 py-2.5 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className="w-4 h-4" /> Tarik Data dari Sheets (Pull)
                      </button>
                    </>
                  )}
                </div>
              </form>

              {/* Step-by-step Setup Guide + 1-Click Copy Code.gs */}
              <div
                style={{ borderTopColor: '#0F8B8D' }}
                className="soft-card rounded-3xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      2. Panduan Setup Google Spreadsheet &amp; Google Drive (Cukup 3 Menit!)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      100% gratis memakai akun Google Dinas / pribadi Anda — data &amp; foto 100% berada di Google Drive milik Anda sendiri.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCopyGasCode}
                      className="soft-pill px-4 py-2 rounded-full bg-[#0F8B8D] hover:bg-[#0B7375] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedGas ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedGas ? 'Code.gs Tersalin!' : 'Salin Code.gs'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySetupCode}
                      className="soft-pill px-4 py-2 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSetup ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedSetup ? 'Setup.gs Tersalin!' : 'Salin Setup.gs'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadGasCode}
                      className="soft-pill px-4 py-2 rounded-full bg-[#EFF5FC] hover:bg-[#EAF6FF] text-[#1C7ED6] border border-[#B4CCE6] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Unduh Code.gs
                    </button>
                  </div>
                </div>

                <ol className="space-y-2.5 text-xs sm:text-[13px] text-slate-700 font-medium list-decimal pl-5">
                  <li>
                    Buka <strong>Google Drive</strong> → buat 1 <strong>Google Spreadsheet</strong> baru (beri nama misal:{' '}
                    <code>Database SI-JALAN Dishub Lamsel</code>).
                  </li>
                  <li>
                    Di dalam Spreadsheet tersebut, klik menu <strong>Ekstensi (Extensions) → Apps Script</strong>.
                  </li>
                  <li>
                    Hapus kode bawaan, klik tombol <strong>Salin Kode Code.gs</strong> di atas lalu <strong>Tempel (Ctrl+V)</strong> dan klik ikon <strong>Simpan</strong>.
                  </li>
                  <li>
                    Klik <strong>Terapkan (Deploy) → Deployment baru (New deployment)</strong> → pilih jenis{' '}
                    <strong>Aplikasi web (Web app)</strong>:
                    <ul className="list-disc pl-5 mt-1 space-y-0.5 text-slate-600">
                      <li>
                        <em>Jalankan sebagai (Execute as)</em>: <strong>Saya (Me)</strong>
                      </li>
                      <li>
                        <em>Yang memiliki akses (Who has access)</em>: <strong>Siapa saja (Anyone)</strong>
                      </li>
                    </ul>
                    Klik <strong>Terapkan</strong>, izinkan akses Google Sheets &amp; Drive, lalu salin <strong>URL Web App</strong> (yang berakhiran <code>/exec</code>).
                  </li>
                  <li>
                    Tempel URL tersebut pada kotak di atas lalu klik <strong>Simpan &amp; Uji Koneksi</strong>, kemudian klik <strong>Backup Semua Data ke Sheets (Push)</strong>.
                  </li>
                </ol>

                <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#B4CCE6] space-y-1.5">
                  <div className="font-extrabold text-xs text-[#0B2A4A]">
                    Agar Aktif Otomatis di Semua Komputer 4 Bidang (Rekomendasi):
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Setelah tes koneksi berhasil, masukkan 2 variabel ini ke{' '}
                    <strong>Vercel Project Settings → Environment Variables</strong> (atau kirimkan URL Web App-nya ke saya agar langsung saya pasangkan via Vercel CLI):
                  </p>
                  <div className="font-mono text-[11px] bg-white border border-[#C0D5EC] rounded-xl p-2.5 text-[#0F172A] space-y-1">
                    <div>
                      <strong>GOOGLE_APPS_SCRIPT_URL</strong> = {cloudScriptUrl || 'https://script.google.com/macros/s/.../exec'}
                    </div>
                    <div>
                      <strong>GOOGLE_APPS_SCRIPT_TOKEN</strong> = {cloudToken || 'SIJALAN-DISHUB-LAMSEL-2026'}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-2xl bg-[#EAF6FF] text-xs font-bold text-[#1C7ED6] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              Pengaturan koneksi Google Spreadsheet &amp; Google Drive dikelola oleh <strong>Admin Utama</strong> (@admin). Begitu Admin Utama menghubungkan, seluruh berkas &amp; foto bidang Anda otomatis tersimpan aman di Google Sheets &amp; Google Drive.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
