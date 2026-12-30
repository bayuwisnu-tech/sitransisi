import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import type {
  BidangId,
  DpaBelanjaItem,
  LemburRecord,
  MasterData,
  MekanismePencairan,
  NotaDinasItem,
  NotaDinasRecord,
  SpjRecord,
  UserSession,
} from '../types';
import {
  formatRupiah,
  hitungBiayaLembur,
  hitungTotalBiaya,
  terbilangRupiah,
  todayISO,
} from '../utils/format';
import { api } from '../utils/api';

interface NotaDinasFormPageProps {
  user: UserSession;
  master: MasterData;
  spjList: SpjRecord[];
  lemburList: LemburRecord[];
  initialNota?: NotaDinasRecord | null;
  onClose: () => void;
  onSaved: (nota: NotaDinasRecord) => void;
}

const BULAN_LIST = [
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

const MEKANISME_LIST: { id: MekanismePencairan; label: string; desc: string }[] = [
  { id: 'UP', label: 'UP', desc: 'Uang Persediaan' },
  { id: 'GU', label: 'GU', desc: 'Ganti Uang' },
  { id: 'TU', label: 'TU', desc: 'Tambah Uang' },
  { id: 'LS', label: 'LS', desc: 'Langsung' },
];

export const NotaDinasFormPage: React.FC<NotaDinasFormPageProps> = ({
  user,
  master,
  spjList,
  lemburList,
  initialNota,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(initialNota);
  const isAdmin = user.role === 'super_admin' || user.role === 'admin_sekretariat';

  const nowDate = todayISO();
  const [bidangId, setBidangId] = useState<BidangId>(initialNota?.bidangId || user.bidangId);
  const bidangObj = master.bidangList.find((b) => b.id === bidangId) || master.bidangList[0];
  const pptkMaster = master.instansi.pptk?.[bidangId];

  const [tanggalNota, setTanggalNota] = useState(initialNota?.tanggalNota || nowDate);
  const [bulanPencairan, setBulanPencairan] = useState<number>(
    initialNota?.bulanPencairan || Number(nowDate.slice(5, 7)) || 12
  );
  const [tahunAnggaran, setTahunAnggaran] = useState<number>(
    initialNota?.tahunAnggaran || Number(nowDate.slice(0, 4)) || new Date().getFullYear()
  );

  const [kodeKlasifikasi, setKodeKlasifikasi] = useState(initialNota?.kodeKlasifikasi || '900');
  const [nomorUrut, setNomorUrut] = useState(initialNota?.nomorUrut ?? '');
  const [kodeOpd, setKodeOpd] = useState(initialNota?.kodeOpd || 'IV.14');
  const [sifat, setSifat] = useState(initialNota?.sifat || 'Penting');
  const [lampiran, setLampiran] = useState(initialNota?.lampiran || '1 (satu) berkas');
  const [namaSubKegiatan, setNamaSubKegiatan] = useState(
    initialNota?.namaSubKegiatan || bidangObj.subKegiatan
  );
  const [mekanismeDefault, setMekanismeDefault] = useState<MekanismePencairan>(
    initialNota?.mekanismeDefault || 'GU'
  );
  const [ythTujuan, setYthTujuan] = useState(
    (
      initialNota?.ythTujuan ||
      'Pengguna Anggaran / Kuasa Pengguna Anggaran (PA/KPA) Dinas Perhubungan Kab. Lampung Selatan'
    )
      .replace(/\s*Cq\.\s*Kasubag Perencanaan dan Keuangan/gi, '')
      .trim()
  );
  const [hal, setHal] = useState(
    initialNota?.hal ||
      'Usulan Pencairan Dana Belanja Perjalanan Dinas (SPPD) dan Belanja Lembur'
  );
  const [tembusanText, setTembusanText] = useState(
    (
      initialNota?.tembusan || [
        'Pejabat Penatausahaan Keuangan (PPK-SKPD)',
        'Bendahara Pengeluaran',
      ]
    )
      .map((t) => t.replace(/\s*\/\s*Bendahara Pengeluaran Pembantu/gi, '').trim())
      .join('\n')
  );

  const [pptkNama, setPptkNama] = useState(initialNota?.pptkNama || pptkMaster?.nama || '');
  const [pptkNip, setPptkNip] = useState(initialNota?.pptkNip || pptkMaster?.nip || '');
  const [pptkPangkat, setPptkPangkat] = useState(
    initialNota?.pptkPangkat ?? pptkMaster?.pangkat ?? ''
  );
  const [pptkJabatan, setPptkJabatan] = useState(
    initialNota?.pptkJabatan || pptkMaster?.jabatan || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)'
  );

  const dpaOptions = useMemo<DpaBelanjaItem[]>(() => {
    const all = master.dpaBelanja || [];
    return all.filter(
      (d) => !d.bidangId || d.bidangId === 'all' || d.bidangId === bidangId
    );
  }, [master.dpaBelanja, bidangId]);

  const buildInitialTwoRows = (options: DpaBelanjaItem[], defaultKode: string, mek: MekanismePencairan): NotaDinasItem[] => {
    const sppdDpa = options.find(
      (d) =>
        d.jenisBelanja.toLowerCase().includes('perjalanan dinas') ||
        d.kodeRekening.includes('5.1.02.04.')
    );
    const lemburDpa = options.find(
      (d) =>
        d.jenisBelanja.toLowerCase().includes('lembur') ||
        d.kodeRekening.includes('00071') ||
        d.kodeRekening.includes('0071')
    );
    const first = sppdDpa || options[0];
    const second =
      (lemburDpa && lemburDpa.id !== first?.id ? lemburDpa : null) ||
      options.find((d) => d.id !== first?.id);

    const row1: NotaDinasItem = first
      ? {
          id: 'row-1',
          kodeRekening: first.kodeRekening,
          jenisBelanja: first.jenisBelanja,
          uraian: first.uraianRincian,
          mekanisme: mek,
          jumlah: 0,
        }
      : {
          id: 'row-1',
          kodeRekening: defaultKode,
          jenisBelanja: 'Belanja Perjalanan Dinas (SPPD)',
          uraian: `Belanja Perjalanan Dinas (SPPD) Bulan ${BULAN_LIST[(Number(nowDate.slice(5, 7)) || 1) - 1]} ${nowDate.slice(0, 4)}`,
          mekanisme: mek,
          jumlah: 0,
        };

    const row2: NotaDinasItem = second
      ? {
          id: 'row-2',
          kodeRekening: second.kodeRekening,
          jenisBelanja: second.jenisBelanja,
          uraian: second.uraianRincian,
          mekanisme: mek,
          jumlah: 0,
        }
      : {
          id: 'row-2',
          kodeRekening: '2.15.01.2.06.09.5.1.02.02.01.0071',
          jenisBelanja: 'Belanja Lembur',
          uraian: `Belanja Uang Lembur & Uang Makan Lembur Bulan ${BULAN_LIST[(Number(nowDate.slice(5, 7)) || 1) - 1]} ${nowDate.slice(0, 4)}`,
          mekanisme: mek,
          jumlah: 0,
        };

    return [row1, row2];
  };

  const [manualRows, setManualRows] = useState<Record<string, boolean>>({});

  const [rincianBelanja, setRincianBelanja] = useState<NotaDinasItem[]>(() => {
    if (initialNota?.rincianBelanja?.length) return initialNota.rincianBelanja;
    const initOpts = (master.dpaBelanja || []).filter(
      (d) => !d.bidangId || d.bidangId === 'all' || d.bidangId === (initialNota?.bidangId || user.bidangId)
    );
    return buildInitialTwoRows(initOpts, bidangObj.kodeRekening, 'GU');
  });

  const findMatchedDpaId = (row: NotaDinasItem): string => {
    const exactByBoth = dpaOptions.find(
      (d) =>
        d.kodeRekening.trim().toLowerCase() === row.kodeRekening.trim().toLowerCase() &&
        d.jenisBelanja.trim().toLowerCase() === row.jenisBelanja.trim().toLowerCase()
    );
    if (exactByBoth) return exactByBoth.id;
    const byJenis = dpaOptions.find(
      (d) => d.jenisBelanja.trim().toLowerCase() === row.jenisBelanja.trim().toLowerCase()
    );
    if (byJenis) return byJenis.id;
    return '';
  };

  const handleSelectDpaForRow = (idx: number, rowId: string, selectedVal: string) => {
    if (selectedVal === '__manual__') {
      setManualRows((prev) => ({ ...prev, [rowId]: true }));
      return;
    }
    setManualRows((prev) => ({ ...prev, [rowId]: false }));
    if (!selectedVal) return;
    const dpa = dpaOptions.find((d) => d.id === selectedVal);
    if (!dpa) return;
    setRincianBelanja((prev) =>
      prev.map((x, i) =>
        i === idx
          ? {
              ...x,
              kodeRekening: dpa.kodeRekening,
              jenisBelanja: dpa.jenisBelanja,
              uraian: dpa.uraianRincian,
            }
          : x
      )
    );
    if (dpa.subKegiatan && !namaSubKegiatan.trim()) {
      setNamaSubKegiatan(dpa.subKegiatan);
    }
  };

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [autoNotice, setAutoNotice] = useState('');

  const handleSwitchBidang = (nextBidang: BidangId) => {
    setBidangId(nextBidang);
    const bObj = master.bidangList.find((b) => b.id === nextBidang);
    const pObj = master.instansi.pptk?.[nextBidang];
    if (bObj) setNamaSubKegiatan(bObj.subKegiatan);
    if (pObj) {
      setPptkNama(pObj.nama || '');
      setPptkNip(pObj.nip || '');
      setPptkPangkat(pObj.pangkat || '');
      setPptkJabatan(pObj.jabatan || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)');
    }
  };

  // Auto-calculate total SPPD & Lembur for selected Bidang + Month + Year!
  const handleAutoPull = () => {
    const ym = `${tahunAnggaran}-${String(bulanPencairan).padStart(2, '0')}`;
    const bulanNama = BULAN_LIST[bulanPencairan - 1] || '';

    const sppdMatched = spjList.filter(
      (s) => s.bidangId === bidangId && String(s.tanggalBerangkat || s.tanggalSurat).startsWith(ym)
    );
    const totalSppd = sppdMatched.reduce((sum, s) => sum + hitungTotalBiaya(s).grandTotal, 0);

    const lemburMatched = lemburList.filter(
      (l) => l.bidangId === bidangId && String(l.tanggalMulai || l.tanggalSurat).startsWith(ym)
    );
    const totalLembur = lemburMatched.reduce((sum, l) => sum + hitungBiayaLembur(l).totalBersih, 0);

    const sppdDpa = dpaOptions.find(
      (d) =>
        d.jenisBelanja.toLowerCase().includes('perjalanan dinas') ||
        d.kodeRekening.includes('5.1.02.04.')
    );
    const lemburDpa = dpaOptions.find(
      (d) =>
        d.jenisBelanja.toLowerCase().includes('lembur') ||
        d.kodeRekening.includes('00071') ||
        d.kodeRekening.includes('0071')
    );

    const nextRows: NotaDinasItem[] = [];
    if (totalSppd > 0 || sppdMatched.length > 0) {
      nextRows.push({
        id: `sppd-${Date.now()}`,
        kodeRekening: sppdDpa?.kodeRekening || sppdMatched[0]?.kodeRekening || bidangObj.kodeRekening,
        jenisBelanja: sppdDpa?.jenisBelanja || 'Belanja Perjalanan Dinas (SPPD)',
        uraian: `${sppdDpa?.uraianRincian || 'Belanja Perjalanan Dinas (SPPD)'} (${sppdMatched.length} berkas SPPD) Bulan ${bulanNama} ${tahunAnggaran}`,
        mekanisme: mekanismeDefault,
        jumlah: totalSppd,
      });
    }
    if (totalLembur > 0 || lemburMatched.length > 0) {
      nextRows.push({
        id: `lembur-${Date.now() + 1}`,
        kodeRekening:
          lemburDpa?.kodeRekening ||
          lemburMatched[0]?.kodeRekening ||
          '2.15.01.2.06.09.5.1.02.02.01.0071',
        jenisBelanja: lemburDpa?.jenisBelanja || 'Belanja Lembur',
        uraian: `${lemburDpa?.uraianRincian || 'Belanja Uang Lembur & Uang Makan Lembur'} (${lemburMatched.length} berkas Lembur) Bulan ${bulanNama} ${tahunAnggaran}`,
        mekanisme: mekanismeDefault,
        jumlah: totalLembur,
      });
    }

    if (nextRows.length === 0) {
      setAutoNotice(
        `Belum ditemukan data SPPD atau Lembur untuk ${bidangObj.nama} pada Bulan ${bulanNama} ${tahunAnggaran}. Anda tetap dapat mengisi rincian secara manual.`
      );
      return;
    }

    setRincianBelanja(nextRows);
    const jenisList = nextRows.map((r) => r.jenisBelanja).join(' dan ');
    setHal(`Usulan Pencairan Dana ${jenisList} Bulan ${bulanNama} ${tahunAnggaran}`);
    setAutoNotice(
      `Berhasil menarik otomatis ${sppdMatched.length} berkas SPPD (${formatRupiah(totalSppd)}) dan ${lemburMatched.length} berkas Lembur (${formatRupiah(totalLembur)}) untuk ${bidangObj.nama} — ${bulanNama} ${tahunAnggaran}!`
    );
  };

  const grandTotal = useMemo(
    () => rincianBelanja.reduce((s, r) => s + (Number(r.jumlah) || 0), 0),
    [rincianBelanja]
  );

  const nomorPreview = `${kodeKlasifikasi || '900'}/${nomorUrut.trim() ? nomorUrut.trim() : '          '}/${kodeOpd || 'IV.14'}/${tahunAnggaran}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validRows = rincianBelanja.filter((r) => r.jenisBelanja.trim() || r.jumlah > 0);
    if (validRows.length === 0) {
      setError('Tambahkan minimal 1 baris rincian belanja yang diusulkan.');
      return;
    }

    const payload: Partial<NotaDinasRecord> = {
      bidangId,
      kodeKlasifikasi: kodeKlasifikasi.trim() || '900',
      nomorUrut: nomorUrut.trim() ? nomorUrut.trim() : '          ',
      kodeOpd: kodeOpd.trim() || 'IV.14',
      nomorNota: nomorPreview,
      tanggalNota,
      bulanPencairan,
      tahunAnggaran,
      sifat: sifat.trim() || 'Penting',
      lampiran: lampiran.trim() || '1 (satu) berkas',
      hal: hal.trim(),
      ythTujuan: ythTujuan.trim(),
      dariPengirim: `Pejabat Pelaksana Teknis Kegiatan (PPTK) Sub Kegiatan ${namaSubKegiatan.trim()} — ${bidangObj.nama}`,
      tembusan: tembusanText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      namaSubKegiatan: namaSubKegiatan.trim() || bidangObj.subKegiatan,
      mekanismeDefault,
      rincianBelanja: validRows,
      pptkNama: pptkNama.trim() || '-',
      pptkNip: pptkNip.trim() || '-',
      pptkPangkat: pptkPangkat.trim(),
      pptkJabatan: pptkJabatan.trim() || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)',
    };

    setSaving(true);
    try {
      const res =
        isEdit && initialNota
          ? await api.updateNotaDinas(initialNota.id, payload)
          : await api.createNotaDinas(payload);
      onSaved(res.notaDinas);
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan Nota Dinas.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-4 py-2.5 rounded-2xl bg-[#F4F8FD] border border-transparent focus:bg-white focus:border-[#4FB6F8] focus:ring-4 focus:ring-[#4FB6F8]/15 focus:outline-none text-sm font-semibold text-[#1E293B] transition';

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
            <div className="text-xs font-bold text-[#0F8B8D]">
              {isEdit ? 'Edit Nota Dinas' : 'Buat Nota Dinas Baru'} • {bidangObj.nama}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              Nota Dinas Pengajuan Pencairan Anggaran
            </h2>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 1. Periode Pencairan, Bidang & Tarik Otomatis */}
        <div style={{ borderTopColor: '#53D3D1' }} className="soft-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-[#1E293B]">
                1. Periode Usulan Pencairan &amp; Mekanisme (UP / GU / TU / LS)
              </h3>
              <p className="text-xs text-slate-400">
                Tahun pada Nomor Nota Dinas &amp; Tahun Anggaran otomatis berubah mengikuti tahun yang dipilih.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoPull}
              className="soft-pill px-4 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Tarik Otomatis SPPD &amp; Lembur Bulan Ini
            </button>
          </div>

          {autoNotice && (
            <div className="p-3.5 rounded-2xl bg-[#EBFBF9] border border-[#53D3D1]/50 text-[#0F8B8D] text-xs font-bold">
              {autoNotice}
            </div>
          )}

          {isAdmin && !isEdit && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {master.bidangList.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSwitchBidang(b.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold cursor-pointer transition ${
                    bidangId === b.id
                      ? 'bg-[#0F8B8D] text-white border border-[#0F8B8D] shadow-xs'
                      : 'bg-[#EFF5FC] text-slate-700 border border-[#C0D5EC] hover:bg-[#E2EEF9]'
                  }`}
                >
                  {b.nama}
                </button>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Bulan Pencairan</label>
              <select
                value={bulanPencairan}
                onChange={(e) => setBulanPencairan(Number(e.target.value))}
                className={inputCls}
              >
                {BULAN_LIST.map((b, idx) => (
                  <option key={b} value={idx + 1}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Tahun Anggaran (Otomatis)
              </label>
              <input
                type="number"
                min={2024}
                max={2040}
                value={tahunAnggaran}
                onChange={(e) => setTahunAnggaran(Number(e.target.value) || new Date().getFullYear())}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Tanggal Nota Dinas
              </label>
              <input
                type="date"
                value={tanggalNota}
                onChange={(e) => {
                  const val = e.target.value;
                  setTanggalNota(val);
                  if (val.length >= 4) {
                    const y = Number(val.slice(0, 4));
                    if (y >= 2024 && y <= 2040) setTahunAnggaran(y);
                  }
                }}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Mekanisme Pencairan
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {MEKANISME_LIST.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={m.desc}
                    onClick={() => {
                      setMekanismeDefault(m.id);
                      setRincianBelanja((prev) => prev.map((r) => ({ ...r, mekanisme: m.id })));
                    }}
                    className={`py-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                      mekanismeDefault === m.id
                        ? 'bg-[#4FB6F8] text-white border border-[#2F98E6] shadow-xs'
                        : 'bg-[#EFF5FC] text-slate-700 border border-[#C0D5EC] hover:bg-[#E2EEF9]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Nama Sub Kegiatan
              </label>
              <input
                type="text"
                required
                value={namaSubKegiatan}
                onChange={(e) => setNamaSubKegiatan(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Nomor Urut / Klasifikasi
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={kodeKlasifikasi}
                  onChange={(e) => setKodeKlasifikasi(e.target.value)}
                  placeholder="900"
                  className="w-20 px-3 py-2.5 rounded-2xl bg-[#F4F8FD] text-xs font-bold"
                />
                <input
                  type="text"
                  value={nomorUrut}
                  onChange={(e) => setNomorUrut(e.target.value)}
                  placeholder="No. Urut (opsional)"
                  className="flex-1 px-3 py-2.5 rounded-2xl bg-[#F4F8FD] text-xs font-bold"
                />
                <input
                  type="text"
                  value={kodeOpd}
                  onChange={(e) => setKodeOpd(e.target.value)}
                  placeholder="IV.14"
                  className="w-20 px-3 py-2.5 rounded-2xl bg-[#F4F8FD] text-xs font-bold"
                />
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                Preview: {nomorPreview}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Sifat &amp; Lampiran</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={sifat}
                  onChange={(e) => setSifat(e.target.value)}
                  className="px-3 py-2.5 rounded-2xl bg-[#F4F8FD] text-xs font-bold"
                />
                <input
                  type="text"
                  value={lampiran}
                  onChange={(e) => setLampiran(e.target.value)}
                  className="px-3 py-2.5 rounded-2xl bg-[#F4F8FD] text-xs font-bold"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Yth. (Tujuan Nota Dinas)
              </label>
              <input
                type="text"
                value={ythTujuan}
                onChange={(e) => setYthTujuan(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Hal (Perihal Usulan Pencairan)
              </label>
              <input
                type="text"
                required
                value={hal}
                onChange={(e) => setHal(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* 2. Tabel Rincian Usulan Pencairan Tiap Jenis Belanja */}
        <div style={{ borderTopColor: '#4FB6F8' }} className="soft-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-extrabold text-base text-[#1E293B]">
                  2. Rincian Usulan Pencairan per Jenis Belanja
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EBFBF9] text-[#0F8B8D] text-[10px] font-bold">
                  {dpaOptions.length} Rekening DPA SIPD Tersedia
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Tampil awal 2 rincian dan bisa ditambah kapan saja. Cukup pilih <strong>Jenis Belanja</strong> dari data DPA SIPD — <strong>Kode Rekening</strong> &amp; <strong>Uraian Rincian</strong> otomatis terisi.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setRincianBelanja((prev) => [
                  ...prev,
                  {
                    id: `item-${Date.now()}`,
                    kodeRekening: '',
                    jenisBelanja: '',
                    uraian: '',
                    mekanisme: mekanismeDefault,
                    jumlah: 0,
                  },
                ])
              }
              className="soft-pill px-4 py-2 rounded-full bg-[#EAF6FF] hover:bg-[#4FB6F8] text-[#1C7ED6] hover:text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Jenis Belanja
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-2 w-8">No</th>
                  <th className="py-2 px-2 w-64">Jenis Belanja (Pilih dari DPA SIPD)</th>
                  <th className="py-2 px-2 w-52">Kode Rekening (Otomatis)</th>
                  <th className="py-2 px-2 min-w-[220px]">Uraian Rincian (Otomatis)</th>
                  <th className="py-2 px-2 w-24">Mekanisme</th>
                  <th className="py-2 px-2 w-36 text-right">Jumlah (Rp)</th>
                  <th className="py-2 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {rincianBelanja.map((row, idx) => {
                  const matchedId = findMatchedDpaId(row);
                  const isManual =
                    manualRows[row.id] || (Boolean(row.jenisBelanja.trim()) && !matchedId);
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="py-3 pr-2 font-bold text-slate-400">{idx + 1}.</td>
                      <td className="py-2 px-2 space-y-1.5">
                        <select
                          value={isManual ? '__manual__' : matchedId}
                          onChange={(e) => handleSelectDpaForRow(idx, row.id, e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border border-[#C0D5EC] focus:bg-white focus:border-[#0F8B8D] font-bold text-[#1E293B]"
                        >
                          <option value="">-- Pilih Jenis Belanja DPA SIPD --</option>
                          {dpaOptions.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.jenisBelanja}
                            </option>
                          ))}
                          <option value="__manual__">✏️ Input Manual / Belanja Lainnya...</option>
                        </select>
                        {isManual && (
                          <input
                            type="text"
                            value={row.jenisBelanja}
                            onChange={(e) =>
                              setRincianBelanja((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, jenisBelanja: e.target.value } : x
                                )
                              )
                            }
                            placeholder="Ketik nama jenis belanja..."
                            className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-[#4FB6F8] font-bold text-[#1E293B]"
                          />
                        )}
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.kodeRekening}
                          onChange={(e) =>
                            setRincianBelanja((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, kodeRekening: e.target.value } : x
                              )
                            )
                          }
                          placeholder="Otomatis dari DPA SIPD"
                          className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border border-[#C0D5EC] focus:bg-white font-mono text-[11px] font-semibold text-[#1E293B]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.uraian}
                          onChange={(e) =>
                            setRincianBelanja((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, uraian: e.target.value } : x))
                            )
                          }
                          placeholder="Otomatis dari DPA SIPD (bisa disesuaikan)..."
                          className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border border-[#C0D5EC] focus:bg-white text-[#1E293B]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={row.mekanisme}
                          onChange={(e) =>
                            setRincianBelanja((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? { ...x, mekanisme: e.target.value as MekanismePencairan }
                                  : x
                              )
                            )
                          }
                          className="w-full px-2 py-2 rounded-xl bg-[#EFF5FC] border border-[#C0D5EC] font-extrabold text-[#1C7ED6]"
                        >
                          {MEKANISME_LIST.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={row.jumlah}
                          onChange={(e) =>
                            setRincianBelanja((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, jumlah: Number(e.target.value) } : x
                              )
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border border-[#C0D5EC] focus:bg-white text-right font-extrabold text-[#1E293B]"
                        />
                      </td>
                      <td className="py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setRincianBelanja((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-gradient-to-r from-[#0B2A4A] to-[#164575] text-white p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] text-white/75 font-semibold">
                JUMLAH TOTAL USULAN PENCAIRAN
              </div>
              <div className="text-xs italic text-[#53D3D1] mt-0.5">
                Terbilang: {terbilangRupiah(grandTotal)}
              </div>
            </div>
            <div className="text-2xl font-extrabold">{formatRupiah(grandTotal)}</div>
          </div>
        </div>

        {/* 3. Penandatangan PPTK & Tembusan */}
        <div style={{ borderTopColor: '#7482D6' }} className="soft-card rounded-3xl p-6 grid sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h3 className="font-extrabold text-sm text-[#1E293B]">
              3. Pejabat Pelaksana Teknis Kegiatan (PPTK) Penandatangan
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <label className="text-[11px] font-bold text-slate-400">Nama PPTK</label>
                <input
                  type="text"
                  value={pptkNama}
                  onChange={(e) => setPptkNama(e.target.value)}
                  className={`mt-1 ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400">Pangkat / Golongan</label>
                <input
                  type="text"
                  value={pptkPangkat}
                  onChange={(e) => setPptkPangkat(e.target.value)}
                  className={`mt-1 ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400">NIP PPTK</label>
                <input
                  type="text"
                  value={pptkNip}
                  onChange={(e) => setPptkNip(e.target.value)}
                  className={`mt-1 ${inputCls}`}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-extrabold text-sm text-[#1E293B]">
              Tembusan (1 baris = 1 poin)
            </h3>
            <textarea
              rows={4}
              value={tembusanText}
              onChange={(e) => setTembusanText(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Submit Footer */}
        <div className="soft-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 border border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#F4F8FD] text-slate-600 font-bold text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="soft-pill px-6 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan & Buka Nota Dinas Siap Cetak'}
          </button>
        </div>
      </form>
    </div>
  );
};
