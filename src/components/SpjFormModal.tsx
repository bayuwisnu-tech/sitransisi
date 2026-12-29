import React, { useMemo, useState } from 'react';
import {
  X,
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
} from 'lucide-react';
import type {
  BidangId,
  FotoKegiatan,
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
  hitungLamaHari,
  hitungTotalBiaya,
  terbilangRupiah,
  todayISO,
} from '../utils/format';
import { api } from '../utils/api';

interface SpjFormModalProps {
  user: UserSession;
  master: MasterData;
  initialSpj?: SpjRecord | null;
  onClose: () => void;
  onSaved: (spj: SpjRecord) => void;
  onMasterRefresh: () => void;
}

async function compressImageToDataUrl(file: File, maxWidth = 1280): Promise<string> {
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SpjFormModal: React.FC<SpjFormModalProps> = ({
  user,
  master,
  initialSpj,
  onClose,
  onSaved,
  onMasterRefresh,
}) => {
  const isEdit = Boolean(initialSpj);
  const isAdmin = user.role === 'admin_sekretariat';

  const [activeTab, setActiveTab] = useState<'utama' | 'biaya' | 'laporan' | 'foto'>('utama');
  const [saving, setSaving] = useState(false);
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

  const [tanggalSurat, setTanggalSurat] = useState(initialSpj?.tanggalSurat || todayISO());
  const [tanggalBerangkat, setTanggalBerangkat] = useState(
    initialSpj?.tanggalBerangkat || todayISO()
  );
  const [tanggalKembali, setTanggalKembali] = useState(
    initialSpj?.tanggalKembali || initialSpj?.tanggalBerangkat || todayISO()
  );
  const [jamPelaksanaan, setJamPelaksanaan] = useState(
    initialSpj?.jamPelaksanaan || '08.00 WIB s.d. Selesai'
  );
  const [peruntukan, setPeruntukan] = useState(initialSpj?.peruntukan || '');
  const [tempatBerangkat, setTempatBerangkat] = useState(
    initialSpj?.tempatBerangkat || 'Kantor Dinas Perhubungan'
  );
  const [tempatTujuan, setTempatTujuan] = useState(initialSpj?.tempatTujuan || '');
  const [alatAngkut, setAlatAngkut] = useState(
    initialSpj?.alatAngkut || 'Kendaraan Dinas Roda 4'
  );
  const [nomorST, setNomorST] = useState(initialSpj?.nomorST || '');
  const [nomorSPPD, setNomorSPPD] = useState(initialSpj?.nomorSPPD || '');
  const [dasarSurat, setDasarSurat] = useState(initialSpj?.dasarSurat || '');
  const [kodeRekening, setKodeRekening] = useState(
    initialSpj?.kodeRekening ||
      master.bidangList.find((b) => b.id === (initialSpj?.bidangId || user.bidangId))
        ?.kodeRekening ||
      '5.1.02.04.01.0001'
  );

  // Quick-add custom employee state
  const [quickNama, setQuickNama] = useState('');
  const [quickNip, setQuickNip] = useState('');
  const [quickPangkat, setQuickPangkat] = useState('');
  const [quickJabatan, setQuickJabatan] = useState('');
  const [saveToMaster, setSaveToMaster] = useState(true);

  // Rincian Biaya States
  const lamaHari = hitungLamaHari(tanggalBerangkat, tanggalKembali);
  const [uangHarianPerOrang, setUangHarianPerOrang] = useState(
    initialSpj?.rincianBiaya?.uangHarianPerOrang ?? 150000
  );
  const [transportTotal, setTransportTotal] = useState(
    initialSpj?.rincianBiaya?.transportTotal ?? 100000
  );
  const [penginapanPerMalam, setPenginapanPerMalam] = useState(
    initialSpj?.rincianBiaya?.penginapanPerMalam ?? 0
  );
  const [jumlahMalam, setJumlahMalam] = useState(
    initialSpj?.rincianBiaya?.jumlahMalam ?? Math.max(0, lamaHari - 1)
  );
  const [representasi, setRepresentasi] = useState(initialSpj?.rincianBiaya?.representasi ?? 0);
  const [pengeluaranRiil, setPengeluaranRiil] = useState(
    initialSpj?.rincianBiaya?.pengeluaranRiil || [
      { uraian: 'Biaya BBM / Transport Lokal (PP)', jumlah: 100000 },
    ]
  );

  // Laporan Hasil States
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

  const availablePegawai = useMemo(() => {
    return master.pegawai.filter((p) => !isAdmin || p.bidangId === bidangId || !p.bidangId);
  }, [master.pegawai, isAdmin, bidangId]);

  const biayaPreview = useMemo(() => {
    return hitungTotalBiaya({
      pegawai: selectedPegawai.length > 0 ? selectedPegawai : [{ id: 'tmp', nama: 'Pegawai', nip: '-', pangkat: '-', jabatan: '-' }],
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

  const toggleMasterPegawai = (peg: Pegawai) => {
    setSelectedPegawai((prev) => {
      const exists = prev.some((p) => p.id === peg.id || p.nama.toLowerCase() === peg.nama.toLowerCase());
      if (exists) return prev.filter((p) => p.id !== peg.id && p.nama.toLowerCase() !== peg.nama.toLowerCase());
      return [...prev, peg];
    });
  };

  const handleQuickAddPegawai = async () => {
    const nama = quickNama.trim();
    if (!nama) return;
    let newPeg: Pegawai = {
      id: `custom-${Date.now()}`,
      nama,
      nip: quickNip.trim() || '-',
      pangkat: quickPangkat.trim() || '-',
      jabatan: quickJabatan.trim() || 'Staf Pelaksana',
      bidangId,
    };
    if (saveToMaster) {
      try {
        const res = await api.addPegawai({
          nama: newPeg.nama,
          nip: newPeg.nip,
          pangkat: newPeg.pangkat,
          jabatan: newPeg.jabatan,
          bidangId,
        });
        newPeg = res.pegawai;
        onMasterRefresh();
      } catch {
        // fallback keep local in SPJ
      }
    }
    setSelectedPegawai((prev) => [...prev, newPeg]);
    setQuickNama('');
    setQuickNip('');
    setQuickPangkat('');
    setQuickJabatan('');
  };

  const handleGenerateLaporanOtomatis = () => {
    const tujuan = tempatTujuan.trim() || 'lokasi kegiatan';
    const maksud = peruntukan.trim() || 'pelaksanaan tugas dinas';
    const hariTgl = formatHariTanggalID(tanggalBerangkat);
    setPendahuluan(
      `Berdasarkan Surat Tugas yang diterbitkan, telah dilaksanakan perjalanan dinas pada hari ${hariTgl} pukul ${jamPelaksanaan} bertempat di ${tujuan} dalam rangka ${maksud}.`
    );
    setHasilKegiatanText(
      [
        `Kegiatan "${maksud}" di ${tujuan} telah dilaksanakan sesuai jadwal pada pukul ${jamPelaksanaan}.`,
        `Telah dilakukan koordinasi dan pengumpulan data/dokumentasi bersama pihak terkait di lokasi kegiatan.`,
        `Seluruh sasaran dan agenda penugasan dapat diselesaikan dengan baik tanpa kendala berarti.`,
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
      for (const file of Array.from(files)) {
        const compressed = await compressImageToDataUrl(file);
        const res = await api.uploadPhoto(compressed);
        uploaded.push({
          id: `foto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: peruntukan
            ? `Dokumentasi ${peruntukan.slice(0, 80)}`
            : `Foto Kegiatan SPPD`,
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

    // Auto-include typed quickNama if user forgot to click "+ Tambah"
    let finalPegawai = [...selectedPegawai];
    if (quickNama.trim()) {
      finalPegawai.push({
        id: `custom-${Date.now()}`,
        nama: quickNama.trim(),
        nip: quickNip.trim() || '-',
        pangkat: quickPangkat.trim() || '-',
        jabatan: quickJabatan.trim() || 'Staf Pelaksana',
        bidangId,
      });
    }

    if (finalPegawai.length === 0) {
      setActiveTab('utama');
      setError('Masukkan minimal 1 nama pegawai yang ditugaskan.');
      return;
    }
    if (!peruntukan.trim()) {
      setActiveTab('utama');
      setError('Isi peruntukan / maksud perjalanan dinas terlebih dahulu.');
      return;
    }

    const hasilLines = hasilKegiatanText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const payload: Partial<SpjRecord> = {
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
      jamPelaksanaan: jamPelaksanaan.trim() || '08.00 WIB s.d. Selesai',
      peruntukan: peruntukan.trim(),
      tempatBerangkat: tempatBerangkat.trim() || 'Kantor Dinas Perhubungan',
      tempatTujuan: tempatTujuan.trim() || 'Sesuai Lokasi Kegiatan',
      alatAngkut: alatAngkut.trim() || 'Kendaraan Dinas Roda 4',
      dasarSurat: dasarSurat.trim(),
      kodeRekening: kodeRekening.trim(),
      rincianBiaya: {
        uangHarianPerOrang: Number(uangHarianPerOrang) || 0,
        jumlahHari: lamaHari,
        transportTotal: Number(transportTotal) || 0,
        penginapanPerMalam: Number(penginapanPerMalam) || 0,
        jumlahMalam: Number(jumlahMalam) || 0,
        representasi: Number(representasi) || 0,
        pengeluaranRiil: pengeluaranRiil.filter((r) => r.uraian.trim() || r.jumlah > 0),
      },
      laporanHasil: {
        pendahuluan:
          pendahuluan.trim() ||
          `Berdasarkan Surat Tugas, telah dilaksanakan perjalanan dinas dalam rangka ${peruntukan.trim()} pada hari ${formatHariTanggalID(tanggalBerangkat)}.`,
        hasilKegiatan:
          hasilLines.length > 0
            ? hasilLines
            : [
                `Kegiatan "${peruntukan.trim()}" telah dilaksanakan sesuai jadwal pada pukul ${jamPelaksanaan}.`,
                'Koordinasi dengan pihak terkait di lokasi kegiatan berjalan lancar.',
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
      const res = isEdit && initialSpj
        ? await api.updateSpj(initialSpj.id, payload)
        : await api.createSpj(payload);
      onSaved(res.spj);
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan data SPJ.');
    } finally {
      setSaving(false);
    }
  };

  const isBupati = penandatanganId === 'bupati';

  return (
    <div className="fixed inset-0 z-50 bg-[#1B2A4A]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-print">
      <div className="w-full max-w-4xl bg-[#FFFDF7] rounded-[2rem] border-[5px] border-[#1B2A4A] shadow-[0_14px_0_rgba(27,42,74,0.3)] my-auto max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 bg-[#FEF5D6] border-b-2 border-[#1B2A4A]/10 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#FFD147] text-[#1B2A4A] font-display font-bold text-xs px-3 py-1 rounded-full border-b-2 border-[#D9A300]">
                {isEdit ? 'EDIT SPJ SPPD' : 'BUAT SPJ SPPD BARU'}
              </span>
              <span className="text-xs font-bold text-[#1B2A4A]/60">
                Input 1x → 7 Dokumen Otomatis Siap Cetak
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1B2A4A] mt-1">
              Formulir Cepat SPJ Perjalanan Dinas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 hover:bg-[#FFE5DF] text-[#1B2A4A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Colorful Pill Tabs */}
        <div className="px-5 sm:px-7 pt-3 pb-2 bg-[#FFFDF7] border-b border-[#1B2A4A]/10 flex flex-wrap gap-2">
          {[
            { id: 'utama', label: '1. Data Surat Tugas (Utama)', icon: FileText, activeBg: 'bg-[#F26444] text-white border-[#B83D20]' },
            { id: 'biaya', label: '2. Rincian Biaya & Riil', icon: Wallet, activeBg: 'bg-[#FFD147] text-[#1B2A4A] border-[#D9A300]' },
            { id: 'laporan', label: '3. Laporan Hasil', icon: Sparkles, activeBg: 'bg-[#3AB879] text-white border-[#228B56]' },
            { id: 'foto', label: `4. Foto Kegiatan (${fotoKegiatan.length})`, icon: Camera, activeBg: 'bg-[#7378DF] text-white border-[#4D52B8]' },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`tactile-card px-3.5 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm border-b-4 flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? tab.activeBg
                    : 'bg-[#F4F2EA] text-[#1B2A4A]/70 border-[#DFDCD0] hover:bg-[#EAE7DC]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-[#FFE5DF] border-2 border-[#F26444] text-[#9E280E] text-sm font-bold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          )}

          {/* TAB 1: UTAMA */}
          {activeTab === 'utama' && (
            <div className="space-y-6">
              {isAdmin && !isEdit && (
                <div className="p-4 rounded-2xl bg-[#EEF7FF] border-2 border-[#1E5AA8]/25">
                  <label className="block text-xs font-extrabold uppercase text-[#1E5AA8] mb-2">
                    Pilih Bidang Pembuat SPJ (Hak Akses Sekretariat)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {master.bidangList.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setBidangId(b.id);
                          setKodeRekening(b.kodeRekening);
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                          bidangId === b.id
                            ? 'bg-[#1E5AA8] text-white border-[#1B2A4A]'
                            : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15'
                        }`}
                      >
                        {b.nama}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 1. NAMA PEGAWAI */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#FEF9EA] border-2 border-[#FFD147]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-display font-bold text-base text-[#1B2A4A] flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#FFD147] text-[#1B2A4A] text-xs flex items-center justify-center font-extrabold">
                      1
                    </span>
                    Masukkan Nama Pegawai yang Ditugaskan
                  </h3>
                  <span className="text-xs font-bold text-[#1B2A4A]/65">
                    Terpilih: {selectedPegawai.length} orang
                  </span>
                </div>

                {/* Pick from existing master pegawai */}
                {availablePegawai.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs font-bold text-[#1B2A4A]/65 mb-2">
                      Klik nama pegawai untuk memilih cepat:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availablePegawai.map((p) => {
                        const checked = selectedPegawai.some(
                          (sp) => sp.id === p.id || sp.nama.toLowerCase() === p.nama.toLowerCase()
                        );
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleMasterPegawai(p)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition cursor-pointer flex items-center gap-1.5 ${
                              checked
                                ? 'bg-[#1E5AA8] text-white border-[#1B2A4A]'
                                : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15 hover:border-[#1E5AA8]'
                            }`}
                          >
                            {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {p.nama}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quick manual input */}
                <div className="p-3.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/10 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1B2A4A]/70 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-[#F26444]" />
                    Atau ketik nama pegawai baru secara langsung:
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={quickNama}
                      onChange={(e) => setQuickNama(e.target.value)}
                      placeholder="Nama Lengkap & Gelar (Wajib)"
                      className="px-3.5 py-2 rounded-xl border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={quickNip}
                      onChange={(e) => setQuickNip(e.target.value)}
                      placeholder="NIP (opsional)"
                      className="px-3.5 py-2 rounded-xl border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={quickPangkat}
                      onChange={(e) => setQuickPangkat(e.target.value)}
                      placeholder="Pangkat / Golongan (opsional)"
                      className="px-3.5 py-2 rounded-xl border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={quickJabatan}
                      onChange={(e) => setQuickJabatan(e.target.value)}
                      placeholder="Jabatan (opsional)"
                      className="px-3.5 py-2 rounded-xl border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B2A4A]/75 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveToMaster}
                        onChange={(e) => setSaveToMaster(e.target.checked)}
                        className="rounded accent-[#3AB879]"
                      />
                      Simpan juga ke daftar master pegawai bidang
                    </label>
                    <button
                      type="button"
                      onClick={handleQuickAddPegawai}
                      disabled={!quickNama.trim()}
                      className="tactile-card px-4 py-1.5 rounded-xl bg-[#3AB879] text-white font-display font-bold text-xs border-b-3 border-[#228B56] disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Tambah Pegawai
                    </button>
                  </div>
                </div>

                {/* Selected Pegawai List */}
                {selectedPegawai.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {selectedPegawai.map((p, idx) => (
                      <div
                        key={`${p.id}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#1B2A4A]/15 text-xs"
                      >
                        <div>
                          <span className="font-extrabold text-[#1B2A4A]">
                            {idx + 1}. {p.nama}
                          </span>
                          <span className="text-[#1B2A4A]/65 ml-2">
                            NIP: {p.nip} • {p.pangkat} • {p.jabatan}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPegawai((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#F26444] hover:bg-[#FFE5DF] p-1 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. PENANDATANGAN SURAT TUGAS */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#F3F4FF] border-2 border-[#7378DF]">
                <h3 className="font-display font-bold text-base text-[#1B2A4A] flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-[#7378DF] text-white text-xs flex items-center justify-center font-extrabold">
                    2
                  </span>
                  Pilih Pejabat Penandatangan Surat Tugas (ST)
                </h3>

                <div className="grid sm:grid-cols-2 gap-3">
                  {master.pejabatPenandatangan.map((pj) => {
                    const selected = penandatanganId === pj.id;
                    return (
                      <button
                        key={pj.id}
                        type="button"
                        onClick={() => setPenandatanganId(pj.id)}
                        className={`tactile-card text-left p-3.5 rounded-2xl border-2 border-b-4 transition cursor-pointer ${
                          selected
                            ? pj.useSrikandi
                              ? 'bg-[#FFE5DF] border-[#F26444] ring-2 ring-[#F26444]/30'
                              : 'bg-[#1E5AA8] text-white border-[#123D78]'
                            : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/15 hover:border-[#7378DF]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-display font-bold text-sm leading-snug">
                            {pj.jabatanLabel}
                          </div>
                          {pj.useSrikandi && (
                            <span className="shrink-0 bg-[#F26444] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                              SRIKANDI
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-xs mt-1 font-semibold ${
                            selected && !pj.useSrikandi ? 'text-white/85' : 'text-[#1B2A4A]/70'
                          }`}
                        >
                          {pj.nama}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* SPECIAL ALERT WHEN BUPATI SELECTED -> APLIKASI SRIKANDI */}
                {isBupati && (
                  <div className="mt-4 p-4 rounded-2xl bg-[#FFF1EE] border-2 border-[#F26444] space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#F26444] text-white flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-display font-bold text-sm text-[#9E280E]">
                          Penandatangan Bupati — Wajib Urus Surat Tugas ke Aplikasi SRIKANDI!
                        </div>
                        <p className="text-xs text-[#7D2410] mt-1 leading-relaxed">
                          Karena Surat Tugas ditandatangani oleh <strong>Bupati</strong>, pengajuan nomor
                          dan tanda tangan elektronik (TTE) Surat Tugas dilakukan melalui{' '}
                          <strong>Aplikasi SRIKANDI</strong>. Dokumen pendukung SPPD lainnya tetap otomatis
                          dibuat oleh SITRANSISI.
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[11px] font-extrabold text-[#9E280E] mb-1">
                          Status Pengajuan SRIKANDI
                        </label>
                        <select
                          value={srikandiStatus}
                          onChange={(e) => setSrikandiStatus(e.target.value as SrikandiStatus)}
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#F26444]/40 text-xs font-bold text-[#1B2A4A]"
                        >
                          <option value="menunggu_pengajuan">Menunggu Pengajuan Srikandi</option>
                          <option value="diajukan">Sudah Diajukan di Srikandi</option>
                          <option value="selesai_tte">Sudah TTE Srikandi (Selesai)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-[#9E280E] mb-1">
                          Nomor ST Srikandi (jika sudah terbit)
                        </label>
                        <input
                          type="text"
                          value={srikandiNomor}
                          onChange={(e) => setSrikandiNomor(e.target.value)}
                          placeholder="Opsional, isi setelah terbit"
                          className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#F26444]/40 text-xs font-bold text-[#1B2A4A]"
                        />
                      </div>
                      <div className="flex items-end">
                        <a
                          href={master.instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
                          target="_blank"
                          rel="noreferrer"
                          className="tactile-card w-full py-2 px-3 rounded-xl bg-[#F26444] hover:bg-[#DC4E2E] text-white font-display font-bold text-xs border-b-3 border-[#B83D20] flex items-center justify-center gap-1.5"
                        >
                          Buka Aplikasi SRIKANDI
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. HARI, TANGGAL & JAM SURAT TUGAS */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#EEFAF4] border-2 border-[#3AB879]">
                <h3 className="font-display font-bold text-base text-[#1B2A4A] flex items-center gap-2 mb-3">
                  <span className="w-6 h-6 rounded-full bg-[#3AB879] text-white text-xs flex items-center justify-center font-extrabold">
                    3
                  </span>
                  Hari, Tanggal & Jam Surat Tugas
                </h3>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#3AB879]" /> Tanggal Berangkat / ST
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#3AB879]" /> Tanggal Kembali
                    </label>
                    <input
                      type="date"
                      required
                      min={tanggalBerangkat}
                      value={tanggalKembali}
                      onChange={(e) => setTanggalKembali(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#3AB879]" /> Jam Surat Tugas
                    </label>
                    <input
                      type="text"
                      required
                      value={jamPelaksanaan}
                      onChange={(e) => setJamPelaksanaan(e.target.value)}
                      placeholder="08.00 WIB s.d. Selesai"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                    />
                  </div>
                </div>

                {/* Auto-calculated Hari preview */}
                <div className="mt-3 px-4 py-2.5 rounded-2xl bg-white border border-[#3AB879]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#1B2A4A]/65">Hari & Tanggal Otomatis: </span>
                    <span className="font-extrabold text-[#1B2A4A]">
                      {formatHariTanggalID(tanggalBerangkat)}
                      {tanggalKembali > tanggalBerangkat
                        ? ` s.d. ${formatHariTanggalID(tanggalKembali)}`
                        : ''}
                    </span>
                  </div>
                  <span className="bg-[#3AB879] text-white font-display font-bold px-3 py-1 rounded-full">
                    Lama Perjalanan: {lamaHari} Hari
                  </span>
                </div>
              </div>

              {/* 4. PERUNTUKAN & LOKASI */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#EEF7FF] border-2 border-[#1E5AA8]/35 space-y-3">
                <h3 className="font-display font-bold text-base text-[#1B2A4A] flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1E5AA8] text-white text-xs flex items-center justify-center font-extrabold">
                    4
                  </span>
                  Peruntukan & Lokasi Perjalanan Dinas
                </h3>

                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Peruntukan / Maksud Perjalanan Dinas (Wajib)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={peruntukan}
                    onChange={(e) => setPeruntukan(e.target.value)}
                    placeholder="Contoh: Monitoring dan Evaluasi Simpang APILL serta Koordinasi Pengaturan Lalu Lintas..."
                    className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold focus:border-[#1E5AA8] focus:outline-none"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                      Tempat Tujuan
                    </label>
                    <input
                      type="text"
                      value={tempatTujuan}
                      onChange={(e) => setTempatTujuan(e.target.value)}
                      placeholder="Contoh: Terminal Induk / Dishub Provinsi"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                      Tempat Berangkat
                    </label>
                    <input
                      type="text"
                      value={tempatBerangkat}
                      onChange={(e) => setTempatBerangkat(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                      Alat Angkut
                    </label>
                    <input
                      type="text"
                      value={alatAngkut}
                      onChange={(e) => setAlatAngkut(e.target.value)}
                      placeholder="Kendaraan Dinas Roda 4"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Optional advanced numbers */}
                <details className="pt-1">
                  <summary className="text-xs font-bold text-[#1E5AA8] cursor-pointer select-none">
                    + Pengaturan Nomor ST, Nomor SPPD, Tanggal Ditetapkan & Dasar Surat (Opsional — Otomatis jika kosong)
                  </summary>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1B2A4A]/70 mb-1">Nomor ST (opsional)</label>
                      <input
                        type="text"
                        value={nomorST}
                        onChange={(e) => setNomorST(e.target.value)}
                        placeholder="Otomatis sesuai kode bidang"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1B2A4A]/70 mb-1">Nomor SPPD (opsional)</label>
                      <input
                        type="text"
                        value={nomorSPPD}
                        onChange={(e) => setNomorSPPD(e.target.value)}
                        placeholder="Otomatis sesuai kode bidang"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1B2A4A]/70 mb-1">Tanggal Surat Ditetapkan</label>
                      <input
                        type="date"
                        value={tanggalSurat}
                        onChange={(e) => setTanggalSurat(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1B2A4A]/70 mb-1">Kode Rekening / Mata Anggaran</label>
                      <input
                        type="text"
                        value={kodeRekening}
                        onChange={(e) => setKodeRekening(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#1B2A4A]/70 mb-1">Dasar Surat Tugas</label>
                      <input
                        type="text"
                        value={dasarSurat}
                        onChange={(e) => setDasarSurat(e.target.value)}
                        placeholder="Contoh: Undangan / Nota Dinas / DPA Dinas Perhubungan Tahun Anggaran 2026"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                  </div>
                </details>
              </div>
            </div>
          )}

          {/* TAB 2: RINCIAN BIAYA */}
          {activeTab === 'biaya' && (
            <div className="space-y-4">
              <div className="p-4 rounded-3xl bg-[#FEF9EA] border-2 border-[#FFD147] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1B2A4A]/65">
                    Estimasi Total SPPD ({biayaPreview.jumlahPegawai} pegawai × {lamaHari} hari)
                  </div>
                  <div className="font-display text-2xl font-bold text-[#1B2A4A]">
                    {formatRupiah(biayaPreview.grandTotal)}
                  </div>
                  <div className="text-xs italic font-semibold text-[#1E5AA8]">
                    Terbilang: {terbilangRupiah(biayaPreview.grandTotal)}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Uang Harian (Rp / Orang / Hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={uangHarianPerOrang}
                    onChange={(e) => setUangHarianPerOrang(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Biaya Transport / BBM Total (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={transportTotal}
                    onChange={(e) => setTransportTotal(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Biaya Penginapan (Rp / Orang / Malam)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={penginapanPerMalam}
                    onChange={(e) => setPenginapanPerMalam(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Jumlah Malam Penginapan
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={jumlahMalam}
                    onChange={(e) => setJumlahMalam(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Uang Representasi (Rp / Hari — Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={representasi}
                    onChange={(e) => setRepresentasi(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-bold"
                  />
                </div>
              </div>

              {/* Pengeluaran Riil untuk Lampiran SPPD */}
              <div className="p-4 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold text-[#1B2A4A]">
                    Daftar Pengeluaran Riil (untuk Lampiran SPPD)
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPengeluaranRiil((prev) => [...prev, { uraian: '', jumlah: 0 }])
                    }
                    className="text-xs font-bold text-[#1E5AA8] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Baris
                  </button>
                </div>
                {pengeluaranRiil.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={item.uraian}
                      onChange={(e) =>
                        setPengeluaranRiil((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, uraian: e.target.value } : it))
                        )
                      }
                      placeholder="Uraian pengeluaran riil (misal: BBM / Transport lokal)"
                      className="col-span-7 px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-semibold"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.jumlah}
                      onChange={(e) =>
                        setPengeluaranRiil((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, jumlah: Number(e.target.value) } : it
                          )
                        )
                      }
                      placeholder="Nominal Rp"
                      className="col-span-4 px-3 py-2 rounded-xl border border-[#1B2A4A]/20 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPengeluaranRiil((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 text-[#F26444] flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: LAPORAN HASIL */}
          {activeTab === 'laporan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-[#EEFAF4] border-2 border-[#3AB879]/40">
                <span className="text-xs font-bold text-[#1B2A4A]">
                  Belum sempat mengetik? Isi otomatis draft laporan dari data Surat Tugas Anda.
                </span>
                <button
                  type="button"
                  onClick={handleGenerateLaporanOtomatis}
                  className="tactile-card px-3.5 py-1.5 rounded-xl bg-[#3AB879] text-white font-display font-bold text-xs border-b-3 border-[#228B56] cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Buat Draft Otomatis
                </button>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                  Pendahuluan / Latar Belakang Singkat
                </label>
                <textarea
                  rows={2}
                  value={pendahuluan}
                  onChange={(e) => setPendahuluan(e.target.value)}
                  placeholder="Akan diisi otomatis dari peruntukan jika dikosongkan..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                  Poin Hasil Pelaksanaan Kegiatan (1 baris = 1 poin)
                </label>
                <textarea
                  rows={4}
                  value={hasilKegiatanText}
                  onChange={(e) => setHasilKegiatanText(e.target.value)}
                  placeholder="Tulis tiap poin hasil kegiatan pada baris baru..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-medium"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Kesimpulan
                  </label>
                  <textarea
                    rows={2}
                    value={kesimpulan}
                    onChange={(e) => setKesimpulan(e.target.value)}
                    placeholder="Kesimpulan kegiatan..."
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#1B2A4A]/75 mb-1">
                    Saran / Tindak Lanjut
                  </label>
                  <textarea
                    rows={2}
                    value={saran}
                    onChange={(e) => setSaran(e.target.value)}
                    placeholder="Saran tindak lanjut..."
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 text-sm font-medium"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FOTO KEGIATAN */}
          {activeTab === 'foto' && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center p-6 rounded-3xl border-3 border-dashed border-[#7378DF] bg-[#F3F4FF] hover:bg-[#EAEBFF] cursor-pointer transition text-center">
                <Upload className="w-8 h-8 text-[#7378DF] mb-2" />
                <div className="font-display font-bold text-sm text-[#1B2A4A]">
                  {uploadingPhoto
                    ? 'Mengunggah & Mengoptimalkan Foto...'
                    : 'Klik untuk Pilih / Upload Foto Kegiatan SPPD'}
                </div>
                <div className="text-xs text-[#1B2A4A]/65 mt-1">
                  Mendukung JPG, PNG, WEBP (bisa pilih beberapa foto sekaligus)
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
                <div className="grid sm:grid-cols-2 gap-3">
                  {fotoKegiatan.map((foto, idx) => (
                    <div
                      key={foto.id}
                      className="p-3 rounded-2xl bg-white border-2 border-[#1B2A4A]/15 space-y-2"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-100">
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
                          className="absolute top-2 right-2 w-8 h-8 rounded-xl bg-[#F26444] text-white flex items-center justify-center shadow cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={foto.caption}
                        onChange={(e) =>
                          setFotoKegiatan((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, caption: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Keterangan / Caption foto"
                        className="w-full px-3 py-1.5 rounded-xl border border-[#1B2A4A]/20 text-xs font-semibold"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sticky Footer Submit */}
          <div className="pt-4 border-t-2 border-[#1B2A4A]/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[#1B2A4A]/65">
              Semua 7 berkas SPJ SPPD langsung terisi otomatis dan dapat dicetak/PDF setelah disimpan.
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl bg-[#F4F2EA] text-[#1B2A4A] font-display font-bold text-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="tactile-card px-6 py-2.5 rounded-2xl bg-[#3AB879] hover:bg-[#31A56B] text-white font-display font-bold text-sm border-b-4 border-[#228B56] cursor-pointer disabled:opacity-60 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving
                  ? 'Menyimpan...'
                  : isEdit
                    ? 'Simpan Perubahan SPJ'
                    : 'Simpan & Generate 7 Dokumen SPJ'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
