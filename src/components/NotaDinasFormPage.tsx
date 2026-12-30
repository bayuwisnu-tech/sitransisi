import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Plus,
  Search,
  Sparkles,
  Trash2,
  AlertTriangle,
  X,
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

interface DpaBelanjaComboboxProps {
  value: string;
  options: DpaBelanjaItem[];
  onChangeText: (text: string) => void;
  onSelectDpa: (item: DpaBelanjaItem) => void;
}

const DpaBelanjaCombobox: React.FC<DpaBelanjaComboboxProps> = ({
  value,
  options,
  onChangeText,
  onSelectDpa,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [menuRect, setMenuRect] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 280 && rect.top > 280;
    const menuWidth = Math.min(Math.max(rect.width, 380), window.innerWidth - 24);
    const left = Math.min(rect.left, window.innerWidth - menuWidth - 12);
    setMenuRect({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(12, left),
      width: menuWidth,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    const onClickOutside = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      setIsTyping(false);
    };
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = (isTyping ? query : '').trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (d) =>
        d.jenisBelanja.toLowerCase().includes(q) ||
        d.kodeRekening.toLowerCase().includes(q) ||
        d.uraianRincian.toLowerCase().includes(q) ||
        (d.subKegiatan || '').toLowerCase().includes(q)
    );
  }, [options, query, isTyping]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [filtered.length, query, open]);

  const pickItem = (item: DpaBelanjaItem) => {
    onSelectDpa(item);
    setQuery(item.jenisBelanja);
    setIsTyping(false);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <Search className="w-3.5 h-3.5 text-[#0F8B8D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={isTyping ? query : value}
        onFocus={() => {
          setQuery(value);
          setIsTyping(false);
          setOpen(true);
        }}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          setIsTyping(true);
          onChangeText(val);
          if (!open) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
            setOpen(true);
            return;
          }
          if (!open) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightIdx((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightIdx((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter' && filtered[highlightIdx]) {
            e.preventDefault();
            pickItem(filtered[highlightIdx]);
          } else if (e.key === 'Escape') {
            setOpen(false);
            setIsTyping(false);
          }
        }}
        placeholder="Ketik / cari Jenis Belanja DPA..."
        className="w-full pl-8 pr-12 py-2 rounded-xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] focus:bg-white focus:border-[#0F8B8D] focus:ring-3 focus:ring-[#0F8B8D]/15 focus:outline-none text-[13px] font-bold text-[#0F172A] placeholder:font-semibold placeholder:text-slate-400 transition"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
        {value && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              onChangeText('');
              setQuery('');
              setIsTyping(true);
              setOpen(true);
              inputRef.current?.focus();
            }}
            className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
            title="Hapus & cari ulang"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            if (open) {
              setOpen(false);
              setIsTyping(false);
            } else {
              setQuery(value);
              setIsTyping(false);
              setOpen(true);
              inputRef.current?.focus();
            }
          }}
          className="p-1 rounded-md text-slate-500 hover:text-[#0F8B8D] cursor-pointer"
          title="Tampilkan daftar DPA SIPD"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open &&
        menuRect &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: menuRect.openUp ? undefined : menuRect.top,
              bottom: menuRect.openUp ? window.innerHeight - menuRect.top : undefined,
              left: menuRect.left,
              width: menuRect.width,
              zIndex: 9999,
            }}
            className="rounded-2xl bg-white border-2 border-[#7CC8FA] shadow-[0_18px_40px_rgba(11,42,74,0.22)] overflow-hidden"
          >
            <div className="px-3.5 py-2 bg-[#EFF6FF] border-b border-[#C7DFF7] flex items-center justify-between text-[11px] font-bold text-[#0B2A4A]">
              <span>Pilih Jenis Belanja dari DPA SIPD ({filtered.length})</span>
              <span className="text-[#0F8B8D]">Ketik untuk menyaring</span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <div className="p-4 text-xs font-semibold text-slate-600">
                  Tidak ada yang cocok di daftar DPA SIPD. Anda tetap bisa langsung mengetik manual:{' '}
                  <strong className="text-[#0F172A]">"{query}"</strong>
                </div>
              ) : (
                filtered.map((item, i) => {
                  const isSelected =
                    item.jenisBelanja.trim().toLowerCase() === value.trim().toLowerCase();
                  const isHighlighted = i === highlightIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setHighlightIdx(i)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pickItem(item);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#E6F4FF]'
                          : isHighlighted
                            ? 'bg-[#F1F8FE]'
                            : 'bg-white hover:bg-[#F1F8FE]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-[13px] text-[#0F172A] leading-snug">
                          {item.jenisBelanja}
                        </div>
                        <span className="shrink-0 font-mono font-bold text-[11px] px-2 py-0.5 rounded-md bg-[#EBFBF9] text-[#0F8B8D] border border-[#B5E8E6]">
                          {item.kodeRekening}
                        </span>
                      </div>
                      {item.uraianRincian &&
                        item.uraianRincian.trim().toLowerCase() !==
                          item.jenisBelanja.trim().toLowerCase() && (
                          <div className="mt-1 text-[11px] font-semibold text-slate-700 leading-snug">
                            Uraian: {item.uraianRincian}
                          </div>
                        )}
                      {item.subKegiatan && (
                        <div className="mt-0.5 text-[10px] font-semibold text-slate-500 truncate">
                          Sub Kegiatan: {item.subKegiatan}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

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
  const canSwitchBidang = user.role === 'super_admin';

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
  const [subKegiatanList, setSubKegiatanList] = useState<string[]>(() => {
    if (initialNota?.subKegiatanList && initialNota.subKegiatanList.length > 0) {
      return initialNota.subKegiatanList;
    }
    if (initialNota?.namaSubKegiatan?.trim()) {
      return initialNota.namaSubKegiatan
        .split(/\s*;\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [bidangObj.subKegiatan];
  });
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
    initialNota?.pptkJabatan ||
      pptkMaster?.jabatan ||
      (bidangId === 'sekretariat' ? 'Sekretaris' : 'Pejabat Pelaksana Teknis Kegiatan (PPTK)')
  );

  const dpaOptions = useMemo<DpaBelanjaItem[]>(() => {
    const all = master.dpaBelanja || [];
    const own = all.filter((d) => d.bidangId === bidangId);
    // Jika bidang sudah generate DPA SIPD sendiri, tampilkan DPA bidang tersebut sebagai prioritas utama
    if (own.length > 0) return own;
    return all.filter((d) => !d.bidangId || d.bidangId === 'all');
  }, [master.dpaBelanja, bidangId]);

  const dpaSubKegiatanSuggestions = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const d of dpaOptions) {
      if (d.subKegiatan?.trim()) set.add(d.subKegiatan.trim());
    }
    if (bidangObj.subKegiatan) set.add(bidangObj.subKegiatan);
    return Array.from(set);
  }, [dpaOptions, bidangObj.subKegiatan]);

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

  const [rincianBelanja, setRincianBelanja] = useState<NotaDinasItem[]>(() => {
    if (initialNota?.rincianBelanja?.length) return initialNota.rincianBelanja;
    const initOpts = (master.dpaBelanja || []).filter(
      (d) => !d.bidangId || d.bidangId === 'all' || d.bidangId === (initialNota?.bidangId || user.bidangId)
    );
    return buildInitialTwoRows(initOpts, bidangObj.kodeRekening, 'GU');
  });

  const handleApplyDpaToRow = (idx: number, dpa: DpaBelanjaItem) => {
    setRincianBelanja((prev) =>
      prev.map((x, i) =>
        i === idx
          ? {
              ...x,
              kodeRekening: dpa.kodeRekening,
              jenisBelanja: dpa.jenisBelanja,
              uraian: dpa.uraianRincian,
              subKegiatan: dpa.subKegiatan || x.subKegiatan,
            }
          : x
      )
    );
    if (dpa.subKegiatan?.trim()) {
      const incomingSub = dpa.subKegiatan.trim();
      setSubKegiatanList((prev) => {
        const cleaned = prev.map((s) => s.trim()).filter(Boolean);
        const already = cleaned.some((s) => s.toLowerCase() === incomingSub.toLowerCase());
        if (already) return prev;
        if (
          cleaned.length === 0 ||
          (cleaned.length === 1 && cleaned[0] === bidangObj.subKegiatan)
        ) {
          return [incomingSub];
        }
        return [...cleaned, incomingSub];
      });
    }
  };

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [autoNotice, setAutoNotice] = useState('');

  const handleSwitchBidang = (nextBidang: BidangId) => {
    setBidangId(nextBidang);
    const bObj = master.bidangList.find((b) => b.id === nextBidang);
    const pObj = master.instansi.pptk?.[nextBidang];
    if (bObj) setSubKegiatanList([bObj.subKegiatan]);
    if (pObj) {
      setPptkNama(pObj.nama || '');
      setPptkNip(pObj.nip || '');
      setPptkPangkat(pObj.pangkat || '');
      setPptkJabatan(
        pObj.jabatan ||
          (nextBidang === 'sekretariat' ? 'Sekretaris' : 'Pejabat Pelaksana Teknis Kegiatan (PPTK)')
      );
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

    const cleanedSubList = subKegiatanList.map((s) => s.trim()).filter(Boolean);
    const finalSubList = cleanedSubList.length > 0 ? cleanedSubList : [bidangObj.subKegiatan];
    const joinedSubKeg = finalSubList.join('; ');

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
      dariPengirim:
        finalSubList.length > 1
          ? `Pejabat Pelaksana Teknis Kegiatan (PPTK) — ${bidangObj.nama}`
          : `Pejabat Pelaksana Teknis Kegiatan (PPTK) Sub Kegiatan ${joinedSubKeg} — ${bidangObj.nama}`,
      tembusan: tembusanText
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
      namaSubKegiatan: joinedSubKeg,
      subKegiatanList: finalSubList,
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

          {canSwitchBidang && !isEdit && (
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

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
            <div className="sm:col-span-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-600">
                  Nama Sub Kegiatan ({subKegiatanList.length}) — Bisa lebih dari 1
                </label>
                <button
                  type="button"
                  onClick={() => setSubKegiatanList((prev) => [...prev, ''])}
                  className="soft-pill px-3 py-1 rounded-full bg-[#EBFBF9] hover:bg-[#0F8B8D] text-[#0F8B8D] hover:text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Tambah Sub Kegiatan
                </button>
              </div>
              <datalist id="dpa-subkeg-suggestions">
                {dpaSubKegiatanSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <div className="space-y-2">
                {subKegiatanList.map((sub, sIdx) => (
                  <div key={sIdx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#EAF6FF] text-[#1C7ED6] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      {sIdx + 1}
                    </span>
                    <input
                      type="text"
                      list="dpa-subkeg-suggestions"
                      required={sIdx === 0}
                      value={sub}
                      onChange={(e) =>
                        setSubKegiatanList((prev) =>
                          prev.map((v, i) => (i === sIdx ? e.target.value : v))
                        )
                      }
                      placeholder="Ketik atau pilih Sub Kegiatan dari DPA SIPD..."
                      className={inputCls}
                    />
                    {subKegiatanList.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSubKegiatanList((prev) => prev.filter((_, i) => i !== sIdx))
                        }
                        className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200 cursor-pointer shrink-0"
                        title="Hapus Sub Kegiatan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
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
                <tr className="text-left text-[#334155] font-bold border-b-2 border-[#C5D8EC]">
                  <th className="py-2.5 pr-2 w-8 font-extrabold">No</th>
                  <th className="py-2.5 px-2 w-72 font-extrabold">Jenis Belanja (Ketik / Cari DPA SIPD)</th>
                  <th className="py-2.5 px-2 w-52 font-extrabold">Kode Rekening (Otomatis)</th>
                  <th className="py-2.5 px-2 min-w-[230px] font-extrabold">Uraian Rincian (Otomatis)</th>
                  <th className="py-2.5 px-2 w-24 font-extrabold">Mekanisme</th>
                  <th className="py-2.5 px-2 w-36 text-right font-extrabold">Jumlah (Rp)</th>
                  <th className="py-2.5 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {rincianBelanja.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-3 pr-2 font-extrabold text-slate-600">{idx + 1}.</td>
                    <td className="py-2 px-2">
                      <DpaBelanjaCombobox
                        value={row.jenisBelanja}
                        options={dpaOptions}
                        onChangeText={(text) =>
                          setRincianBelanja((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, jenisBelanja: text } : x))
                          )
                        }
                        onSelectDpa={(dpa) => handleApplyDpaToRow(idx, dpa)}
                      />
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
                        className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] focus:bg-white focus:border-[#0F8B8D] focus:outline-none font-mono text-[12px] font-bold text-[#0F172A]"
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
                        className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] focus:bg-white focus:border-[#0F8B8D] focus:outline-none text-[13px] font-semibold text-[#0F172A]"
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
                        className="w-full px-2 py-2 rounded-xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] font-extrabold text-[13px] text-[#1C7ED6]"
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
                        className="w-full px-2.5 py-2 rounded-xl bg-[#EFF5FC] border-[1.5px] border-[#B4CCE6] focus:bg-white text-right text-[13px] font-extrabold text-[#0F172A]"
                      />
                    </td>
                    <td className="py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setRincianBelanja((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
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
