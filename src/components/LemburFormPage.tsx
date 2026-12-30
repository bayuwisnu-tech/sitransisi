import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type {
  BidangId,
  FotoKegiatan,
  LemburBusyEntry,
  LemburHariItem,
  LemburPegawaiItem,
  LemburRecord,
  MasterData,
  Pegawai,
  PenandatanganId,
  UserSession,
} from '../types';
import {
  buildDefaultLemburHari,
  extractShortGolongan,
  formatHariTanggalID,
  formatRupiah,
  getDefaultTarifLemburByPangkat,
  getMaxJamForDate,
  getNamaHari,
  hitungBiayaLembur,
  hitungDurasiJam,
  resolveJadwalHarian,
  sortPegawaiByHierarchy,
  terbilangRupiah,
  todayISO,
} from '../utils/format';
import { api, evaluateLemburPegawaiSchedule } from '../utils/api';

interface LemburFormPageProps {
  user: UserSession;
  master: MasterData;
  initialLembur?: LemburRecord | null;
  onClose: () => void;
  onSaved: (lembur: LemburRecord) => void;
}

const BULAN_NAMA = [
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
const HARI_MINI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

async function compressImage(file: File, maxWidth = 1024): Promise<string> {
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
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function toISO(y: number, m0: number, d: number): string {
  return `${y}-${String(m0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const LemburFormPage: React.FC<LemburFormPageProps> = ({
  user,
  master,
  initialLembur,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(initialLembur);
  const canSwitchBidang = user.role === 'super_admin';

  const [step, setStep] = useState<'utama' | 'tarif' | 'foto'>('utama');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [bidangId, setBidangId] = useState<BidangId>(initialLembur?.bidangId || user.bidangId);
  const bidangObj = master.bidangList.find((b) => b.id === bidangId) || master.bidangList[0];
  const pptkDefault = master.instansi.pptk?.[bidangId];

  const [penandatanganId, setPenandatanganId] = useState<PenandatanganId>(
    initialLembur?.penandatanganId || 'kadishub'
  );
  const [tanggalSurat, setTanggalSurat] = useState(initialLembur?.tanggalSurat || todayISO());

  // Multi-date schedule (generate per hari Daftar Hadir & kolom Tanggal Tanda Terima!)
  const [jadwalHarian, setJadwalHarian] = useState<LemburHariItem[]>(() => {
    if (initialLembur) {
      const resolved = resolveJadwalHarian(initialLembur);
      if (resolved.length > 0) return resolved;
    }
    return [buildDefaultLemburHari(todayISO())];
  });

  // Mini calendar month view
  const firstDateRef = jadwalHarian[0]?.tanggal || todayISO();
  const [calYear, setCalYear] = useState<number>(() => Number(firstDateRef.slice(0, 4)) || 2026);
  const [calMonth, setCalMonth] = useState<number>(() => (Number(firstDateRef.slice(5, 7)) || 1) - 1);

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

  const [penanggungJawabJabatan, setPenanggungJawabJabatan] = useState(
    initialLembur?.penanggungJawabJabatan ||
      pptkDefault?.jabatan ||
      (bidangId === 'sekretariat' ? 'Sekretaris' : `Kepala ${bidangObj.nama}`)
  );
  const [penanggungJawabNama, setPenanggungJawabNama] = useState(
    initialLembur?.penanggungJawabNama || pptkDefault?.nama || ''
  );
  const [penanggungJawabNip, setPenanggungJawabNip] = useState(
    initialLembur?.penanggungJawabNip || pptkDefault?.nip || ''
  );

  const [pakaiUangMakan, setPakaiUangMakan] = useState<boolean>(
    initialLembur?.pakaiUangMakan ?? false
  );
  const [uangMakanDefault, setUangMakanDefault] = useState<number>(
    initialLembur?.uangMakanDefault ?? 35000
  );
  const [pakaiPph, setPakaiPph] = useState<boolean>(initialLembur?.pakaiPph ?? true);

  const [dasarSuratList, setDasarSuratList] = useState<string[]>(() => {
    if (initialLembur?.dasarSuratList?.length) return [...initialLembur.dasarSuratList];
    return [...(master.dasarSuratPerBidang?.[user.bidangId] || [])];
  });
  const [newDasar, setNewDasar] = useState('');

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

  const sortedJadwal = useMemo(
    () => [...jadwalHarian].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    [jadwalHarian]
  );

  // Cross-account Lembur schedule conflict tracking:
  // - Hari dinas: maks. 1x/hari
  // - Weekend / Tanggal merah: boleh >1x/hari dengan total maks. 8 jam/hari
  const [busyLemburEntries, setBusyLemburEntries] = useState<LemburBusyEntry[]>([]);
  const jadwalDatesKey = sortedJadwal.map((h) => h.tanggal).join(',');

  useEffect(() => {
    let active = true;
    const dates = jadwalDatesKey ? jadwalDatesKey.split(',') : [];
    api
      .getLemburBusySchedule(dates, initialLembur?.id)
      .then((res) => {
        if (active) setBusyLemburEntries(res.busy || []);
      })
      .catch(() => {
        if (active) setBusyLemburEntries([]);
      });
    return () => {
      active = false;
    };
  }, [jadwalDatesKey, initialLembur?.id]);

  const getPegawaiScheduleStatus = (p: Pick<Pegawai, 'nama' | 'nip'>, jamPerTgl?: Record<string, number>) =>
    evaluateLemburPegawaiSchedule(p, sortedJadwal, busyLemburEntries, jamPerTgl);

  const selectedLemburConflicts = useMemo(() => {
    return pegawaiList
      .map((p) => ({ pegawai: p, status: getPegawaiScheduleStatus(p, p.jamPerTanggal) }))
      .filter((x) => x.status.blocked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pegawaiList, sortedJadwal, busyLemburEntries]);

  const selectedDateSet = useMemo(
    () => new Set(sortedJadwal.map((j) => j.tanggal)),
    [sortedJadwal]
  );

  const miniCalCells = useMemo(() => {
    const first = new Date(calYear, calMonth, 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: { iso: string; day: number; isWeekend: boolean }[] = [];
    for (let i = 0; i < offset; i++) cells.push({ iso: `empty-${i}`, day: 0, isWeekend: false });
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(calYear, calMonth, d);
      const dow = dt.getDay();
      cells.push({ iso: toISO(calYear, calMonth, d), day: d, isWeekend: dow === 0 || dow === 6 });
    }
    return cells;
  }, [calYear, calMonth]);

  const toggleDate = (iso: string) => {
    setJadwalHarian((prev) => {
      const exists = prev.some((x) => x.tanggal === iso);
      if (exists) {
        if (prev.length <= 1) return prev; // minimal 1 tanggal
        return prev.filter((x) => x.tanggal !== iso);
      }
      return [...prev, buildDefaultLemburHari(iso)].sort((a, b) =>
        a.tanggal.localeCompare(b.tanggal)
      );
    });
  };

  const updateHari = (tanggal: string, patch: Partial<LemburHariItem>) => {
    setJadwalHarian((prev) =>
      prev.map((h) => {
        if (h.tanggal !== tanggal) return h;
        const next = { ...h, ...patch };
        const maxJam = getMaxJamForDate(next.tanggal, next.isLibur);
        if (patch.jamMulai !== undefined || patch.jamSelesai !== undefined) {
          const calcJam = hitungDurasiJam(next.jamMulai, next.jamSelesai);
          next.jumlahJam = Math.min(maxJam, Math.max(0.5, calcJam));
        } else if (patch.jumlahJam !== undefined) {
          next.jumlahJam = Math.min(maxJam, Math.max(0.5, Number(patch.jumlahJam) || 0.5));
        } else if (patch.isLibur !== undefined) {
          next.jumlahJam = Math.min(maxJam, next.jumlahJam);
        }
        return next;
      })
    );
  };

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

  const totalJamJadwal = useMemo(
    () => sortedJadwal.reduce((s, h) => s + (Number(h.jumlahJam) || 0), 0),
    [sortedJadwal]
  );

  const toLemburPegawai = (p: Pegawai): LemburPegawaiItem => {
    const def = getDefaultTarifLemburByPangkat(p.pangkat, 1, p.jabatan);
    return {
      ...p,
      jumlahJam: totalJamJadwal,
      tarifPerJam: def.tarifDasar,
      uangMakan: pakaiUangMakan ? uangMakanDefault * sortedJadwal.length : 0,
      pphPersen: def.pphPersen,
    };
  };

  const togglePegawai = (p: Pegawai) => {
    const exists = pegawaiList.some(
      (x) => x.id === p.id || x.nama.toLowerCase() === p.nama.toLowerCase()
    );
    if (!exists) {
      const st = getPegawaiScheduleStatus(p);
      if (st.blocked) {
        setError(`${p.nama} tidak dapat dipilih: ${st.reason}.`);
        return;
      }
    }
    setError('');
    setPegawaiList((prev) => {
      const already = prev.some(
        (x) => x.id === p.id || x.nama.toLowerCase() === p.nama.toLowerCase()
      );
      if (already) {
        return prev.filter((x) => x.id !== p.id && x.nama.toLowerCase() !== p.nama.toLowerCase());
      }
      return sortPegawaiByHierarchy([...prev, toLemburPegawai(p)]);
    });
  };

  const syncUangMakanAll = (enabled: boolean, nominalPerHari: number) => {
    setPegawaiList((prev) =>
      prev.map((p) => ({
        ...p,
        uangMakan: enabled ? nominalPerHari * sortedJadwal.length : 0,
      }))
    );
  };

  const firstHari = sortedJadwal[0] || buildDefaultLemburHari(todayISO());
  const lastHari = sortedJadwal[sortedJadwal.length - 1] || firstHari;

  const calc = useMemo(
    () =>
      hitungBiayaLembur({
        pegawai: pegawaiList,
        pakaiPph,
        jadwalHarian: sortedJadwal,
        tanggalMulai: firstHari.tanggal,
        tanggalSelesai: lastHari.tanggal,
        jamMulai: firstHari.jamMulai,
        jamSelesai: firstHari.jamSelesai,
        jamPerHari: firstHari.jumlahJam,
      }),
    [pegawaiList, pakaiPph, sortedJadwal, firstHari, lastHari]
  );

  const handleUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded: FotoKegiatan[] = [];
      const tahunFoto = String(firstHari.tanggal || tanggalSurat || '').slice(0, 4) || String(new Date().getFullYear());
      for (const file of Array.from(files)) {
        const dataUrl = await compressImage(file);
        const res = await api.uploadPhoto(dataUrl, {
          fileName: file.name,
          year: tahunFoto,
          bidangNama: bidangObj?.nama || user.bidangNama,
          kategori: 'Lembur',
        });
        uploaded.push({
          id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: peruntukan
            ? `Dokumentasi Lembur: ${peruntukan.slice(0, 75)}`
            : 'Dokumentasi Kerja Lembur',
          lokasi: lokasi || 'Kantor Dinas Perhubungan',
          waktu: `${formatHariTanggalID(firstHari.tanggal)} (${firstHari.jamMulai} - ${firstHari.jamSelesai} WIB)`,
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
    if (sortedJadwal.length === 0) {
      setStep('utama');
      setError('Pilih minimal 1 tanggal lembur.');
      return;
    }
    if (selectedLemburConflicts.length > 0) {
      setStep('utama');
      setError(
        `Jadwal lembur bentrok / melebihi batas: ${selectedLemburConflicts
          .map((x) => `${x.pegawai.nama} (${x.status.reason})`)
          .join('; ')}.`
      );
      return;
    }
    if (!peruntukan.trim()) {
      setStep('utama');
      setError('Isi uraian / peruntukan kegiatan lembur terlebih dahulu.');
      return;
    }

    const payload: Partial<LemburRecord> = {
      bidangId,
      nomorSPT: nomorSPT.trim(),
      tanggalSurat,
      penandatanganId,
      tanggalMulai: firstHari.tanggal,
      tanggalSelesai: lastHari.tanggal,
      jamMulai: firstHari.jamMulai,
      jamSelesai: firstHari.jamSelesai,
      jumlahHari: sortedJadwal.length,
      jamPerHari: firstHari.jumlahJam,
      jadwalHarian: sortedJadwal,
      penanggungJawabJabatan: penanggungJawabJabatan.trim(),
      penanggungJawabNama: penanggungJawabNama.trim(),
      penanggungJawabNip: penanggungJawabNip.trim(),
      peruntukan: peruntukan.trim(),
      lokasi: lokasi.trim() || 'Kantor Dinas Perhubungan Kab. Lampung Selatan',
      dasarSuratList: dasarSuratList.map((d) => d.trim()).filter(Boolean),
      subKegiatan: subKegiatan.trim() || bidangObj.subKegiatan,
      kodeRekening: kodeRekening.trim(),
      tanggalMerah: sortedJadwal.some((h) => h.isLibur),
      pakaiTarifLibur2x: sortedJadwal.some((h) => h.isLibur && !h.pakaiTarifBiasa),
      pakaiUangMakan,
      uangMakanDefault: pakaiUangMakan ? uangMakanDefault : 0,
      pakaiPph,
      pegawai: pegawaiList.map((p) => ({
        ...p,
        jumlahJam: totalJamJadwal,
      })),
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
    'w-full px-3.5 py-2.5 rounded-2xl bg-[#F4F8FD] border border-[#D2E2F3] focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition';

  return (
    <div className="space-y-6 no-print">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="soft-pill w-10 h-10 rounded-full bg-white shadow-sm border border-[#C8DCF2] text-slate-600 hover:text-[#4FB6F8] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-[#7482D6]">
              {isEdit ? 'Edit Laporan Lembur' : 'Buat Laporan Lembur Baru'} • {bidangObj.nama}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              Formulir Laporan Lembur (ST • Daftar Hadir per Hari • Tanda Terima • Foto)
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'utama', label: '1. Pegawai & Tanggal Lembur', icon: FileText, color: '#7482D6' },
            { id: 'tarif', label: '2. Rincian Tanda Terima', icon: Wallet, color: '#F6B744' },
            { id: 'foto', label: `3. Foto Lembur (${fotoLembur.length})`, icon: Camera, color: '#53D3D1' },
          ].map((t) => {
            const Icon = t.icon;
            const active = step === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStep(t.id as any)}
                className={`soft-pill pl-1.5 pr-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer border ${
                  active
                    ? 'bg-[#7482D6] text-white border-[#7482D6] shadow-sm'
                    : 'bg-white text-slate-600 border-[#C8DCF2]'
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
            {canSwitchBidang && !isEdit && (
              <div className="soft-card rounded-3xl p-5">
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
                        const p = master.instansi.pptk?.[b.id];
                        if (p) {
                          setPenanggungJawabJabatan(
                            p.jabatan || (b.id === 'sekretariat' ? 'Sekretaris' : `Kepala ${b.nama}`)
                          );
                          setPenanggungJawabNama(p.nama || '');
                          setPenanggungJawabNip(p.nip || '');
                        }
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

            {/* 1. PEGAWAI */}
            <div className="soft-card rounded-3xl p-6 space-y-4" ref={dropdownRef}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base text-[#1E293B]">
                    1. Nama Pegawai yang Melaksanakan Lembur
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tarif otomatis: Gol IV <strong>Rp 25.000/jam</strong> • Gol III{' '}
                    <strong>Rp 20.000/jam</strong> • Gol II &amp; PPPK <strong>Rp 17.000/jam</strong>.{' '}
                    <span className="text-[#1C7ED6] font-semibold">
                      (Hari dinas maks. 1×/hari; Weekend/Libur maks. 8 jam/hari; Pegawai SPPD Luar Daerah / di luar 17 Kecamatan otomatis diblokir lintas semua akun)
                    </span>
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
                  placeholder="Ketik nama / NIP / jabatan pegawai lalu klik..."
                  className="w-full pl-11 pr-12 py-3 rounded-2xl bg-[#F4F8FD] border border-[#D2E2F3] focus:bg-white focus:border-[#7482D6] focus:outline-none text-sm font-semibold"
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
                <div className="rounded-2xl bg-white border border-[#C8DCF2] shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {availablePegawai.map((p) => {
                    const picked = pegawaiList.some(
                      (x) => x.id === p.id || x.nama.toLowerCase() === p.nama.toLowerCase()
                    );
                    const def = getDefaultTarifLemburByPangkat(p.pangkat, 1, p.jabatan);
                    const st = getPegawaiScheduleStatus(p);
                    const isBlocked = st.blocked && !picked;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isBlocked}
                        onClick={() => {
                          togglePegawai(p);
                          if (!picked && !st.blocked) setPegQuery('');
                        }}
                        title={st.blocked ? st.reason : st.holidayInfo || undefined}
                        className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition ${
                          isBlocked
                            ? 'bg-rose-50/70 text-slate-400 cursor-not-allowed'
                            : picked
                              ? 'bg-[#F0F2FD] cursor-pointer'
                              : 'hover:bg-[#F8FBFF] cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-[#1E293B] truncate">
                            {p.nama}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {p.jabatan} • {p.pangkat} ({formatRupiah(def.tarifDasar)}/jam)
                          </div>
                          {st.blocked && (
                            <div className="text-[11px] font-semibold text-rose-600 truncate mt-0.5">
                              {st.reason}
                            </div>
                          )}
                          {!st.blocked && st.holidayInfo && (
                            <div className="text-[11px] font-semibold text-amber-700 truncate mt-0.5">
                              {st.holidayInfo}
                            </div>
                          )}
                        </div>
                        {isBlocked ? (
                          <span className="shrink-0 px-3 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Batas Terpenuhi
                          </span>
                        ) : (
                          <span
                            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold ${
                              picked ? 'bg-[#7482D6] text-white' : 'bg-[#F4F8FD] text-[#5562B8]'
                            }`}
                          >
                            {picked ? 'Terpilih' : '+ Pilih'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedLemburConflicts.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Jadwal Lembur Bentrok / Melebihi Batas!</strong>{' '}
                    {selectedLemburConflicts
                      .map((x) => `${x.pegawai.nama}: ${x.status.reason}`)
                      .join(' | ')}
                  </div>
                </div>
              )}

              {pegawaiList.length > 0 && (
                <div className="rounded-2xl border border-[#C8DCF2] divide-y divide-slate-100 overflow-hidden bg-[#F8FBFF]">
                  {pegawaiList.map((p, idx) => {
                    const st = getPegawaiScheduleStatus(p, p.jamPerTanggal);
                    return (
                    <div
                      key={p.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${
                        st.blocked ? 'bg-rose-50/80' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full text-white font-bold flex items-center justify-center shrink-0 ${
                            st.blocked ? 'bg-rose-500' : 'bg-[#7482D6]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[#1E293B] truncate">
                              {p.nama}{' '}
                              <span className="font-semibold text-[#5260B8]">
                                ({extractShortGolongan(p.pangkat)})
                              </span>
                            </span>
                            {st.blocked && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                Bentrok / Penuh
                              </span>
                            )}
                            {!st.blocked && st.holidayInfo && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                {st.holidayInfo}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {p.jabatan} • NIP. {p.nip}
                          </div>
                          {st.blocked && (
                            <div className="text-[11px] font-semibold text-rose-600 mt-0.5">
                              {st.reason}
                            </div>
                          )}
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
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. PILIH TANGGAL LEMBUR (MULTI-TANGGAL — GENERATE DAFTAR HADIR PER HARI) */}
            <div className="soft-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-base text-[#1E293B] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#7482D6]" />
                    2. Pilih Tanggal &amp; Jam Kerja Lembur (Daftar Hadir Otomatis per Hari)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Klik tanggal-tanggal lembur pada kalender. Senin–Kamis maks. <strong>3 jam</strong>,
                    Jumat maks. <strong>2 jam</strong>, Sabtu/Minggu/Tanggal Merah maks.{' '}
                    <strong>8 jam</strong> (otomatis merah &amp; tarif 2× atau bisa pilih 1×).
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF6FF] text-[#1C7ED6] text-xs font-extrabold">
                  {sortedJadwal.length} Hari • {totalJamJadwal} Jam Total
                </span>
              </div>

              <div className="grid lg:grid-cols-12 gap-5">
                {/* Mini Clickable Calendar */}
                <div className="lg:col-span-5 rounded-2xl bg-[#F8FBFF] border border-[#C8DCF2] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 0) {
                          setCalMonth(11);
                          setCalYear((y) => y - 1);
                        } else {
                          setCalMonth((m) => m - 1);
                        }
                      }}
                      className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center cursor-pointer hover:border-[#4FB6F8]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="font-extrabold text-sm text-[#0B2A4A]">
                      {BULAN_NAMA[calMonth]} {calYear}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 11) {
                          setCalMonth(0);
                          setCalYear((y) => y + 1);
                        } else {
                          setCalMonth((m) => m + 1);
                        }
                      }}
                      className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center cursor-pointer hover:border-[#4FB6F8]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold">
                    {HARI_MINI.map((h, i) => (
                      <div key={h} className={i >= 5 ? 'text-rose-500' : 'text-slate-400'}>
                        {h}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {miniCalCells.map((c) => {
                      if (c.day === 0) return <div key={c.iso} />;
                      const picked = selectedDateSet.has(c.iso);
                      const pickedObj = sortedJadwal.find((x) => x.tanggal === c.iso);
                      const isRed = pickedObj ? pickedObj.isLibur : c.isWeekend;
                      return (
                        <button
                          key={c.iso}
                          type="button"
                          onClick={() => toggleDate(c.iso)}
                          className={`h-9 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                            picked
                              ? isRed
                                ? 'bg-rose-500 text-white border-rose-600 shadow-xs'
                                : 'bg-[#4FB6F8] text-white border-[#2F98E6] shadow-xs'
                              : c.isWeekend
                                ? 'bg-[#FFF5F7] text-rose-600 border-[#FBD3DC] hover:bg-rose-100'
                                : 'bg-white text-[#1E293B] border-[#D5E6F7] hover:bg-[#EAF6FF]'
                          }`}
                        >
                          {c.day}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#4FB6F8]" /> Hari Biasa
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Weekend / Tgl Merah
                    </span>
                  </div>
                </div>

                {/* Per-Day Config Table */}
                <div className="lg:col-span-7 space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {sortedJadwal.map((h) => {
                    const maxJ = getMaxJamForDate(h.tanggal, h.isLibur);
                    return (
                      <div
                        key={h.tanggal}
                        className={`rounded-2xl p-3 border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          h.isLibur
                            ? 'bg-[#FFF5F7] border-[#F8C6D0]'
                            : 'bg-[#F8FBFF] border-[#D2E2F3]'
                        }`}
                      >
                        <div className="min-w-[140px]">
                          <div
                            className={`font-extrabold ${
                              h.isLibur ? 'text-rose-600' : 'text-[#1E293B]'
                            }`}
                          >
                            {getNamaHari(h.tanggal)}, {h.tanggal.split('-').reverse().join('/')}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500">
                            Maks. {maxJ} jam •{' '}
                            {h.isLibur
                              ? h.pakaiTarifBiasa
                                ? 'Libur (Tarif 1× Biasa)'
                                : 'Libur (Tarif 2×)'
                              : 'Hari Biasa (1×)'}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={h.jamMulai}
                            onChange={(e) => updateHari(h.tanggal, { jamMulai: e.target.value })}
                            className="w-16 px-2 py-1 rounded-lg bg-white border border-slate-200 text-center font-bold"
                            title="Jam Mulai"
                          />
                          <span className="text-slate-400 font-bold">–</span>
                          <input
                            type="text"
                            value={h.jamSelesai}
                            onChange={(e) => updateHari(h.tanggal, { jamSelesai: e.target.value })}
                            className="w-16 px-2 py-1 rounded-lg bg-white border border-slate-200 text-center font-bold"
                            title="Jam Selesai"
                          />
                          <input
                            type="number"
                            min={0.5}
                            max={maxJ}
                            step={0.5}
                            value={h.jumlahJam}
                            onChange={(e) =>
                              updateHari(h.tanggal, { jumlahJam: Number(e.target.value) })
                            }
                            className="w-16 px-2 py-1 rounded-lg bg-white border border-slate-200 text-center font-extrabold text-[#1C7ED6]"
                            title={`Jumlah Jam (maks ${maxJ})`}
                          />
                          <span className="text-[11px] font-bold text-slate-500">jam</span>

                          <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={h.isLibur}
                              onChange={(e) =>
                                updateHari(h.tanggal, { isLibur: e.target.checked })
                              }
                              className="rounded accent-rose-500"
                            />
                            Libur/Tgl Merah
                          </label>

                          {h.isLibur && (
                            <button
                              type="button"
                              onClick={() =>
                                updateHari(h.tanggal, { pakaiTarifBiasa: !h.pakaiTarifBiasa })
                              }
                              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer border ${
                                h.pakaiTarifBiasa
                                  ? 'bg-[#4FB6F8] text-white border-[#4FB6F8]'
                                  : 'bg-rose-500 text-white border-rose-500'
                              }`}
                              title="Klik untuk ganti antara Tarif Libur 2× dan Tarif Hari Biasa 1×"
                            >
                              {h.pakaiTarifBiasa ? 'Tarif 1×' : 'Tarif 2×'}
                            </button>
                          )}

                          {sortedJadwal.length > 1 && (
                            <button
                              type="button"
                              onClick={() => toggleDate(h.tanggal)}
                              className="p-1 rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. URAIAN, PENANDATANGAN ST & PENANGGUNG JAWAB DAFTAR HADIR */}
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 soft-card rounded-3xl p-6 space-y-4">
                <h3 className="font-extrabold text-base text-[#1E293B]">
                  3. Uraian Kegiatan Lembur &amp; Penandatangan ST
                </h3>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Peruntukan / Kegiatan Lembur (Wajib)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={peruntukan}
                    onChange={(e) => setPeruntukan(e.target.value)}
                    placeholder="Contoh: Monitoring dan evaluasi Pelaksanaan Penjagaan dan Pengelolaan Perlintasan Sebidang KA di wilayah Kabupaten Lampung Selatan"
                    className={inputCls}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Pejabat Penandatangan Surat Tugas (ST)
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
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Tanggal Ditetapkan ST
                    </label>
                    <input
                      type="date"
                      value={tanggalSurat}
                      onChange={(e) => setTanggalSurat(e.target.value)}
                      className={inputCls}
                    />
                  </div>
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

                <details>
                  <summary className="text-xs font-bold text-[#7482D6] cursor-pointer">
                    + Dasar Surat, Sub Kegiatan &amp; Nomor ST (Opsional)
                  </summary>
                  <div className="mt-3 space-y-2.5">
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={nomorSPT}
                        onChange={(e) => setNomorSPT(e.target.value)}
                        placeholder="Nomor ST (00.1.2.3/          /IV.14/2026)"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={subKegiatan}
                        onChange={(e) => setSubKegiatan(e.target.value)}
                        placeholder="Nama Sub Kegiatan"
                        className={inputCls}
                      />
                    </div>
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

              <div className="lg:col-span-5 soft-card rounded-3xl p-6 space-y-3.5">
                <h3 className="font-extrabold text-base text-[#1E293B]">
                  4. Penanggung Jawab Lembur (TTD Daftar Hadir)
                </h3>
                <p className="text-xs text-slate-500">
                  Akan tercetak di bagian bawah setiap lembar Daftar Hadir Jam Kerja Lembur per hari.
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Jabatan Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={penanggungJawabJabatan}
                    onChange={(e) => setPenanggungJawabJabatan(e.target.value)}
                    placeholder="Contoh: Kepala Bidang Sarana Prasarana dan Keselamatan"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Nama Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={penanggungJawabNama}
                    onChange={(e) => setPenanggungJawabNama(e.target.value)}
                    placeholder="Nama Lengkap & Gelar"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">NIP</label>
                  <input
                    type="text"
                    value={penanggungJawabNip}
                    onChange={(e) => setPenanggungJawabNip(e.target.value)}
                    placeholder="NIP Penanggung Jawab"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'tarif' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-[#7482D6] to-[#5B6AC4] text-white p-6 flex flex-wrap items-center justify-between gap-4 border-2 border-[#9CA7E8]/70 shadow-md">
              <div>
                <div className="text-xs font-semibold text-white/85">
                  Total Diterima Lembur ({pegawaiList.length} pegawai • {sortedJadwal.length} hari)
                </div>
                <div className="text-3xl font-extrabold mt-0.5">
                  {formatRupiah(calc.totalBersih)}
                </div>
                <div className="text-xs italic text-white/90 mt-1">
                  Bruto: {formatRupiah(calc.totalKotor)} • PPh: {formatRupiah(calc.totalPph)} •
                  Terbilang: {terbilangRupiah(calc.totalBersih)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pakaiUangMakan}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setPakaiUangMakan(next);
                      syncUangMakanAll(next, uangMakanDefault);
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
                  Pajak PPh 21 (Gol IV 15% • Gol III 5% • Gol II &amp; PPPK 0%)
                </label>
              </div>
            </div>

            {pakaiUangMakan && (
              <div className="soft-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-bold text-[#0F8B8D]">
                  Nominal Uang Makan Lembur per Hari (dikalikan {sortedJadwal.length} hari):
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={uangMakanDefault}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setUangMakanDefault(val);
                    syncUangMakanAll(true, val);
                  }}
                  className="w-36 px-3 py-1.5 rounded-xl bg-[#F4F8FD] border border-[#D2E2F3] font-extrabold text-right"
                />
              </div>
            )}

            <div className="soft-card rounded-3xl p-5 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200">
                    <th className="py-2 pr-3">Nama &amp; Gol</th>
                    <th className="py-2 px-2 text-center">Hari Biasa</th>
                    <th className="py-2 px-2 text-center">Hari Libur</th>
                    <th className="py-2 px-2 text-right">U. Lembur</th>
                    {pakaiUangMakan && <th className="py-2 px-2 w-28 text-right">U. Makan</th>}
                    <th className="py-2 px-2 text-right">Bruto</th>
                    <th className="py-2 px-2 text-right">PPh</th>
                    <th className="py-2 pl-2 text-right">Diterima</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calc.perPegawai.map((row, idx) => (
                    <tr key={row.pegawai.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-[#1E293B]">{row.pegawai.nama}</div>
                        <div className="text-[11px] text-slate-400">
                          {extractShortGolongan(row.pegawai.pangkat)} • {row.totalJam} jam total
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        {row.jamBiasa}j × {formatRupiah(row.tarifBiasa)}
                        <div className="font-bold text-[#1E293B]">
                          {formatRupiah(row.uangBiasa)}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        {row.jamLibur}j × {formatRupiah(row.tarifLibur)}
                        <div className="font-bold text-rose-600">
                          {formatRupiah(row.uangLibur)}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold">
                        {formatRupiah(row.uangLembur)}
                      </td>
                      {pakaiUangMakan && (
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.pegawai.uangMakan}
                            onChange={(e) =>
                              setPegawaiList((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, uangMakan: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="w-full px-2 py-1 rounded-xl bg-[#F4F8FD] border border-[#D2E2F3] text-right font-bold"
                          />
                        </td>
                      )}
                      <td className="py-2.5 px-2 text-right font-semibold">
                        {formatRupiah(row.jumlahKotor)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold">
                        <span className={row.pphPersen > 0 ? 'text-amber-700' : 'text-emerald-600'}>
                          {row.pphPersen > 0 ? formatRupiah(row.potonganPph) : 'Rp 0'}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          {row.pphPersen > 0 ? `PPh ${row.pphPersen}%` : 'Tanpa pajak (0%)'}
                        </div>
                      </td>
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
          <div className="soft-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base text-[#1E293B]">Foto Kegiatan Lembur</h3>
                <p className="text-xs text-slate-500">
                  Unggah dokumentasi pelaksanaan kerja lembur (2 foto per lembar A4 siap cetak).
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
              <div className="p-8 rounded-2xl bg-[#F8FBFF] border border-dashed border-[#B7D6F5] text-center text-xs text-slate-500">
                Belum ada foto lembur. Anda bisa unggah sekarang atau langsung di halaman cetak.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {fotoLembur.map((f, idx) => (
                  <div key={f.id} className="rounded-2xl border border-[#C8DCF2] bg-white overflow-hidden">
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
                        className="w-full px-3 py-1.5 rounded-xl bg-[#F4F8FD] border border-[#D2E2F3] text-xs font-semibold"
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
        <div className="soft-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#F4F8FD] border border-[#D2E2F3] text-slate-600 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <div className="flex items-center gap-2.5">
            {step !== 'foto' && (
              <button
                type="button"
                onClick={() => setStep(step === 'utama' ? 'tarif' : 'foto')}
                className="soft-pill px-5 py-2.5 rounded-full bg-[#EAF6FF] text-[#1C7ED6] border border-[#BFE0FA] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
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
