import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  Wallet,
  X,
  AlertTriangle,
} from 'lucide-react';
import type {
  BidangId,
  FotoKegiatan,
  LemburPegawaiItem,
  LemburRecord,
  MasterData,
  Pegawai,
  PenandatanganId,
  UserSession,
} from '../types';
import {
  analisisJadwalLembur,
  formatHariTanggalID,
  formatRupiah,
  getDefaultTarifLemburByPangkat,
  hitungBiayaLembur,
  hitungDurasiJam,
  hitungLamaHari,
  sortPegawaiByHierarchy,
  terbilangRupiah,
  todayISO,
} from '../utils/format';
import { api } from '../utils/api';

interface LemburFormPageProps {
  user: UserSession;
  master: MasterData;
  initialLembur?: LemburRecord | null;
  onClose: () => void;
  onSaved: (lembur: LemburRecord) => void;
}

async function compressImage(file: File, maxWidth = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar valid'));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const LemburFormPage: React.FC<LemburFormPageProps> = ({
  user,
  master,
  initialLembur,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(initialLembur);
  const isAdmin = user.role === 'super_admin' || user.role === 'admin_sekretariat';

  const [step, setStep] = useState<'utama' | 'tarif' | 'foto'>('utama');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [bidangId, setBidangId] = useState<BidangId>(initialLembur?.bidangId || user.bidangId);
  const bidangObj = master.bidangList.find((b) => b.id === bidangId) || master.bidangList[0];

  const [penandatanganId, setPenandatanganId] = useState<PenandatanganId>(
    initialLembur?.penandatanganId || 'kadishub'
  );
  const [tanggalSurat, setTanggalSurat] = useState(initialLembur?.tanggalSurat || todayISO());
  const [tanggalMulai, setTanggalMulai] = useState(initialLembur?.tanggalMulai || todayISO());
  const [tanggalSelesai, setTanggalSelesai] = useState(
    initialLembur?.tanggalSelesai || initialLembur?.tanggalMulai || todayISO()
  );
  const [jamMulai, setJamMulai] = useState(initialLembur?.jamMulai || '16.00');
  const [jamSelesai, setJamSelesai] = useState(initialLembur?.jamSelesai || '19.00');
  const [peruntukan, setPeruntukan] = useState(initialLembur?.peruntukan || '');
  const [lokasi, setLokasi] = useState(
    initialLembur?.lokasi || 'Kantor Dinas Perhubungan Kab. Lampung Selatan'
  );
  const [nomorSPT, setNomorSPT] = useState(initialLembur?.nomorSPT || '');
  const [subKegiatan, setSubKegiatan] = useState(
    initialLembur?.subKegiatan || bidangObj.subKegiatan
  );
  const [kodeRekening, setKodeRekening] = useState(
    initialLembur?.kodeRekening || '2.15.01.2.06.09.5.1.02.02.01.0071'
  );
  const [tanggalMerah, setTanggalMerah] = useState<boolean>(
    initialLembur?.tanggalMerah ?? false
  );
  const [pakaiTarifLibur2x, setPakaiTarifLibur2x] = useState<boolean>(() => {
    if (initialLembur?.pakaiTarifLibur2x !== undefined) return initialLembur.pakaiTarifLibur2x;
    return true; // Default 2x saat Sabtu/Minggu/Tanggal Merah (bisa dipilih 1x hari biasa)
  });
  const [pakaiUangMakan, setPakaiUangMakan] = useState<boolean>(() => {
    if (initialLembur?.pakaiUangMakan !== undefined) return initialLembur.pakaiUangMakan;
    return (initialLembur?.pegawai || []).some((p) => (Number(p.uangMakan) || 0) > 0);
  });
  const [uangMakanDefault, setUangMakanDefault] = useState<number>(
    initialLembur?.uangMakanDefault ?? 35000
  );
  const [pakaiPph, setPakaiPph] = useState(initialLembur?.pakaiPph ?? false);

  const [dasarSuratList, setDasarSuratList] = useState<string[]>(() => {
    if (initialLembur?.dasarSuratList?.length) return [...initialLembur.dasarSuratList];
    return [...(master.dasarSuratPerBidang?.[user.bidangId] || [])];
  });
  const [newDasar, setNewDasar] = useState('');

  const jumlahHari = hitungLamaHari(tanggalMulai, tanggalSelesai);
  const jadwalInfo = useMemo(
    () => analisisJadwalLembur(tanggalMulai, tanggalSelesai, tanggalMerah),
    [tanggalMulai, tanggalSelesai, tanggalMerah]
  );
  const activeMultiplier: 1 | 2 = jadwalInfo.adaHariLibur && pakaiTarifLibur2x ? 2 : 1;
  const rawJamPerHari = hitungDurasiJam(jamMulai, jamSelesai);
  const jamPerHari = Math.min(rawJamPerHari, jadwalInfo.maxJamHariPertama);
  const defaultTotalJam = Math.max(
    1,
    Math.min(Math.round(jumlahHari * rawJamPerHari * 10) / 10, jadwalInfo.maxTotalJam)
  );

  const [pegawaiList, setPegawaiList] = useState<LemburPegawaiItem[]>(
    initialLembur?.pegawai || []
  );
  const [fotoLembur, setFotoLembur] = useState<FotoKegiatan[]>(initialLembur?.fotoLembur || []);

  // Pegawai dropdown search
  const [pegQuery, setPegQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const availablePegawai = useMemo(() => {
    const q = pegQuery.trim().toLowerCase();
    const list = master.pegawai.filter((p) => {
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        p.pangkat.toLowerCase().includes(q)
      );
    });
    return sortPegawaiByHierarchy(list);
  }, [master.pegawai, pegQuery]);

  const toLemburPegawai = (p: Pegawai): LemburPegawaiItem => {
    const def = getDefaultTarifLemburByPangkat(p.pangkat, activeMultiplier);
    return {
      ...p,
      jumlahJam: defaultTotalJam,
      tarifPerJam: def.tarifPerJam,
      uangMakan: pakaiUangMakan ? uangMakanDefault * jumlahHari : 0,
      pphPersen: def.pphPersen,
    };
  };

  const togglePegawai = (p: Pegawai) => {
    setPegawaiList((prev) => {
      const exists = prev.some((x) => x.id === p.id || x.nama.toLowerCase() === p.nama.toLowerCase());
      if (exists) {
        return prev.filter((x) => x.id !== p.id && x.nama.toLowerCase() !== p.nama.toLowerCase());
      }
      return sortPegawaiByHierarchy([...prev, toLemburPegawai(p)]);
    });
  };

  const syncAllJamDanTarif = (
    overrideMultiplier?: 1 | 2,
    overridePakaiMakan?: boolean,
    overrideNominalMakan?: number
  ) => {
    const mult = overrideMultiplier ?? activeMultiplier;
    const useMakan = overridePakaiMakan ?? pakaiUangMakan;
    const nominalMakan = overrideNominalMakan ?? uangMakanDefault;
    setPegawaiList((prev) =>
      prev.map((p) => {
        const def = getDefaultTarifLemburByPangkat(p.pangkat, mult);
        return {
          ...p,
          jumlahJam: Math.min(defaultTotalJam, jadwalInfo.maxTotalJam),
          tarifPerJam: def.tarifPerJam,
          uangMakan: useMakan ? nominalMakan * jumlahHari : 0,
          pphPersen: def.pphPersen,
        };
      })
    );
  };

  // Otomatis sesuaikan batas maksimal jam & tarif ketika tanggal / tanggal merah / opsi 2x berubah (pada form baru atau setelah diubah user)
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setPegawaiList((prev) =>
      prev.map((p) => {
        const def = getDefaultTarifLemburByPangkat(p.pangkat, activeMultiplier);
        return {
          ...p,
          jumlahJam: Math.min(
            Math.max(1, Math.min(p.jumlahJam || defaultTotalJam, jadwalInfo.maxTotalJam)),
            jadwalInfo.maxTotalJam
          ),
          tarifPerJam: def.tarifPerJam,
          uangMakan: pakaiUangMakan ? uangMakanDefault * jumlahHari : 0,
        };
      })
    );
  }, [tanggalMulai, tanggalSelesai, tanggalMerah, activeMultiplier, pakaiUangMakan, uangMakanDefault, jumlahHari, jadwalInfo.maxTotalJam, defaultTotalJam]);

  const calc = useMemo(
    () => hitungBiayaLembur({ pegawai: pegawaiList, pakaiPph }),
    [pegawaiList, pakaiPph]
  );

  const handleUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded: FotoKegiatan[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await compressImage(file);
        const res = await api.uploadPhoto(dataUrl);
        uploaded.push({
          id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: peruntukan ? `Dokumentasi Lembur: ${peruntukan.slice(0, 75)}` : 'Dokumentasi Kerja Lembur',
          lokasi: lokasi || 'Kantor Dinas Perhubungan',
          waktu: `${formatHariTanggalID(tanggalMulai)} (${jamMulai} - ${jamSelesai} WIB)`,
        });
      }
      setFotoLembur((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setError(err.message || 'Gagal mengunggah foto lembur.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pegawaiList.length === 0) {
      setStep('utama');
      setError('Pilih minimal 1 pegawai yang melaksanakan lembur.');
      return;
    }
    if (!peruntukan.trim()) {
      setStep('utama');
      setError('Isi uraian / peruntukan lembur terlebih dahulu.');
      return;
    }
    const overLimit = pegawaiList.find((p) => (Number(p.jumlahJam) || 0) > jadwalInfo.maxTotalJam);
    if (overLimit) {
      setStep('tarif');
      setError(
        `Jam lembur ${overLimit.nama} (${overLimit.jumlahJam} jam) melebihi batas maksimal ${jadwalInfo.jenisLabel} (${jadwalInfo.batasJamLabel}).`
      );
      return;
    }
    const payload: Partial<LemburRecord> = {
      bidangId,
      nomorSPT: nomorSPT.trim(),
      tanggalSurat,
      penandatanganId,
      tanggalMulai,
      tanggalSelesai: tanggalSelesai < tanggalMulai ? tanggalMulai : tanggalSelesai,
      jamMulai: jamMulai.trim() || '16.00',
      jamSelesai: jamSelesai.trim() || '19.00',
      jumlahHari,
      jamPerHari,
      peruntukan: peruntukan.trim(),
      lokasi: lokasi.trim() || 'Kantor Dinas Perhubungan Kab. Lampung Selatan',
      dasarSuratList: dasarSuratList.map((d) => d.trim()).filter(Boolean),
      subKegiatan: subKegiatan.trim() || bidangObj.subKegiatan,
      kodeRekening: kodeRekening.trim(),
      tanggalMerah,
      pakaiTarifLibur2x: jadwalInfo.adaHariLibur && pakaiTarifLibur2x,
      pakaiUangMakan,
      uangMakanDefault: pakaiUangMakan ? uangMakanDefault : 0,
      pakaiPph,
      pegawai: pegawaiList,
      fotoLembur,
    };

    setSaving(true);
    try {
      const res =
        isEdit && initialLembur
          ? await api.updateLembur(initialLembur.id, payload)
          : await api.createLembur(payload);
      onSaved(res.lembur);
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan laporan lembur.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-4 py-3 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition';

  return (
    <div className="space-y-6 no-print">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="soft-pill w-10 h-10 rounded-full bg-white shadow-sm border border-slate-200 text-slate-600 hover:text-[#4FB6F8] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-[#7482D6]">
              {isEdit ? 'Edit Laporan Lembur' : 'Buat Laporan Lembur Baru'} • {bidangObj.nama}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              Formulir Laporan Lembur (4 Berkas Resmi)
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'utama', label: '1. SPT & Pegawai', icon: FileText, color: '#7482D6' },
            { id: 'tarif', label: '2. Tarif & Tanda Terima', icon: Wallet, color: '#F6B744' },
            { id: 'foto', label: `3. Foto Lembur (${fotoLembur.length})`, icon: Camera, color: '#53D3D1' },
          ].map((t) => {
            const Icon = t.icon;
            const active = step === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStep(t.id as any)}
                className={`soft-pill pl-1.5 pr-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#7482D6] text-white shadow-[0_8px_20px_rgba(116,130,214,0.32)]'
                    : 'bg-white text-slate-600 border border-slate-100'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: active ? '#FFFFFF' : t.color,
                    color: active ? '#7482D6' : '#FFFFFF',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 'utama' && (
          <div className="space-y-5">
            {isAdmin && !isEdit && (
              <div className="soft-card rounded-3xl p-5 border border-slate-100">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Pilih Bidang Pelaksana Lembur
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {master.bidangList.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBidangId(b.id);
                        setSubKegiatan(b.subKegiatan);
                      }}
                      className={`soft-pill px-4 py-2.5 rounded-2xl text-xs font-bold cursor-pointer ${
                        bidangId === b.id
                          ? 'bg-[#7482D6] text-white shadow-sm'
                          : 'bg-[#F4F8FD] text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {b.nama}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pegawai Picker */}
            <div className="soft-card rounded-3xl p-6 space-y-4 border border-slate-100" ref={dropdownRef}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base text-[#1E293B]">
                    1. Pegawai yang Melaksanakan Lembur
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ketik nama pegawai lalu klik — otomatis urut pangkat &amp; jabatan tertinggi.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F0F2FD] text-[#5562B8] text-xs font-bold">
                  Terpilih: {pegawaiList.length} orang
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#7482D6] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pegQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setPegQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Ketik nama / NIP / jabatan pegawai untuk mencari..."
                  className="w-full pl-11 pr-12 py-3 rounded-2xl bg-[#F4F8FD] border-2 border-transparent focus:bg-white focus:border-[#7482D6] focus:outline-none text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setDropdownOpen((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 cursor-pointer"
                >
                  {dropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {dropdownOpen && (
                <div className="rounded-2xl bg-white border border-slate-200 shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {availablePegawai.map((p) => {
                    const picked = pegawaiList.some((x) => x.id === p.id || x.nama.toLowerCase() === p.nama.toLowerCase());
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          togglePegawai(p);
                          if (!picked) setPegQuery('');
                        }}
                        className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer ${
                          picked ? 'bg-[#F0F2FD]' : 'hover:bg-[#F8FBFF]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-[#1E293B] truncate">
                            {p.nama}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {p.jabatan} • {p.pangkat} • NIP. {p.nip}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold ${
                            picked ? 'bg-[#7482D6] text-white' : 'bg-[#F4F8FD] text-[#5562B8]'
                          }`}
                        >
                          {picked ? 'Terpilih' : '+ Pilih'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {pegawaiList.length > 0 && (
                <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden bg-[#F8FBFF]">
                  {pegawaiList.map((p, idx) => (
                    <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#7482D6] text-white font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-[#1E293B] truncate">{p.nama}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {p.pangkat} • {p.jabatan} • {p.jumlahJam} jam × {formatRupiah(p.tarifPerJam)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPegawaiList((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Jadwal, Penandatangan, Peruntukan */}
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 soft-card rounded-3xl p-6 space-y-4 border border-slate-100">
                <h3 className="font-extrabold text-base text-[#1E293B]">
                  2. Tanggal &amp; Jam Lembur
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#7482D6]" /> Tgl Mulai
                    </label>
                    <input
                      type="date"
                      required
                      value={tanggalMulai}
                      onChange={(e) => {
                        setTanggalMulai(e.target.value);
                        if (tanggalSelesai < e.target.value) setTanggalSelesai(e.target.value);
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#7482D6]" /> Tgl Selesai
                    </label>
                    <input
                      type="date"
                      required
                      min={tanggalMulai}
                      value={tanggalSelesai}
                      onChange={(e) => setTanggalSelesai(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#4FB6F8]" /> Jam Mulai
                    </label>
                    <input
                      type="text"
                      value={jamMulai}
                      onChange={(e) => setJamMulai(e.target.value)}
                      placeholder="16.00"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#4FB6F8]" /> Jam Selesai
                    </label>
                    <input
                      type="text"
                      value={jamSelesai}
                      onChange={(e) => setJamSelesai(e.target.value)}
                      placeholder="19.00"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F0F2FD] border border-[#C7CEF0] space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#5260B8]">
                    <span>{jadwalInfo.jenisLabel}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#C7CEF0]">
                      {jadwalInfo.batasJamLabel}
                    </span>
                  </div>
                  {rawJamPerHari > jadwalInfo.maxJamHariPertama && (
                    <div className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                      Durasi jam ({rawJamPerHari} jam) melebihi batas — otomatis dibatasi ke{' '}
                      <strong>{jadwalInfo.maxJamHariPertama} jam/hari</strong>.
                    </div>
                  )}
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tanggalMerah}
                      onChange={(e) => setTanggalMerah(e.target.checked)}
                      className="rounded accent-[#7482D6]"
                    />
                    Tanggal Merah / Hari Libur Nasional (Maks. 8 jam/hari)
                  </label>

                  {jadwalInfo.adaHariLibur && (
                    <div className="pt-1.5 border-t border-[#D6DBF5] space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500">
                        Pilihan Tarif Hari Weekend / Tanggal Merah:
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPakaiTarifLibur2x(true);
                            syncAllJamDanTarif(2);
                          }}
                          className={`px-3 py-2 rounded-xl text-[11px] font-extrabold cursor-pointer transition border ${
                            pakaiTarifLibur2x
                              ? 'bg-[#7482D6] text-white border-[#7482D6]'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          Tarif Libur 2× (50rb / 40rb / 34rb)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPakaiTarifLibur2x(false);
                            syncAllJamDanTarif(1);
                          }}
                          className={`px-3 py-2 rounded-xl text-[11px] font-extrabold cursor-pointer transition border ${
                            !pakaiTarifLibur2x
                              ? 'bg-[#4FB6F8] text-white border-[#4FB6F8]'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          Tarif Hari Biasa 1× (25rb / 20rb / 17rb)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Pejabat Penandatangan SPT Lembur
                  </label>
                  <select
                    value={penandatanganId}
                    onChange={(e) => setPenandatanganId(e.target.value as PenandatanganId)}
                    className={inputCls}
                  >
                    {master.pejabatPenandatangan.map((pj) => (
                      <option key={pj.id} value={pj.id}>
                        {pj.jabatanLabel} — {pj.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lg:col-span-7 soft-card rounded-3xl p-6 space-y-4 border border-slate-100">
                <h3 className="font-extrabold text-base text-[#1E293B]">
                  3. Uraian Tugas Lembur &amp; Rekening
                </h3>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Peruntukan / Uraian Kerja Lembur (Wajib)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={peruntukan}
                    onChange={(e) => setPeruntukan(e.target.value)}
                    placeholder="Contoh: Penyelesaian Laporan Keuangan & Rekapitulasi SPJ Bulan Desember 2026..."
                    className={inputCls}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Lokasi Lembur</label>
                    <input
                      type="text"
                      value={lokasi}
                      onChange={(e) => setLokasi(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Tanggal Ditetapkan SPT
                    </label>
                    <input
                      type="date"
                      value={tanggalSurat}
                      onChange={(e) => setTanggalSurat(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Nama Sub Kegiatan</label>
                    <input
                      type="text"
                      value={subKegiatan}
                      onChange={(e) => setSubKegiatan(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Kode Rekening Lembur
                    </label>
                    <input
                      type="text"
                      value={kodeRekening}
                      onChange={(e) => setKodeRekening(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <details className="pt-1">
                  <summary className="text-xs font-bold text-[#7482D6] cursor-pointer">
                    + Dasar Surat &amp; Nomor SPT (Opsional)
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <input
                      type="text"
                      value={nomorSPT}
                      onChange={(e) => setNomorSPT(e.target.value)}
                      placeholder="Nomor SPT (kosongkan untuk format standar 00.1.2.3/  /IV.14/2026)"
                      className={inputCls}
                    />
                    {dasarSuratList.map((d, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={d}
                          onChange={(e) =>
                            setDasarSuratList((prev) =>
                              prev.map((x, idx) => (idx === i ? e.target.value : x))
                            )
                          }
                          className={inputCls}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDasarSuratList((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="p-2 rounded-full bg-rose-50 text-rose-500 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newDasar}
                        onChange={(e) => setNewDasar(e.target.value)}
                        placeholder="Tambah poin dasar surat..."
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newDasar.trim()) return;
                          setDasarSuratList((p) => [...p, newDasar.trim()]);
                          setNewDasar('');
                        }}
                        className="px-4 rounded-2xl bg-[#7482D6] text-white font-bold text-xs cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        )}

        {step === 'tarif' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-[#7482D6] to-[#5E6CC5] text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
              <div>
                <div className="text-xs font-semibold text-white/85">
                  Total Pembayaran Lembur ({pegawaiList.length} pegawai)
                </div>
                <div className="text-3xl font-extrabold mt-0.5">
                  {formatRupiah(calc.totalBersih)}
                </div>
                <div className="text-xs italic text-white/90 mt-1">
                  Terbilang: {terbilangRupiah(calc.totalBersih)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => syncAllJamDanTarif()}
                  className="soft-pill px-4 py-2 rounded-full bg-white text-[#1E293B] text-xs font-bold cursor-pointer"
                >
                  Terapkan Tarif Otomatis ({defaultTotalJam} jam • {activeMultiplier}×)
                </button>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pakaiUangMakan}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setPakaiUangMakan(next);
                      syncAllJamDanTarif(activeMultiplier, next, uangMakanDefault);
                    }}
                    className="rounded accent-[#53D3D1]"
                  />
                  Uang Makan (Opsional)
                </label>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pakaiPph}
                    onChange={(e) => setPakaiPph(e.target.checked)}
                    className="rounded accent-[#F6B744]"
                  />
                  Potongan PPh 21
                </label>
              </div>
            </div>

            {/* Info Standar Resmi Tarif & Batas Jam + Input Nominal Uang Makan Opsional */}
            <div className="soft-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-extrabold text-[#1E293B]">
                  Standar Tarif Lembur Aktif ({jadwalInfo.jenisLabel} • {jadwalInfo.batasJamLabel})
                </div>
                <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Golongan IV: <strong>{formatRupiah(25000 * activeMultiplier)}/jam</strong>
                  </span>
                  <span>
                    Golongan III: <strong>{formatRupiah(20000 * activeMultiplier)}/jam</strong>
                  </span>
                  <span>
                    Golongan II &amp; PPPK:{' '}
                    <strong>{formatRupiah(17000 * activeMultiplier)}/jam</strong>
                  </span>
                </div>
              </div>
              {pakaiUangMakan && (
                <div className="flex items-center gap-2 bg-[#EBFBF9] border border-[#9FE4E2] px-3.5 py-2 rounded-2xl">
                  <span className="font-bold text-[#0F8B8D]">Uang Makan/Hari:</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={uangMakanDefault}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setUangMakanDefault(val);
                      syncAllJamDanTarif(activeMultiplier, true, val);
                    }}
                    className="w-28 px-2.5 py-1 rounded-xl bg-white border border-[#9FE4E2] font-extrabold text-[#1E293B] text-right"
                  />
                </div>
              )}
            </div>

            <div className="soft-card rounded-3xl p-5 overflow-x-auto border border-slate-100">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-200">
                    <th className="py-2 pr-3">Nama &amp; Golongan</th>
                    <th className="py-2 px-2 w-28">
                      Jml Jam (Maks {jadwalInfo.maxTotalJam})
                    </th>
                    <th className="py-2 px-2 w-32">Tarif / Jam (Rp)</th>
                    {pakaiUangMakan && <th className="py-2 px-2 w-32">Uang Makan (Rp)</th>}
                    {pakaiPph && <th className="py-2 px-2 w-20">PPh (%)</th>}
                    <th className="py-2 pl-2 text-right">Diterima (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calc.perPegawai.map((row, idx) => (
                    <tr key={row.pegawai.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-[#1E293B]">{row.pegawai.nama}</div>
                        <div className="text-[11px] text-slate-400">{row.pegawai.pangkat}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min={0.5}
                          max={jadwalInfo.maxTotalJam}
                          step={0.5}
                          value={row.pegawai.jumlahJam}
                          onChange={(e) => {
                            const val = Math.min(
                              jadwalInfo.maxTotalJam,
                              Math.max(0, Number(e.target.value))
                            );
                            setPegawaiList((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, jumlahJam: val } : x))
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#F4F8FD] font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={row.pegawai.tarifPerJam}
                          onChange={(e) =>
                            setPegawaiList((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, tarifPerJam: Number(e.target.value) } : x
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#F4F8FD] font-bold"
                        />
                      </td>
                      {pakaiUangMakan && (
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={row.pegawai.uangMakan}
                            onChange={(e) =>
                              setPegawaiList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, uangMakan: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl bg-[#F4F8FD] font-bold"
                          />
                        </td>
                      )}
                      {pakaiPph && (
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={row.pegawai.pphPersen}
                            onChange={(e) =>
                              setPegawaiList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, pphPersen: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl bg-[#F4F8FD] font-bold"
                          />
                        </td>
                      )}
                      <td className="py-2.5 pl-2 text-right font-extrabold text-[#1C7ED6]">
                        {formatRupiah(row.jumlahDiterima)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 'foto' && (
          <div className="soft-card rounded-3xl p-6 space-y-4 border border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base text-[#1E293B]">Foto Kegiatan Lembur</h3>
                <p className="text-xs text-slate-400">
                  Unggah dokumentasi pelaksanaan kerja lembur (otomatis disusun rapi di lembar A4).
                </p>
              </div>
              <label className="soft-pill px-5 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploading ? 'Mengunggah...' : 'Unggah Foto Lembur'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={handleUploadFoto}
                  className="hidden"
                />
              </label>
            </div>

            {fotoLembur.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F8FBFF] border border-dashed border-slate-200 text-center text-xs text-slate-400">
                Belum ada foto lembur. Anda bisa unggah sekarang atau nanti di halaman dokumen.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {fotoLembur.map((f, idx) => (
                  <div key={f.id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    <img src={f.url} alt={f.caption} className="w-full h-44 object-cover" />
                    <div className="p-3 space-y-2">
                      <input
                        type="text"
                        value={f.caption}
                        onChange={(e) =>
                          setFotoLembur((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x))
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-xl bg-[#F4F8FD] text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setFotoLembur((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="soft-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 border border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#F4F8FD] text-slate-600 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <div className="flex items-center gap-2.5">
            {step !== 'foto' && (
              <button
                type="button"
                onClick={() => setStep(step === 'utama' ? 'tarif' : 'foto')}
                className="soft-pill px-5 py-2.5 rounded-full bg-[#EAF6FF] text-[#1C7ED6] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                Lanjut <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="soft-pill px-6 py-2.5 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan & Buka 4 Berkas Lembur'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
