import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  UserPlus,
  Trash2,
  AlertTriangle,
  ExternalLink,
  Calendar,
  Clock,
  FileText,
  Wallet,
  Camera,
  CheckCircle2,
  Sparkles,
  Upload,
  Plus,
  BookOpen,
  Save,
  Search,
  ChevronDown,
  ChevronUp,
  X,
  MapPin,
  BedDouble,
} from 'lucide-react';
import type {
  BidangId,
  BusyScheduleEntry,
  FotoKegiatan,
  LaporanBagianTambahan,
  LaporanPesertaGroup,
  LaporanPoinPembahasan,
  MasterData,
  Pegawai,
  PenandatanganId,
  SrikandiStatus,
  SpjRecord,
  UserSession,
} from '../types';
import {
  formatHariTanggalID,
  formatRupiah,
  getTanggalLahirFromNip,
  hitungLamaHari,
  hitungTotalBiaya,
  sortPegawaiByHierarchy,
  terbilangRupiah,
  todayISO,
} from '../utils/format';
import { api, isSameEmployee } from '../utils/api';
import {
  PANGKAT_GOLONGAN_GROUPS,
  normalizePangkatOrPppk,
} from '../utils/docImport';
import {
  DAFTAR_TARIF_TUJUAN,
  TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH,
  deteksiTarifTujuan,
  loadCustomTarifTujuan,
  saveCustomTarifTujuan,
  type TarifTujuanItem,
} from '../utils/tarif';

interface SpjFormPageProps {
  user: UserSession;
  master: MasterData;
  initialSpj?: SpjRecord | null;
  initialDate?: string;
  onClose: () => void;
  onSaved: (spj: SpjRecord) => void;
  onMasterRefresh: () => void;
}

type FormStep = 'utama' | 'biaya' | 'laporan' | 'foto';
const STEP_ORDER: FormStep[] = ['utama', 'biaya', 'laporan', 'foto'];

async function compressImageToDataUrl(file: File, maxWidth = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid'));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SpjFormModal: React.FC<SpjFormPageProps> = ({
  user,
  master,
  initialSpj,
  initialDate,
  onClose,
  onSaved,
  onMasterRefresh,
}) => {
  const isEdit = Boolean(initialSpj);
  const isSuperAdmin = user.role === 'super_admin';

  const [activeTab, setActiveTab] = useState<FormStep>('utama');
  const [saving, setSaving] = useState(false);
  const [savingDasar, setSavingDasar] = useState(false);
  const [dasarSavedNotice, setDasarSavedNotice] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');

  // Core Form States
  const [bidangId, setBidangId] = useState<BidangId>(initialSpj?.bidangId || user.bidangId);
  const [selectedPegawai, setSelectedPegawai] = useState<Pegawai[]>(initialSpj?.pegawai || []);
  const [penandatanganId, setPenandatanganId] = useState<PenandatanganId>(
    initialSpj?.penandatanganId || 'kadishub'
  );
  const [srikandiStatus, setSrikandiStatus] = useState<SrikandiStatus>(
    initialSpj?.srikandiStatus || 'menunggu_pengajuan'
  );
  const [srikandiNomor, setSrikandiNomor] = useState(initialSpj?.srikandiNomor || '');

  // Dasar Surat per Bidang (auto-loaded from bidang's saved default!)
  const getSavedDasarForBidang = (bId: BidangId): string[] => {
    const saved = master.dasarSuratPerBidang?.[bId];
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [
      'Undang-Undang No. 22 Tahun 2009 tentang Lalu Lintas dan Angkutan Jalan;',
      'Peraturan Daerah Kabupaten Lampung Selatan Nomor 7 Tahun 2016 tentang Pembentukan dan Susunan Perangkat Daerah Kabupaten Lampung Selatan sebagaimana telah diubah dengan Peraturan Daerah Kabupaten Lampung Selatan Nomor 10 Tahun 2020;',
    ];
  };

  const [dasarSuratList, setDasarSuratList] = useState<string[]>(() => {
    if (initialSpj?.dasarSuratList && initialSpj.dasarSuratList.length > 0) {
      return [...initialSpj.dasarSuratList];
    }
    if (initialSpj?.dasarSurat) {
      return initialSpj.dasarSurat
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);
    }
    return getSavedDasarForBidang(initialSpj?.bidangId || user.bidangId);
  });
  const [newDasarInput, setNewDasarInput] = useState('');
  const [saveDasarAsDefault, setSaveDasarAsDefault] = useState(true);

  useEffect(() => {
    if (!isEdit) {
      setDasarSuratList(getSavedDasarForBidang(bidangId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bidangId]);

  const defaultStartDate = initialSpj?.tanggalBerangkat || initialDate || todayISO();
  const [tanggalSurat, setTanggalSurat] = useState(initialSpj?.tanggalSurat || defaultStartDate);
  const [tanggalBerangkat, setTanggalBerangkat] = useState(defaultStartDate);
  const [tanggalKembali, setTanggalKembali] = useState(
    initialSpj?.tanggalKembali || defaultStartDate
  );
  const [jamPelaksanaan, setJamPelaksanaan] = useState(
    initialSpj?.jamPelaksanaan || '08.00 WIB s/d Selesai'
  );
  const [peruntukan, setPeruntukan] = useState(initialSpj?.peruntukan || '');
  const [tempatBerangkat, setTempatBerangkat] = useState(
    initialSpj?.tempatBerangkat || master.instansi.kotaKedudukan || 'Kalianda'
  );
  const [tempatTujuan, setTempatTujuan] = useState(initialSpj?.tempatTujuan || '');
  const [alatAngkut, setAlatAngkut] = useState(
    initialSpj?.alatAngkut || 'Kendaraan Dinas Roda 4'
  );
  const [tingkatBiaya, setTingkatBiaya] = useState(initialSpj?.tingkatBiaya || 'Tingkat A');
  const [nomorST, setNomorST] = useState(initialSpj?.nomorST || '');
  const [nomorSPPD, setNomorSPPD] = useState(initialSpj?.nomorSPPD || '');
  const [kodeRekening, setKodeRekening] = useState(
    initialSpj?.kodeRekening ||
      master.bidangList.find((b) => b.id === (initialSpj?.bidangId || user.bidangId))
        ?.kodeRekening ||
      '2.15.01.2.06.09.5.1.02.04.01.0001'
  );

  // Quick-add custom employee
  const [quickNama, setQuickNama] = useState('');
  const [quickNip, setQuickNip] = useState('');
  const [quickPangkat, setQuickPangkat] = useState('PPPK');
  const [quickJabatan, setQuickJabatan] = useState('');
  const [quickTglLahir, setQuickTglLahir] = useState('');
  const [saveToMaster, setSaveToMaster] = useState(true);

  // Rincian Biaya States
  const lamaHari = hitungLamaHari(tanggalBerangkat, tanggalKembali);
  const [customTarifList, setCustomTarifList] = useState<TarifTujuanItem[]>(() =>
    loadCustomTarifTujuan()
  );
  const [showAddCustomTujuan, setShowAddCustomTujuan] = useState(false);
  const [customTujuanNama, setCustomTujuanNama] = useState('');
  const [customTujuanTarif, setCustomTujuanTarif] = useState<string>('');

  const [menginapLuarDaerah, setMenginapLuarDaerah] = useState<boolean>(() => {
    if (!initialSpj) return false;
    const det = deteksiTarifTujuan(initialSpj.tempatTujuan || '', false, loadCustomTarifTujuan());
    if (det.item?.id === 'menginap-luar-daerah') return true;
    return (
      initialSpj.rincianBiaya?.uangHarianPerOrang === TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH &&
      det.item?.kategori !== 'zona_2' &&
      det.matched
    );
  });
  const [tujuanDropdownOpen, setTujuanDropdownOpen] = useState(false);
  const tujuanDropdownRef = useRef<HTMLDivElement | null>(null);

  const [uangHarianPerOrang, setUangHarianPerOrang] = useState(() => {
    if (initialSpj?.rincianBiaya?.uangHarianPerOrang !== undefined) {
      return initialSpj.rincianBiaya.uangHarianPerOrang;
    }
    const det = deteksiTarifTujuan(initialSpj?.tempatTujuan || '', false, loadCustomTarifTujuan());
    return det.matched ? det.tarif : 0;
  });
  const [transportTotal, setTransportTotal] = useState(
    initialSpj?.rincianBiaya?.transportTotal ?? 0
  );
  const [penginapanPerMalam, setPenginapanPerMalam] = useState(
    initialSpj?.rincianBiaya?.penginapanPerMalam ?? 0
  );
  const [jumlahMalam, setJumlahMalam] = useState(
    initialSpj?.rincianBiaya?.jumlahMalam ?? Math.max(0, lamaHari - 1)
  );
  const [representasi, setRepresentasi] = useState(initialSpj?.rincianBiaya?.representasi ?? 0);
  const [pengeluaranRiil] = useState(initialSpj?.rincianBiaya?.pengeluaranRiil || []);

  // Laporan Hasil States (Rich & Expandable!)
  const [agendaLaporan, setAgendaLaporan] = useState(initialSpj?.laporanHasil?.agenda || '');
  const [instansiPenyelenggara, setInstansiPenyelenggara] = useState(
    initialSpj?.laporanHasil?.instansiPenyelenggara || ''
  );
  const [waktuSesiText, setWaktuSesiText] = useState(
    (initialSpj?.laporanHasil?.waktuSesi || []).join('\n')
  );
  const [tempatRapat, setTempatRapat] = useState(initialSpj?.laporanHasil?.tempatRapat || '');
  const [lokasiTinjauan, setLokasiTinjauan] = useState(
    initialSpj?.laporanHasil?.lokasiTinjauan || ''
  );
  const [pimpinanRapat, setPimpinanRapat] = useState(
    initialSpj?.laporanHasil?.pimpinanRapat || ''
  );
  const [pesertaHadir, setPesertaHadir] = useState<LaporanPesertaGroup[]>(
    initialSpj?.laporanHasil?.pesertaHadir || []
  );
  const [poinPembahasan, setPoinPembahasan] = useState<LaporanPoinPembahasan[]>(
    initialSpj?.laporanHasil?.poinPembahasan || []
  );
  const [bagianTambahan, setBagianTambahan] = useState<LaporanBagianTambahan[]>(
    initialSpj?.laporanHasil?.bagianTambahan || []
  );
  const [pendahuluan, setPendahuluan] = useState(initialSpj?.laporanHasil?.pendahuluan || '');
  const [hasilKegiatanText, setHasilKegiatanText] = useState(
    (initialSpj?.laporanHasil?.hasilKegiatan || []).join('\n')
  );
  const [kesimpulan, setKesimpulan] = useState(initialSpj?.laporanHasil?.kesimpulan || '');
  const [saran, setSaran] = useState(initialSpj?.laporanHasil?.saran || '');

  // Foto Kegiatan States
  const [fotoKegiatan, setFotoKegiatan] = useState<FotoKegiatan[]>(
    initialSpj?.fotoKegiatan || []
  );

  // Live employee search & vertical autocomplete dropdown
  const [pegawaiQuery, setPegawaiQuery] = useState('');
  const [pegawaiScope, setPegawaiScope] = useState<'all' | 'bidang'>('all');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showManualAdd, setShowManualAdd] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (ev: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(ev.target as Node)) {
        setDropdownOpen(false);
      }
      if (tujuanDropdownRef.current && !tujuanDropdownRef.current.contains(ev.target as Node)) {
        setTujuanDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allTarifTujuan = useMemo(
    () => [...DAFTAR_TARIF_TUJUAN, ...customTarifList],
    [customTarifList]
  );

  const hasilDeteksiTarif = useMemo(
    () => deteksiTarifTujuan(tempatTujuan, menginapLuarDaerah, customTarifList),
    [tempatTujuan, menginapLuarDaerah, customTarifList]
  );

  const filteredTarifTujuan = useMemo(() => {
    const q = tempatTujuan.trim().toLowerCase();
    if (!q) return allTarifTujuan;
    const matches = allTarifTujuan.filter(
      (t) =>
        t.nama.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        t.aliases.some((a) => a.includes(q))
    );
    return matches.length > 0 ? matches : allTarifTujuan;
  }, [tempatTujuan, allTarifTujuan]);

  const handleTempatTujuanInput = (val: string) => {
    setTempatTujuan(val);
    const det = deteksiTarifTujuan(val, menginapLuarDaerah, customTarifList);
    if (det.matched) {
      setUangHarianPerOrang(det.tarif);
    }
  };

  const handleSelectTarifTujuan = (item: TarifTujuanItem, preserveTujuanText = false) => {
    if (item.id === 'menginap-luar-daerah') {
      setMenginapLuarDaerah(true);
      setUangHarianPerOrang(TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH);
      if (!tempatTujuan.trim()) {
        setTempatTujuan('Luar Daerah (Menginap)');
      }
    } else {
      setMenginapLuarDaerah(false);
      if (!preserveTujuanText) {
        setTempatTujuan(item.nama);
      }
      setUangHarianPerOrang(item.tarif);
    }
    setShowAddCustomTujuan(false);
    setTujuanDropdownOpen(false);
  };

  const handleAddCustomTujuan = () => {
    const nama = customTujuanNama.trim();
    if (!nama) return;
    const tarifNum = Math.max(0, Number(String(customTujuanTarif).replace(/[^0-9]/g, '')) || 0);
    const newItem: TarifTujuanItem = {
      id: `custom-${Date.now()}-${nama.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      nama,
      label: nama,
      tarif: tarifNum,
      kategori: 'custom',
      keterangan: `Tujuan Tambahan — ${formatRupiah(tarifNum)}/hari`,
      aliases: [nama.toLowerCase()],
      isCustom: true,
    };
    const nextList = [
      ...customTarifList.filter((x) => x.nama.toLowerCase() !== nama.toLowerCase()),
      newItem,
    ];
    setCustomTarifList(nextList);
    saveCustomTarifTujuan(nextList);
    setMenginapLuarDaerah(false);
    setTempatTujuan(newItem.nama);
    setUangHarianPerOrang(newItem.tarif);
    setCustomTujuanNama('');
    setCustomTujuanTarif('');
    setShowAddCustomTujuan(false);
    setTujuanDropdownOpen(false);
  };

  const handleRemoveCustomTujuan = (id: string) => {
    const nextList = customTarifList.filter((x) => x.id !== id);
    setCustomTarifList(nextList);
    saveCustomTarifTujuan(nextList);
  };

  const handleToggleMenginapLuarDaerah = (checked: boolean) => {
    setMenginapLuarDaerah(checked);
    if (checked) {
      setUangHarianPerOrang(TARIF_UANG_HARIAN_MENGINAP_LUAR_DAERAH);
    } else {
      const det = deteksiTarifTujuan(tempatTujuan, false, customTarifList);
      if (det.matched) {
        setUangHarianPerOrang(det.tarif);
      }
    }
  };

  const moveSelectedPegawai = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selectedPegawai.length) return;
    setSelectedPegawai((prev) => {
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const availablePegawai = useMemo(() => {
    const q = pegawaiQuery.trim().toLowerCase();
    const filtered = master.pegawai.filter((p) => {
      if (pegawaiScope === 'bidang' && p.bidangId && p.bidangId !== bidangId) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.pangkat.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q)
      );
    });
    return sortPegawaiByHierarchy(filtered);
  }, [master.pegawai, pegawaiScope, bidangId, pegawaiQuery]);

  const biayaPreview = useMemo(() => {
    return hitungTotalBiaya({
      pegawai:
        selectedPegawai.length > 0
          ? selectedPegawai
          : [{ id: 'tmp', nama: 'Pegawai', nip: '-', pangkat: '-', jabatan: '-' }],
      tanggalBerangkat,
      tanggalKembali,
      rincianBiaya: {
        uangHarianPerOrang,
        jumlahHari: lamaHari,
        transportTotal,
        penginapanPerMalam,
        jumlahMalam,
        representasi,
        pengeluaranRiil,
      },
    });
  }, [
    selectedPegawai,
    tanggalBerangkat,
    tanggalKembali,
    uangHarianPerOrang,
    lamaHari,
    transportTotal,
    penginapanPerMalam,
    jumlahMalam,
    representasi,
    pengeluaranRiil,
  ]);

  // Cross-account daily schedule conflict prevention (max 1 trip per employee per day)
  const [busySchedule, setBusySchedule] = useState<BusyScheduleEntry[]>([]);

  useEffect(() => {
    let active = true;
    const endDate = tanggalKembali < tanggalBerangkat ? tanggalBerangkat : tanggalKembali;
    api
      .getBusySchedule(tanggalBerangkat, endDate, initialSpj?.id)
      .then((res) => {
        if (active) setBusySchedule(res.busy || []);
      })
      .catch(() => {
        if (active) setBusySchedule([]);
      });
    return () => {
      active = false;
    };
  }, [tanggalBerangkat, tanggalKembali, initialSpj?.id]);

  const getConflictForPegawai = (peg: Pick<Pegawai, 'nama' | 'nip'>): BusyScheduleEntry | null => {
    return (
      busySchedule.find((entry) =>
        isSameEmployee(peg, { nama: entry.pegawaiNama, nip: entry.pegawaiNip })
      ) || null
    );
  };

  const selectedConflicts = useMemo(() => {
    return selectedPegawai
      .map((p) => ({ pegawai: p, conflict: getConflictForPegawai(p) }))
      .filter((x): x is { pegawai: Pegawai; conflict: BusyScheduleEntry } => Boolean(x.conflict));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPegawai, busySchedule]);

  const toggleMasterPegawai = (peg: Pegawai) => {
    const exists = selectedPegawai.some(
      (p) => p.id === peg.id || p.nama.toLowerCase() === peg.nama.toLowerCase()
    );
    if (!exists) {
      const conflict = getConflictForPegawai(peg);
      if (conflict) {
        setError(
          `${peg.nama} tidak dapat dipilih karena sudah memiliki jadwal perjalanan dinas pada tanggal tersebut di ${conflict.bidangNama} (${conflict.peruntukan}).`
        );
        return;
      }
    }
    setError('');
    setSelectedPegawai((prev) => {
      const already = prev.some(
        (p) => p.id === peg.id || p.nama.toLowerCase() === peg.nama.toLowerCase()
      );
      if (already) {
        return prev.filter(
          (p) => p.id !== peg.id && p.nama.toLowerCase() !== peg.nama.toLowerCase()
        );
      }
      return sortPegawaiByHierarchy([...prev, peg]);
    });
  };

  const handleQuickAddPegawai = async () => {
    const nama = quickNama.trim();
    if (!nama) return;
    const conflict = getConflictForPegawai({ nama, nip: quickNip.trim() || '-' });
    if (conflict) {
      setError(
        `${nama} tidak dapat ditambahkan karena sudah terjadwal pada tanggal tersebut di ${conflict.bidangNama} (${conflict.peruntukan}).`
      );
      return;
    }
    setError('');
    let newPeg: Pegawai = {
      id: `custom-${Date.now()}`,
      nama,
      nip: quickNip.trim() || '-',
      pangkat: quickPangkat.trim() || '-',
      jabatan: quickJabatan.trim() || 'Pelaksana',
      tanggalLahir: quickTglLahir.trim() || '-',
      bidangId,
    };
    if (isSuperAdmin && saveToMaster) {
      try {
        const res = await api.addPegawai({
          nama: newPeg.nama,
          nip: newPeg.nip,
          pangkat: newPeg.pangkat,
          jabatan: newPeg.jabatan,
          tanggalLahir: newPeg.tanggalLahir,
          bidangId,
        });
        newPeg = res.pegawai;
        onMasterRefresh();
      } catch {
        // fallback keep local in SPJ
      }
    }
    setSelectedPegawai((prev) => sortPegawaiByHierarchy([...prev, newPeg]));
    setQuickNama('');
    setQuickNip('');
    setQuickPangkat('');
    setQuickJabatan('');
    setQuickTglLahir('');
  };

  const handleAddDasarSurat = async () => {
    const text = newDasarInput.trim();
    if (!text) return;
    const updated = [...dasarSuratList, text];
    setDasarSuratList(updated);
    setNewDasarInput('');
    if (saveDasarAsDefault) {
      setSavingDasar(true);
      try {
        await api.saveDasarSurat(bidangId, updated);
        onMasterRefresh();
        setDasarSavedNotice('Dasar surat tersimpan otomatis untuk surat berikutnya.');
        setTimeout(() => setDasarSavedNotice(''), 2500);
      } finally {
        setSavingDasar(false);
      }
    }
  };

  const handleRemoveDasarSurat = async (idx: number) => {
    const updated = dasarSuratList.filter((_, i) => i !== idx);
    setDasarSuratList(updated);
    if (saveDasarAsDefault) {
      setSavingDasar(true);
      try {
        await api.saveDasarSurat(bidangId, updated);
        onMasterRefresh();
      } finally {
        setSavingDasar(false);
      }
    }
  };

  const handleSaveDasarNow = async () => {
    const cleaned = dasarSuratList.map((d) => d.trim()).filter(Boolean);
    setDasarSuratList(cleaned);
    setSavingDasar(true);
    try {
      await api.saveDasarSurat(bidangId, cleaned);
      onMasterRefresh();
      setDasarSavedNotice('Daftar Dasar Surat tersimpan sebagai standar bidang!');
      setTimeout(() => setDasarSavedNotice(''), 2500);
    } finally {
      setSavingDasar(false);
    }
  };

  const handleGenerateLaporanOtomatis = () => {
    const tujuan = tempatTujuan.trim() || 'lokasi kegiatan';
    const maksud = peruntukan.trim() || 'pelaksanaan tugas dinas';
    const hariTgl = formatHariTanggalID(tanggalBerangkat);
    setAgendaLaporan(maksud);
    setInstansiPenyelenggara(tujuan);
    setWaktuSesiText(`${jamPelaksanaan} (Sesi Pelaksanaan Kegiatan)`);
    setTempatRapat(tujuan);
    setPimpinanRapat('Pimpinan Instansi / Rapat');
    if (pesertaHadir.length === 0) {
      setPesertaHadir([
        {
          kategori: 'Unsur Pemerintah Daerah:',
          daftar: [
            'Dinas Perhubungan Kabupaten Lampung Selatan',
            tujuan,
          ],
        },
      ]);
    }
    if (poinPembahasan.length === 0) {
      setPoinPembahasan([
        {
          judul: 'Pelaksanaan Kegiatan & Koordinasi Utama',
          uraian: `Kegiatan "${maksud}" di ${tujuan} telah dilaksanakan sesuai jadwal pada hari ${hariTgl} pukul ${jamPelaksanaan}.\n\nSeluruh agenda pembahasan dan koordinasi bersama pihak terkait berjalan lancar serta terarah.`,
        },
        {
          judul: 'Tindak Lanjut & Rekomendasi Teknis',
          uraian:
            'Diperlukan koordinasi berkelanjutan antar perangkat daerah terkait agar hasil kegiatan dapat segera diimplementasikan sesuai kewenangan masing-masing bidang.',
        },
      ]);
    }
    setPendahuluan(
      `Berdasarkan Surat Perintah Tugas yang diterbitkan, telah dilaksanakan perjalanan dinas pada hari ${hariTgl} pukul ${jamPelaksanaan} bertempat di ${tujuan} dalam rangka ${maksud}.`
    );
    setHasilKegiatanText(
      [
        `Kegiatan "${maksud}" di ${tujuan} telah dilaksanakan sesuai jadwal pada pukul ${jamPelaksanaan}.`,
        `Telah dilakukan koordinasi serta pengumpulan data dan dokumentasi bersama instansi terkait di lokasi kegiatan.`,
      ].join('\n')
    );
    setKesimpulan(
      `Pelaksanaan perjalanan dinas dalam rangka ${maksud} berjalan lancar, tertib, dan sesuai dengan tujuan yang ditetapkan.`
    );
    setSaran(
      `Hasil pelaksanaan kegiatan agar segera ditindaklanjuti dan dijadikan bahan evaluasi pada bidang terkait.`
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const uploaded: FotoKegiatan[] = [];
      const bidangObj = master.bidangList.find((b) => b.id === bidangId);
      const tahunFoto = String(tanggalBerangkat || tanggalSurat || '').slice(0, 4) || String(new Date().getFullYear());
      for (const file of Array.from(files)) {
        const compressed = await compressImageToDataUrl(file);
        const res = await api.uploadPhoto(compressed, {
          fileName: file.name,
          year: tahunFoto,
          bidangNama: bidangObj?.nama || user.bidangNama,
          kategori: 'SPPD',
        });
        uploaded.push({
          id: `foto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: peruntukan ? `Dokumentasi ${peruntukan.slice(0, 80)}` : 'Foto Kegiatan SPPD',
          lokasi: tempatTujuan || 'Lokasi Kegiatan',
          waktu: `${formatHariTanggalID(tanggalBerangkat)} (${jamPelaksanaan})`,
        });
      }
      setFotoKegiatan((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setError(err.message || 'Gagal mengunggah foto kegiatan.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let finalPegawai = [...selectedPegawai];
    if (quickNama.trim()) {
      finalPegawai.push({
        id: `custom-${Date.now()}`,
        nama: quickNama.trim(),
        nip: quickNip.trim() || '-',
        pangkat: quickPangkat.trim() || '-',
        jabatan: quickJabatan.trim() || 'Pelaksana',
        tanggalLahir: quickTglLahir.trim() || '-',
        bidangId,
      });
    }

    if (finalPegawai.length === 0) {
      setActiveTab('utama');
      setError('Masukkan minimal 1 nama pegawai yang ditugaskan.');
      return;
    }
    const submitConflicts = finalPegawai
      .map((p) => ({ p, c: getConflictForPegawai(p) }))
      .filter((x): x is { p: Pegawai; c: BusyScheduleEntry } => Boolean(x.c));
    if (submitConflicts.length > 0) {
      setActiveTab('utama');
      setError(
        `Jadwal pegawai bertabrakan (maksimal 1×/hari lintas semua akun): ${submitConflicts
          .map((x) => `${x.p.nama} — sudah terjadwal di ${x.c.bidangNama}`)
          .join('; ')}. Hapus pegawai yang bentrok atau ubah tanggal perjalanan.`
      );
      return;
    }
    if (!peruntukan.trim()) {
      setActiveTab('utama');
      setError('Isi peruntukan / maksud perjalanan dinas terlebih dahulu.');
      return;
    }

    const finalDasar = [
      ...dasarSuratList.map((d) => d.trim()).filter(Boolean),
      ...(newDasarInput.trim() ? [newDasarInput.trim()] : []),
    ];

    const hasilLines = hasilKegiatanText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const payload: Partial<SpjRecord> & { saveDasarAsDefault?: boolean } = {
      bidangId,
      nomorST: nomorST.trim(),
      nomorSPPD: nomorSPPD.trim(),
      tanggalSurat,
      penandatanganId,
      srikandiStatus: penandatanganId === 'bupati' ? srikandiStatus : 'tidak_perlu',
      srikandiNomor: penandatanganId === 'bupati' ? srikandiNomor.trim() : '',
      pegawai: finalPegawai,
      tanggalBerangkat,
      tanggalKembali: tanggalKembali < tanggalBerangkat ? tanggalBerangkat : tanggalKembali,
      jamPelaksanaan: jamPelaksanaan.trim() || '08.00 WIB s/d Selesai',
      peruntukan: peruntukan.trim(),
      tempatBerangkat: tempatBerangkat.trim() || master.instansi.kotaKedudukan || 'Kalianda',
      tempatTujuan: tempatTujuan.trim() || 'Sesuai Lokasi Kegiatan',
      alatAngkut: alatAngkut.trim() || 'Kendaraan Dinas Roda 4',
      tingkatBiaya: tingkatBiaya.trim() || 'Tingkat A',
      dasarSuratList: finalDasar,
      dasarSurat: finalDasar.join('\n'),
      saveDasarAsDefault,
      kodeRekening: kodeRekening.trim(),
      rincianBiaya: {
        uangHarianPerOrang: Number(uangHarianPerOrang) || 0,
        jumlahHari: lamaHari,
        transportTotal: Number(transportTotal) || 0,
        penginapanPerMalam: Number(penginapanPerMalam) || 0,
        jumlahMalam: Number(jumlahMalam) || 0,
        representasi: Number(representasi) || 0,
        pengeluaranRiil,
      },
      laporanHasil: {
        agenda: agendaLaporan.trim() || peruntukan.trim(),
        instansiPenyelenggara: instansiPenyelenggara.trim() || tempatTujuan.trim() || '-',
        waktuSesi: waktuSesiText
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
        tempatRapat: tempatRapat.trim() || tempatTujuan.trim(),
        lokasiTinjauan: lokasiTinjauan.trim(),
        pimpinanRapat: pimpinanRapat.trim() || '-',
        pesertaHadir: pesertaHadir
          .map((g) => ({
            kategori: g.kategori.trim(),
            daftar: g.daftar.map((d) => d.trim()).filter(Boolean),
          }))
          .filter((g) => g.kategori || g.daftar.length > 0),
        poinPembahasan: poinPembahasan
          .map((p) => ({ judul: p.judul.trim(), uraian: p.uraian.trim() }))
          .filter((p) => p.judul || p.uraian),
        bagianTambahan: bagianTambahan
          .map((b) => ({ judul: b.judul.trim(), isi: b.isi.trim() }))
          .filter((b) => b.judul || b.isi),
        pendahuluan:
          pendahuluan.trim() ||
          `Berdasarkan Surat Perintah Tugas, telah dilaksanakan perjalanan dinas dalam rangka ${peruntukan.trim()} pada hari ${formatHariTanggalID(tanggalBerangkat)}.`,
        hasilKegiatan:
          hasilLines.length > 0
            ? hasilLines
            : [
                `Kegiatan "${peruntukan.trim()}" telah dilaksanakan sesuai jadwal pada pukul ${jamPelaksanaan}.`,
                'Koordinasi dengan instansi/pihak terkait di lokasi kegiatan berjalan lancar.',
              ],
        kesimpulan:
          kesimpulan.trim() ||
          'Seluruh rangkaian perjalanan dinas berjalan tertib dan sesuai tujuan.',
        saran:
          saran.trim() ||
          'Hasil perjalanan dinas agar ditindaklanjuti sesuai kewenangan bidang.',
      },
      fotoKegiatan,
    };

    setSaving(true);
    try {
      const res =
        isEdit && initialSpj
          ? await api.updateSpj(initialSpj.id, payload)
          : await api.createSpj(payload);
      onMasterRefresh();
      onSaved(res.spj);
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan data SPJ.');
    } finally {
      setSaving(false);
    }
  };

  const isBupati = penandatanganId === 'bupati';
  const currentBidangName =
    master.bidangList.find((b) => b.id === bidangId)?.nama || user.bidangNama;
  const currentStepIdx = STEP_ORDER.indexOf(activeTab);

  const inputCls =
    'w-full px-4 py-3 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition';

  return (
    <div className="space-y-6 no-print">
      {/* Clean Page Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="soft-pill w-10 h-10 rounded-full bg-white shadow-sm border border-slate-100 text-slate-600 hover:text-[#4FB6F8] flex items-center justify-center cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-[#4FB6F8]">
              {isEdit ? 'Edit SPJ SPPD' : 'Buat SPJ SPPD Baru'} • {currentBidangName}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              Formulir Pembuatan SPJ Perjalanan Dinas
            </h2>
          </div>
        </div>

        {/* Circular-Icon Step Pills matching reference design */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'utama', label: '1. Surat Tugas & Dasar', icon: FileText, color: '#4FB6F8' },
            { id: 'biaya', label: '2. Rincian Biaya', icon: Wallet, color: '#F6B744' },
            { id: 'laporan', label: '3. Laporan Hasil', icon: Sparkles, color: '#53D3D1' },
            {
              id: 'foto',
              label: `4. Foto (${fotoKegiatan.length})`,
              icon: Camera,
              color: '#7482D6',
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as FormStep)}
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
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            {error}
          </div>
        )}

        {/* STEP 1: UTAMA */}
        {activeTab === 'utama' && (
          <div className="space-y-6">
            {isSuperAdmin && !isEdit && (
              <div className="soft-card rounded-3xl p-5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Pilih Bidang Pembuat SPJ (Khusus Admin Utama)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {master.bidangList.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBidangId(b.id);
                        setKodeRekening(b.kodeRekening);
                      }}
                      className={`soft-pill px-4 py-2.5 rounded-2xl text-xs font-bold cursor-pointer ${
                        bidangId === b.id
                          ? 'bg-[#4FB6F8] text-white shadow-[0_6px_16px_rgba(79,182,248,0.3)]'
                          : 'bg-[#F4F8FD] text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {b.nama}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 1. NAMA PEGAWAI */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EAF6FF] text-[#4FB6F8] font-extrabold text-sm flex items-center justify-center">
                    1
                  </span>
                  <div>
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      Nama Pegawai yang Ditugaskan
                    </h3>
                    <p className="text-xs text-slate-400">
                      Klik nama dari daftar {currentBidangName} atau ketik pegawai baru di bawah.{' '}
                      <span className="text-[#1C7ED6] font-semibold">
                        (Maks. 1× per hari lintas semua akun)
                      </span>
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF6FF] text-[#1C7ED6] text-xs font-bold">
                  Terpilih: {selectedPegawai.length} orang
                </span>
              </div>

              {/* 1. NAMA PEGAWAI — Vertical Autocomplete Dropdown List ke Bawah */}
              <div className="space-y-3" ref={dropdownRef}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 text-[#4FB6F8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={pegawaiQuery}
                      onFocus={() => setDropdownOpen(true)}
                      onChange={(e) => {
                        setPegawaiQuery(e.target.value);
                        setDropdownOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && dropdownOpen && availablePegawai.length > 0) {
                          e.preventDefault();
                          const firstAvailable = availablePegawai.find(
                            (p) => !getConflictForPegawai(p)
                          );
                          if (firstAvailable) {
                            toggleMasterPegawai(firstAvailable);
                            setPegawaiQuery('');
                          }
                        }
                      }}
                      placeholder="Ketik nama / NIP / jabatan pegawai untuk mencari, lalu klik nama..."
                      className="w-full pl-11 pr-20 py-3 rounded-2xl bg-[#F4F8FD] border-2 border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition"
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {pegawaiQuery && (
                        <button
                          type="button"
                          onClick={() => setPegawaiQuery('')}
                          className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                          title="Bersihkan pencarian"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDropdownOpen((v) => !v)}
                        className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-[#4FB6F8] cursor-pointer"
                        title={dropdownOpen ? 'Tutup daftar' : 'Tampilkan semua daftar nama'}
                      >
                        {dropdownOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Scope filter */}
                  <div className="flex items-center gap-1 bg-[#F4F8FD] p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => {
                        setPegawaiScope('all');
                        setDropdownOpen(true);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                        pegawaiScope === 'all'
                          ? 'bg-[#4FB6F8] text-white'
                          : 'text-slate-500 hover:text-[#1E293B]'
                      }`}
                    >
                      Semua ({master.pegawai.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPegawaiScope('bidang');
                        setDropdownOpen(true);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                        pegawaiScope === 'bidang'
                          ? 'bg-[#4FB6F8] text-white'
                          : 'text-slate-500 hover:text-[#1E293B]'
                      }`}
                    >
                      {currentBidangName}
                    </button>
                  </div>
                </div>

                {/* Vertical Dropdown List ke Bawah (muncul saat mengetik atau diklik) */}
                {dropdownOpen && (
                  <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_12px_32px_rgba(30,64,115,0.12)] overflow-hidden">
                    <div className="px-4 py-2 bg-[#F8FBFF] border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400">
                      <span>
                        {pegawaiQuery
                          ? `Hasil pencarian "${pegawaiQuery}" (${availablePegawai.length} ditemukan)`
                          : `Daftar Pegawai (${availablePegawai.length}) — Klik nama untuk memilih`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        className="text-[#4FB6F8] hover:underline cursor-pointer"
                      >
                        Selesai
                      </button>
                    </div>

                    {availablePegawai.length > 0 ? (
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                        {availablePegawai.map((p) => {
                          const checked = selectedPegawai.some(
                            (sp) =>
                              sp.id === p.id || sp.nama.toLowerCase() === p.nama.toLowerCase()
                          );
                          const conflict = getConflictForPegawai(p);
                          const isBlocked = Boolean(conflict) && !checked;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={isBlocked}
                              onClick={() => {
                                toggleMasterPegawai(p);
                                if (!checked && !conflict) setPegawaiQuery('');
                              }}
                              title={
                                conflict
                                  ? `Sudah terjadwal di ${conflict.bidangNama}: ${conflict.peruntukan}`
                                  : undefined
                              }
                              className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition ${
                                isBlocked
                                  ? 'bg-rose-50/60 text-slate-400 cursor-not-allowed'
                                  : checked
                                    ? 'bg-[#EAF6FF] text-[#0F172A] cursor-pointer'
                                    : 'bg-white hover:bg-[#F8FBFF] text-[#1E293B] cursor-pointer'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-xs sm:text-sm leading-snug truncate">
                                  {p.nama}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {p.jabatan}
                                  {p.pangkat && p.pangkat !== '-' ? ` • ${p.pangkat}` : ''}
                                  {p.nip && p.nip !== '-' ? ` • NIP. ${p.nip}` : ''}
                                </div>
                                {conflict && (
                                  <div className="text-[11px] font-semibold text-rose-600 truncate mt-0.5">
                                    Terjadwal di {conflict.bidangNama} ({conflict.tempatTujuan})
                                  </div>
                                )}
                              </div>
                              {isBlocked ? (
                                <span className="shrink-0 px-3 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> Sudah Ada Jadwal
                                </span>
                              ) : (
                                <span
                                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                                    checked
                                      ? 'bg-[#4FB6F8] text-white'
                                      : 'bg-[#F4F8FD] text-[#1C7ED6]'
                                  }`}
                                >
                                  {checked ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Terpilih
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3.5 h-3.5" /> Pilih
                                    </>
                                  )}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 text-center space-y-2">
                        <div className="text-xs text-slate-400">
                          Nama &ldquo;<strong>{pegawaiQuery}</strong>&rdquo; belum terdaftar di database pegawai.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickNama(pegawaiQuery);
                            setShowManualAdd(true);
                            setDropdownOpen(false);
                          }}
                          className="soft-pill inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#53D3D1] text-white font-bold text-xs cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Tambah &ldquo;{pegawaiQuery}&rdquo; secara manual
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Toggle Button for Manual Entry (keeps screen uncluttered!) */}
                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowManualAdd((v) => !v)}
                    className="text-xs font-bold text-[#4FB6F8] hover:text-[#1C7ED6] flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {showManualAdd
                      ? 'Sembunyikan Form Tambah Manual'
                      : '+ Pegawai belum ada di daftar? Tambah manual di sini'}
                  </button>
                </div>

                {showManualAdd && (
                  <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-slate-100 space-y-3">
                    <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-[#4FB6F8]" />
                      Tambah pegawai baru secara manual:
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                      <input
                        type="text"
                        value={quickNama}
                        onChange={(e) => setQuickNama(e.target.value)}
                        placeholder="Nama Lengkap & Gelar (Wajib)"
                        className="lg:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#4FB6F8] focus:outline-none text-sm font-semibold"
                      />
                      <input
                        type="text"
                        value={quickNip}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuickNip(val);
                          const autoTgl = getTanggalLahirFromNip(val);
                          if (autoTgl) setQuickTglLahir(autoTgl);
                        }}
                        placeholder="NIP (otomatis baca tgl lahir)"
                        className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#4FB6F8] focus:outline-none text-sm font-semibold"
                      />
                      <select
                        value={normalizePangkatOrPppk(quickPangkat)}
                        onChange={(e) => setQuickPangkat(e.target.value)}
                        className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#4FB6F8] focus:outline-none text-sm font-semibold cursor-pointer"
                      >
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
                      <input
                        type="text"
                        value={quickJabatan}
                        onChange={(e) => setQuickJabatan(e.target.value)}
                        placeholder="Jabatan"
                        className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-[#4FB6F8] focus:outline-none text-sm font-semibold"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={quickTglLahir}
                          onChange={(e) => setQuickTglLahir(e.target.value)}
                          placeholder="Tanggal Lahir (opsional, untuk Pengikut SPD)"
                          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium w-72"
                        />
                        {isSuperAdmin ? (
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={saveToMaster}
                              onChange={(e) => setSaveToMaster(e.target.checked)}
                              className="rounded accent-[#4FB6F8]"
                            />
                            Simpan ke daftar master pegawai {currentBidangName}
                          </label>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            Hanya untuk SPJ ini (Data Master Pegawai dikelola Admin Utama)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleQuickAddPegawai}
                        disabled={!quickNama.trim()}
                        className="soft-pill px-4 py-2 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" /> Tambah Pegawai
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Daftar Pegawai Terpilih (List Vertikal Rapi ke Bawah) */}
              {selectedPegawai.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Pegawai Masuk Surat Tugas ({selectedPegawai.length} orang — Otomatis Urut Pejabat &amp; Golongan Tertinggi):
                    </div>
                    {selectedPegawai.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPegawai((prev) => sortPegawaiByHierarchy(prev))}
                        className="text-[11px] font-bold text-[#4FB6F8] hover:underline cursor-pointer"
                      >
                        Urutkan Ulang Otomatis
                      </button>
                    )}
                  </div>
                  {selectedConflicts.length > 0 && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <strong>Jadwal Bentrok pada {formatHariTanggalID(tanggalBerangkat)}!</strong>{' '}
                        {selectedConflicts.map((x) => x.pegawai.nama).join(', ')} sudah terjadwal di
                        SPPD lain pada tanggal ini. Hapus nama yang bentrok atau ubah tanggal.
                      </div>
                    </div>
                  )}
                  <div className="rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden bg-[#F8FBFF]">
                    {selectedPegawai.map((p, idx) => {
                      const pegConflict = getConflictForPegawai(p);
                      return (
                      <div
                        key={`${p.id}-${idx}`}
                        className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                          pegConflict ? 'bg-rose-50/80' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full text-white font-extrabold text-[11px] flex items-center justify-center shrink-0 ${
                              pegConflict ? 'bg-rose-500' : 'bg-[#4FB6F8]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#1E293B] truncate">{p.nama}</span>
                              {pegConflict && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                  Bentrok • {pegConflict.bidangNama}
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  idx === 0
                                    ? 'bg-[#EAF6FF] text-[#1C7ED6]'
                                    : 'bg-white text-slate-500 border border-slate-200'
                                }`}
                              >
                                {idx === 0 ? 'Pelaksana Utama' : 'Pengikut'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              NIP. {p.nip} • {p.pangkat} • {p.jabatan}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {selectedPegawai.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSelectedPegawai(idx, -1)}
                                className="p-1 rounded-lg text-slate-400 hover:bg-white hover:text-[#1E293B] disabled:opacity-30 cursor-pointer"
                                title="Geser ke atas"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === selectedPegawai.length - 1}
                                onClick={() => moveSelectedPegawai(idx, 1)}
                                className="p-1 rounded-lg text-slate-400 hover:bg-white hover:text-[#1E293B] disabled:opacity-30 cursor-pointer"
                                title="Geser ke bawah"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPegawai((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                            title="Hapus dari Surat Tugas"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 2. DASAR SURAT (PERSISTENT PER BIDANG) */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF7E6] text-[#F6B744] font-extrabold text-sm flex items-center justify-center">
                    2
                  </span>
                  <div>
                    <h3 className="font-extrabold text-base text-[#1E293B]">
                      Dasar Surat ({currentBidangName})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Cukup 1× input, otomatis tersimpan untuk surat berikutnya. Bisa tambah atau kurangi kapan saja.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSaveDasarNow}
                  disabled={savingDasar}
                  className="soft-pill px-4 py-2 rounded-full bg-[#FFF7E6] hover:bg-[#F6B744] text-[#C27803] hover:text-white font-bold text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingDasar ? 'Menyimpan...' : 'Simpan Dasar Bidang'}
                </button>
              </div>

              {dasarSavedNotice && (
                <div className="px-4 py-2.5 rounded-2xl bg-[#EBFBF9] text-[#0F8B8D] text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> {dasarSavedNotice}
                </div>
              )}

              <div className="space-y-2.5">
                {dasarSuratList.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2.5 w-6 h-6 rounded-full bg-[#F4F8FD] text-slate-500 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <textarea
                      rows={2}
                      value={item}
                      onChange={(e) =>
                        setDasarSuratList((prev) =>
                          prev.map((val, i) => (i === idx ? e.target.value : val))
                        )
                      }
                      className="flex-1 px-4 py-2.5 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:outline-none text-sm font-medium text-[#1E293B]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDasarSurat(idx)}
                      className="mt-2 p-2 rounded-full bg-[#F4F8FD] text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer shrink-0"
                      title="Kurangi / Hapus Dasar Surat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <BookOpen className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                  <input
                    type="text"
                    value={newDasarInput}
                    onChange={(e) => setNewDasarInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDasarSurat();
                      }
                    }}
                    placeholder="Ketik poin dasar surat baru (misal: Undangan / DPA / Perda / Surat Masuk)..."
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:outline-none text-sm font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddDasarSurat}
                  disabled={!newDasarInput.trim()}
                  className="soft-pill px-5 py-3 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" /> Tambah Dasar
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveDasarAsDefault}
                  onChange={(e) => setSaveDasarAsDefault(e.target.checked)}
                  className="rounded accent-[#4FB6F8]"
                />
                Otomatis simpan daftar dasar surat ini untuk surat berikutnya di {currentBidangName}
              </label>
            </div>

            {/* 3. PENANDATANGAN SURAT TUGAS */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#F0F2FD] text-[#7482D6] font-extrabold text-sm flex items-center justify-center">
                  3
                </span>
                <div>
                  <h3 className="font-extrabold text-base text-[#1E293B]">
                    Pejabat Penandatangan Surat Tugas (ST)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Pilih pejabat penandatangan; Kop Surat &amp; alur SRIKANDI otomatis menyesuaikan.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {master.pejabatPenandatangan.map((pj) => {
                  const selected = penandatanganId === pj.id;
                  return (
                    <button
                      key={pj.id}
                      type="button"
                      onClick={() => setPenandatanganId(pj.id)}
                      className={`soft-pill text-left p-4 rounded-2xl border transition cursor-pointer ${
                        selected
                          ? pj.useSrikandi
                            ? 'bg-[#FFF7E6] border-[#F6B744] ring-4 ring-[#F6B744]/20'
                            : 'bg-[#4FB6F8] text-white border-[#4FB6F8] shadow-[0_10px_22px_rgba(79,182,248,0.3)]'
                          : 'bg-[#F4F8FD] text-[#1E293B] border-transparent hover:bg-[#EAF6FF]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm leading-snug">{pj.jabatanLabel}</div>
                        {pj.useSrikandi && (
                          <span className="shrink-0 bg-[#F6B744] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            SRIKANDI
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-xs mt-1.5 font-medium ${
                          selected && !pj.useSrikandi ? 'text-white/85' : 'text-slate-500'
                        }`}
                      >
                        {pj.nama}
                      </div>
                    </button>
                  );
                })}
              </div>

              {isBupati && (
                <div className="p-4 rounded-2xl bg-[#FFF8EB] border border-[#F6B744]/60 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-[#F6B744]/40 p-1 flex items-center justify-center shrink-0 shadow-xs">
                      <img
                        src="/logo-srikandi.png"
                        alt="Logo SRIKANDI"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-sm text-[#9A5B04]">
                        Penandatangan Bupati — Wajib Urus Surat Tugas ke Aplikasi SRIKANDI!
                      </div>
                      <p className="text-xs text-[#9A5B04]/85 mt-0.5 leading-relaxed">
                        Pengajuan nomor dan tanda tangan elektronik (TTE) Surat Tugas Bupati
                        dilakukan melalui <strong>Aplikasi SRIKANDI</strong>. Dokumen SPPD lainnya
                        tetap otomatis dibuat oleh SI-JALAN.
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-[#9A5B04] mb-1">
                        Status Pengajuan SRIKANDI
                      </label>
                      <select
                        value={srikandiStatus}
                        onChange={(e) => setSrikandiStatus(e.target.value as SrikandiStatus)}
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#F6B744]/50 text-xs font-bold text-[#1E293B]"
                      >
                        <option value="menunggu_pengajuan">Menunggu Pengajuan Srikandi</option>
                        <option value="diajukan">Sudah Diajukan di Srikandi</option>
                        <option value="selesai_tte">Sudah TTE Srikandi (Selesai)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#9A5B04] mb-1">
                        Nomor ST Srikandi (jika sudah terbit)
                      </label>
                      <input
                        type="text"
                        value={srikandiNomor}
                        onChange={(e) => setSrikandiNomor(e.target.value)}
                        placeholder="Opsional, isi setelah terbit"
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#F6B744]/50 text-xs font-semibold text-[#1E293B]"
                      />
                    </div>
                    <div className="flex items-end">
                      <a
                        href={master.instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
                        target="_blank"
                        rel="noreferrer"
                        className="soft-pill w-full py-2.5 px-4 rounded-full bg-[#F6B744] hover:bg-[#E5A32E] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        Buka Aplikasi SRIKANDI <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. HARI, TANGGAL & JAM + 5. PERUNTUKAN */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 soft-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EBFBF9] text-[#53D3D1] font-extrabold text-sm flex items-center justify-center">
                    4
                  </span>
                  <h3 className="font-extrabold text-base text-[#1E293B]">
                    Hari, Tanggal &amp; Jam ST
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#53D3D1]" /> Tgl Berangkat
                    </label>
                    <input
                      type="date"
                      required
                      value={tanggalBerangkat}
                      onChange={(e) => {
                        setTanggalBerangkat(e.target.value);
                        if (!tanggalKembali || tanggalKembali < e.target.value) {
                          setTanggalKembali(e.target.value);
                        }
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#53D3D1]" /> Tgl Kembali
                    </label>
                    <input
                      type="date"
                      required
                      min={tanggalBerangkat}
                      value={tanggalKembali}
                      onChange={(e) => setTanggalKembali(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#4FB6F8]" /> Jam Surat Tugas
                    </label>
                    <input
                      type="text"
                      required
                      value={jamPelaksanaan}
                      onChange={(e) => setJamPelaksanaan(e.target.value)}
                      placeholder="08.30 WIB s/d Selesai"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Tgl Ditetapkan ST
                    </label>
                    <input
                      type="date"
                      value={tanggalSurat}
                      onChange={(e) => setTanggalSurat(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="px-4 py-3 rounded-2xl bg-[#EBFBF9] flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0F8B8D]">
                    {formatHariTanggalID(tanggalBerangkat)}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-[#0F8B8D] font-extrabold">
                    {lamaHari} Hari
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 soft-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EAF6FF] text-[#4FB6F8] font-extrabold text-sm flex items-center justify-center">
                    5
                  </span>
                  <h3 className="font-extrabold text-base text-[#1E293B]">
                    Peruntukan &amp; Lokasi Perjalanan Dinas
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Peruntukan / Maksud Perjalanan Dinas (Wajib)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={peruntukan}
                    onChange={(e) => setPeruntukan(e.target.value)}
                    placeholder="Contoh: Rapat koordinasi terbaru terkait persiapan pembangunan PSEL Lampung Raya..."
                    className={inputCls}
                  />
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2 relative" ref={tujuanDropdownRef}>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#4FB6F8]" /> Lokasi / Tempat Tujuan
                      (Tarif Otomatis)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={tempatTujuan}
                        onFocus={() => setTujuanDropdownOpen(true)}
                        onChange={(e) => {
                          handleTempatTujuanInput(e.target.value);
                          setTujuanDropdownOpen(true);
                        }}
                        placeholder="Pilih 17 Kecamatan / Bandar Lampung atau ketik lokasi..."
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setTujuanDropdownOpen((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-[#4FB6F8] cursor-pointer"
                        title="Pilih dari daftar 17 Kecamatan & Luar Daerah"
                      >
                        {tujuanDropdownOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {tujuanDropdownOpen && (
                      <div className="absolute z-30 left-0 right-0 mt-1.5 rounded-2xl bg-white border border-slate-200 shadow-[0_14px_34px_rgba(30,64,115,0.14)] overflow-hidden">
                        <div className="px-3.5 py-2 bg-[#F4F8FD] border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                          <span>Standar Uang Harian (Klik untuk pilih)</span>
                          <button
                            type="button"
                            onClick={() => setTujuanDropdownOpen(false)}
                            className="text-[#4FB6F8] hover:underline cursor-pointer"
                          >
                            Tutup
                          </button>
                        </div>
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                          {filteredTarifTujuan.map((item) => {
                            const active =
                              (item.id === 'menginap-luar-daerah' && menginapLuarDaerah) ||
                              (!menginapLuarDaerah && hasilDeteksiTarif.item?.id === item.id);
                            return (
                              <div
                                key={item.id}
                                className={`w-full flex items-center justify-between gap-1 transition ${
                                  active ? 'bg-[#EAF6FF]' : 'hover:bg-[#F8FBFF]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleSelectTarifTujuan(item)}
                                  className="flex-1 min-w-0 text-left px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#1E293B] truncate flex items-center gap-1.5">
                                      <span className="truncate">{item.label}</span>
                                      {item.isCustom && (
                                        <span className="shrink-0 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#EAF6FF] text-[#1C7ED6]">
                                          Tambahan
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      {item.keterangan}
                                    </div>
                                  </div>
                                  <span
                                    className={`shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-full ${
                                      item.tarif === 0
                                        ? 'bg-slate-100 text-slate-500'
                                        : item.kategori === 'bandar_lampung'
                                          ? 'bg-[#FFF7E6] text-[#B4690E]'
                                          : item.kategori === 'menginap_luar_daerah'
                                            ? 'bg-[#F0F2FD] text-[#5562B8]'
                                            : item.kategori === 'custom'
                                              ? 'bg-[#EAF6FF] text-[#1C7ED6]'
                                              : 'bg-[#EBFBF9] text-[#0F8B8D]'
                                    }`}
                                  >
                                    {formatRupiah(item.tarif)}
                                  </span>
                                </button>
                                {item.isCustom && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveCustomTujuan(item.id);
                                    }}
                                    title="Hapus tujuan tambahan ini"
                                    className="mr-2 p-1.5 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Tambah Tujuan & Besaran Uang Baru */}
                        <div className="border-t border-slate-200 bg-[#F8FBFF] p-3">
                          {!showAddCustomTujuan ? (
                            <button
                              type="button"
                              onClick={() => {
                                const alreadyMatched = allTarifTujuan.some(
                                  (t) => t.nama.toLowerCase() === tempatTujuan.trim().toLowerCase()
                                );
                                if (!alreadyMatched && tempatTujuan.trim()) {
                                  setCustomTujuanNama(tempatTujuan.trim());
                                }
                                setShowAddCustomTujuan(true);
                              }}
                              className="w-full py-2.5 px-3.5 rounded-xl bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition"
                            >
                              <Plus className="w-4 h-4" /> Tambah Tujuan &amp; Besaran Uang
                            </button>
                          ) : (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-extrabold text-[#0B2A4A]">
                                  Tambah Tujuan &amp; Besaran Uang Baru
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setShowAddCustomTujuan(false)}
                                  className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={customTujuanNama}
                                  onChange={(e) => setCustomTujuanNama(e.target.value)}
                                  placeholder="Nama Tujuan (cth: Kota Metro / Jakarta)"
                                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#B8CFE7] focus:border-[#4FB6F8] focus:outline-none text-xs font-bold text-[#1E293B]"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  step={1000}
                                  value={customTujuanTarif}
                                  onChange={(e) => setCustomTujuanTarif(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddCustomTujuan();
                                    }
                                  }}
                                  placeholder="Besaran Uang (Rp / hari)"
                                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#B8CFE7] focus:border-[#4FB6F8] focus:outline-none text-xs font-bold text-[#1E293B]"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-slate-500">
                                  Tarif:{' '}
                                  <strong className="text-[#1C7ED6]">
                                    {formatRupiah(Number(customTujuanTarif) || 0)}/hari
                                  </strong>
                                </span>
                                <button
                                  type="button"
                                  disabled={!customTujuanNama.trim()}
                                  onClick={handleAddCustomTujuan}
                                  className="px-4 py-2 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-extrabold text-xs disabled:opacity-40 cursor-pointer flex items-center gap-1"
                                >
                                  <Save className="w-3.5 h-3.5" /> Simpan &amp; Pilih
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Alat Angkut / Nopol
                    </label>
                    <input
                      type="text"
                      value={alatAngkut}
                      onChange={(e) => setAlatAngkut(e.target.value)}
                      placeholder="BE 1249 DZ"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Tingkat Biaya
                    </label>
                    <select
                      value={tingkatBiaya}
                      onChange={(e) => setTingkatBiaya(e.target.value)}
                      className={inputCls}
                    >
                      <option value="Tingkat A">Tingkat A</option>
                      <option value="Tingkat B">Tingkat B</option>
                      <option value="Tingkat C">Tingkat C</option>
                    </select>
                  </div>
                </div>

                {/* Status Tarif Uang Harian Otomatis + Toggle Menginap Luar Daerah */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-[#F4F8FD] border border-slate-200/70">
                  <div className="flex items-center gap-2 text-xs min-w-0">
                    <Wallet className="w-4 h-4 text-[#4FB6F8] shrink-0" />
                    {hasilDeteksiTarif.matched ? (
                      <span className="font-bold text-[#1E293B]">
                        Uang Harian Otomatis:{' '}
                        <span className="text-[#1C7ED6]">
                          {formatRupiah(uangHarianPerOrang)}/hari
                        </span>{' '}
                        <span className="font-medium text-slate-500">
                          ({hasilDeteksiTarif.item?.tarif === 0
                            ? 'Kalianda — tidak diberikan uang harian'
                            : hasilDeteksiTarif.label})
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">
                        Uang harian saat ini:{' '}
                        <strong className="text-[#1E293B]">
                          {formatRupiah(uangHarianPerOrang)}/hari
                        </strong>{' '}
                        — pilih tujuan untuk isi tarif otomatis.
                      </span>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#5562B8] cursor-pointer shrink-0 hover:border-[#7482D6]">
                    <input
                      type="checkbox"
                      checked={menginapLuarDaerah}
                      onChange={(e) => handleToggleMenginapLuarDaerah(e.target.checked)}
                      className="rounded accent-[#7482D6]"
                    />
                    <BedDouble className="w-3.5 h-3.5" />
                    Menginap Luar Daerah (Rp 130.000/hari)
                  </label>
                </div>

                <details className="pt-1">
                  <summary className="text-xs font-bold text-[#4FB6F8] cursor-pointer select-none">
                    + Pengaturan Nomor ST, Nomor SPPD, Tempat Berangkat &amp; Akun (Opsional)
                  </summary>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor ST</label>
                      <input
                        type="text"
                        value={nomorST}
                        onChange={(e) => setNomorST(e.target.value)}
                        placeholder="00.1.2.3/          /IV.14/2026"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor SPPD</label>
                      <input
                        type="text"
                        value={nomorSPPD}
                        onChange={(e) => setNomorSPPD(e.target.value)}
                        placeholder="00.1.2.3/          /IV.14/2026"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Tempat Berangkat</label>
                      <input
                        type="text"
                        value={tempatBerangkat}
                        onChange={(e) => setTempatBerangkat(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Kode Rekening / Akun</label>
                      <input
                        type="text"
                        value={kodeRekening}
                        onChange={(e) => setKodeRekening(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: RINCIAN BIAYA */}
        {activeTab === 'biaya' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-[#F6B744] to-[#F0A422] text-white p-6 shadow-[0_12px_28px_rgba(246,183,68,0.25)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-white/85">
                  Estimasi Total SPPD ({biayaPreview.jumlahPegawai} orang × {lamaHari} hari)
                  {tempatTujuan ? ` • Tujuan: ${tempatTujuan}` : ''}
                </div>
                <div className="text-3xl font-extrabold mt-0.5">
                  {formatRupiah(biayaPreview.grandTotal)}
                </div>
                <div className="text-xs italic text-white/95 mt-1">
                  Terbilang: {terbilangRupiah(biayaPreview.grandTotal)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMenginapLuarDaerah(!menginapLuarDaerah)}
                  className={`soft-pill px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    menginapLuarDaerah
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-white text-[#1E293B] hover:bg-slate-50'
                  }`}
                >
                  <BedDouble className="w-3.5 h-3.5" />
                  {menginapLuarDaerah
                    ? 'Aktif: Menginap Luar Daerah (Rp 130.000)'
                    : 'Menginap Luar Daerah (Rp 130.000)'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectTarifTujuan(
                      DAFTAR_TARIF_TUJUAN.find((t) => t.id === 'bandar-lampung')!
                    )
                  }
                  className="soft-pill px-4 py-2 rounded-full bg-white text-[#1E293B] text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Bandar Lampung (Rp 380.000)
                </button>
              </div>
            </div>

            <div className="soft-card rounded-3xl p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold text-slate-500">
                    Uang Saku / Harian (Rp / Orang / Hari)
                  </label>
                  {hasilDeteksiTarif.matched && uangHarianPerOrang !== hasilDeteksiTarif.tarif && (
                    <button
                      type="button"
                      onClick={() => {
                        setUangHarianPerOrang(hasilDeteksiTarif.tarif);
                      }}
                      className="text-[11px] font-bold text-[#4FB6F8] hover:underline cursor-pointer"
                    >
                      Reset ({formatRupiah(hasilDeteksiTarif.tarif)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={uangHarianPerOrang}
                  onChange={(e) => {
                    setUangHarianPerOrang(Number(e.target.value));
                  }}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                  Biaya Transport / BBM Total (Rp — Opsional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={transportTotal}
                  onChange={(e) => setTransportTotal(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                  Uang Representasi (Rp / Hari — Opsional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={representasi}
                  onChange={(e) => setRepresentasi(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                  Biaya Penginapan (Rp / Orang / Malam)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={penginapanPerMalam}
                  onChange={(e) => setPenginapanPerMalam(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">
                  Jumlah Malam Penginapan
                </label>
                <input
                  type="number"
                  min={0}
                  value={jumlahMalam}
                  onChange={(e) => setJumlahMalam(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: LAPORAN HASIL LENGKAP & DINAMIS */}
        {activeTab === 'laporan' && (
          <div className="space-y-5">
            {/* Auto-fill banner */}
            <div className="soft-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-base text-[#1E293B]">
                  Susun Laporan Hasil Perjalanan Dinas Lengkap
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Anda dapat menambah Peserta Hadir, Poin Pembahasan bernomor, serta Bagian Tambahan (seperti Tinjauan Lapangan / Site Visit) sebanyak yang dibutuhkan.
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateLaporanOtomatis}
                className="soft-pill px-4 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Buat Draft Lengkap Otomatis
              </button>
            </div>

            {/* I. Informasi Pelaksanaan */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <h3 className="font-extrabold text-sm text-[#1E293B]">
                I. Informasi Pelaksanaan (Header Lampiran Laporan)
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Judul Agenda (kosongkan untuk menggunakan Peruntukan)
                  </label>
                  <input
                    type="text"
                    value={agendaLaporan}
                    onChange={(e) => setAgendaLaporan(e.target.value)}
                    placeholder="Contoh: Persiapan Pembangunan Fasilitas PSEL Lampung Raya"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Instansi Penyelenggara
                  </label>
                  <input
                    type="text"
                    value={instansiPenyelenggara}
                    onChange={(e) => setInstansiPenyelenggara(e.target.value)}
                    placeholder="Contoh: Dinas Lingkungan Hidup"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Pimpinan Rapat / Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={pimpinanRapat}
                    onChange={(e) => setPimpinanRapat(e.target.value)}
                    placeholder="Contoh: Kepala Dinas Lingkungan Hidup Prov Lampung"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Tempat Rapat / Kegiatan
                  </label>
                  <input
                    type="text"
                    value={tempatRapat}
                    onChange={(e) => setTempatRapat(e.target.value)}
                    placeholder="Contoh: Ruang Rapat Utama Dinas Lingkungan Hidup"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Lokasi Tinjauan Lapangan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={lokasiTinjauan}
                    onChange={(e) => setLokasiTinjauan(e.target.value)}
                    placeholder="Contoh: Calon Tapak PSEL & Akses Koridor TPA Regional"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Rincian Waktu Pelaksanaan / Sesi (1 baris = 1 sesi, opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={waktuSesiText}
                    onChange={(e) => setWaktuSesiText(e.target.value)}
                    placeholder={`09.00 – 12.00 WIB (Sesi Rapat Koordinasi)\n13.30 – 16.30 WIB (Sesi Tinjauan Lapangan)`}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* II. Peserta Hadir (Dynamic Groups) */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-sm text-[#1E293B]">
                    II. Peserta Hadir (Opsional — Bisa Tambah Beberapa Kelompok)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Contoh: &ldquo;Unsur Pemerintah Daerah:&rdquo; dan &ldquo;Mitra Kerja &amp; Pemangku Kepentingan Terkait:&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPesertaHadir((prev) => [
                      ...prev,
                      { kategori: 'Unsur Pemerintah Daerah:', daftar: [''] },
                    ])
                  }
                  className="soft-pill px-4 py-2 rounded-full bg-[#EAF6FF] text-[#1C7ED6] font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Kelompok Peserta
                </button>
              </div>

              {pesertaHadir.map((group, gIdx) => (
                <div key={gIdx} className="p-4 rounded-2xl bg-[#F8FBFF] border border-slate-100 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={group.kategori}
                      onChange={(e) =>
                        setPesertaHadir((prev) =>
                          prev.map((g, i) => (i === gIdx ? { ...g, kategori: e.target.value } : g))
                        )
                      }
                      placeholder="Judul kelompok (misal: Unsur Pemerintah Daerah:)"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPesertaHadir((prev) => prev.filter((_, i) => i !== gIdx))
                      }
                      className="p-2 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={group.daftar.join('\n')}
                    onChange={(e) =>
                      setPesertaHadir((prev) =>
                        prev.map((g, i) =>
                          i === gIdx ? { ...g, daftar: e.target.value.split('\n') } : g
                        )
                      )
                    }
                    placeholder="Tulis tiap instansi / peserta pada baris baru..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                  />
                </div>
              ))}
            </div>

            {/* III. Poin Pembahasan (Dynamic Numbered Topics with Multi-Paragraphs) */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-sm text-[#1E293B]">
                    III. Poin Pembahasan / Hasil Rapat (Bisa Tambah Poin Sebanyak Mungkin)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Tiap poin memiliki Judul (bernomor otomatis 1, 2, 3...) dan Uraian paragraf lengkap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPoinPembahasan((prev) => [...prev, { judul: '', uraian: '' }])
                  }
                  className="soft-pill px-4 py-2 rounded-full bg-[#4FB6F8] text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Poin Pembahasan
                </button>
              </div>

              {poinPembahasan.map((poin, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F8FBFF] border border-slate-100 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#4FB6F8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={poin.judul}
                      onChange={(e) =>
                        setPoinPembahasan((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, judul: e.target.value } : p))
                        )
                      }
                      placeholder="Judul Poin Pembahasan (misal: Kepastian Pasokan Bahan Baku...)"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPoinPembahasan((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-2 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={poin.uraian}
                    onChange={(e) =>
                      setPoinPembahasan((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, uraian: e.target.value } : p))
                      )
                    }
                    placeholder="Tulis uraian pembahasan lengkap (pisahkan paragraf baru dengan tombol Enter)..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium leading-relaxed"
                  />
                </div>
              ))}
            </div>

            {/* IV.+ Bagian Tambahan Laporan (Site Visit, Kesimpulan, Tindak Lanjut, dll) */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-sm text-[#1E293B]">
                    IV.+ Bagian Tambahan Laporan (Tinjauan Lapangan / Catatan / Rekomendasi)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Tambahkan bab baru (IV, V, VI...) untuk membuat laporan selengkap mungkin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBagianTambahan((prev) => [
                      ...prev,
                      { judul: 'Catatan Hasil Tinjauan Lapangan (Site Visit)', isi: '' },
                    ])
                  }
                  className="soft-pill px-4 py-2 rounded-full bg-[#7482D6] text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Bagian Laporan
                </button>
              </div>

              {bagianTambahan.map((bag, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F8FBFF] border border-slate-100 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={bag.judul}
                      onChange={(e) =>
                        setBagianTambahan((prev) =>
                          prev.map((b, i) => (i === idx ? { ...b, judul: e.target.value } : b))
                        )
                      }
                      placeholder="Judul Bagian (misal: Catatan Hasil Tinjauan Lapangan)"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setBagianTambahan((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-2 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={bag.isi}
                    onChange={(e) =>
                      setBagianTambahan((prev) =>
                        prev.map((b, i) => (i === idx ? { ...b, isi: e.target.value } : b))
                      )
                    }
                    placeholder="Tulis isi bagian ini secara lengkap (pisahkan paragraf dengan Enter)..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium leading-relaxed"
                  />
                </div>
              ))}

              {/* Simple fallback Kesimpulan & Saran */}
              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Kesimpulan Singkat (opsional jika belum ada bagian tambahan)
                  </label>
                  <textarea
                    rows={2}
                    value={kesimpulan}
                    onChange={(e) => setKesimpulan(e.target.value)}
                    placeholder="Kesimpulan kegiatan..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Saran / Tindak Lanjut (opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={saran}
                    onChange={(e) => setSaran(e.target.value)}
                    placeholder="Saran tindak lanjut..."
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: FOTO KEGIATAN */}
        {activeTab === 'foto' && (
          <div className="space-y-4">
            <label className="soft-card flex flex-col items-center justify-center p-10 rounded-3xl border-2 border-dashed border-[#4FB6F8]/50 hover:border-[#4FB6F8] bg-white cursor-pointer transition text-center">
              <div className="w-14 h-14 rounded-full bg-[#EAF6FF] text-[#4FB6F8] flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <div className="font-extrabold text-base text-[#1E293B]">
                {uploadingPhoto
                  ? 'Mengunggah & Mengoptimalkan Foto...'
                  : 'Klik untuk Pilih / Upload Foto Kegiatan SPPD'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Mendukung foto Timemark / JPG / PNG / WEBP — otomatis tertata 2 foto per halaman A4 saat dicetak!
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingPhoto}
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {fotoKegiatan.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {fotoKegiatan.map((foto, idx) => (
                  <div key={foto.id} className="soft-card p-3 rounded-3xl space-y-2">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100">
                      <img
                        src={foto.url}
                        alt={foto.caption}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFotoKegiatan((prev) => prev.filter((f) => f.id !== foto.id))
                        }
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={foto.caption}
                      onChange={(e) =>
                        setFotoKegiatan((prev) =>
                          prev.map((f, i) => (i === idx ? { ...f, caption: e.target.value } : f))
                        )
                      }
                      placeholder="Keterangan foto (opsional)"
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F8FD] text-xs font-medium"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Friendly Bottom Wizard Bar */}
        <div className="soft-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {currentStepIdx > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab(STEP_ORDER[currentStepIdx - 1])}
                className="soft-pill px-4 py-2.5 rounded-full bg-[#F4F8FD] hover:bg-slate-200/70 text-slate-600 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Sebelumnya
              </button>
            )}
            {currentStepIdx < STEP_ORDER.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveTab(STEP_ORDER[currentStepIdx + 1])}
                className="soft-pill px-4 py-2.5 rounded-full bg-[#EAF6FF] hover:bg-[#D5EEFF] text-[#1C7ED6] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                Lanjut Tahap Berikutnya <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-slate-500 hover:bg-slate-100 font-bold text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="soft-pill px-6 py-3 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs sm:text-sm shadow-[0_10px_24px_rgba(79,182,248,0.35)] cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving
                ? 'Menyimpan...'
                : isEdit
                  ? 'Simpan Perubahan SPJ'
                  : 'Simpan & Lihat 7 Berkas SPJ'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
