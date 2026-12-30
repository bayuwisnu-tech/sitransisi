import React, { useRef, useState } from 'react';
import {
  Printer,
  ArrowLeft,
  Edit3,
  ExternalLink,
  AlertTriangle,
  FileText,
  ClipboardList,
  Receipt,
  Calculator,
  Paperclip,
  FileCheck2,
  Camera,
  Layers,
  CheckCircle2,
  Upload,
  ShieldCheck,
  Plus,
  Save,
  Trash2,
  FileDown,
} from 'lucide-react';
import { printDocumentDirect, saveContainerAsPdf } from '../utils/pdfExport';
import type {
  DocType,
  FotoKegiatan,
  InstansiConfig,
  LaporanBagianTambahan,
  LaporanPoinPembahasan,
  MasterData,
  PejabatPenandatangan,
  SpjRecord,
  SrikandiStatus,
  StatusVerifikasi,
  UserSession,
} from '../types';
import {
  formatAngka,
  formatHariTanggalID,
  formatRentangTanggal,
  formatTanggalID,
  hitungLamaHari,
  hitungTotalBiaya,
  resolveTanggalLahir,
  terbilangAngka,
  terbilangRupiah,
} from '../utils/format';
import { api } from '../utils/api';

interface SpjDocumentsProps {
  spj: SpjRecord;
  master: MasterData;
  user: UserSession;
  onBack: () => void;
  onEdit: (spj: SpjRecord) => void;
  onUpdated: (spj: SpjRecord) => void;
}

const DOC_CARDS: {
  id: DocType;
  num: string;
  label: string;
  orient?: string;
  color: string;
  softBg: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'st', num: '1', label: 'Surat Tugas (ST)', orient: 'A4 Portrait', color: '#4FB6F8', softBg: '#EAF6FF', icon: FileText },
  { id: 'sppd', num: '2', label: 'Surat Perjalanan Dinas (SPD)', orient: 'A4 Portrait (2 Hal)', color: '#7482D6', softBg: '#F0F2FD', icon: ClipboardList },
  { id: 'tanda_terima', num: '3', label: 'Tanda Terima SPPD', orient: 'A4 Landscape', color: '#53D3D1', softBg: '#EBFBF9', icon: Receipt },
  { id: 'rincian', num: '4', label: 'Rincian Biaya SPPD', orient: 'A4 Portrait', color: '#F6B744', softBg: '#FFF7E6', icon: Calculator },
  { id: 'lampiran', num: '5', label: 'Lampiran (Surat Pernyataan)', orient: 'A4 Portrait', color: '#4FB6F8', softBg: '#EAF6FF', icon: Paperclip },
  { id: 'laporan', num: '6', label: 'Laporan Hasil Perjalanan', orient: 'A4 Portrait', color: '#53D3D1', softBg: '#EBFBF9', icon: FileCheck2 },
  { id: 'foto', num: '7', label: 'Foto Kegiatan SPPD', orient: 'A4 Portrait', color: '#7482D6', softBg: '#F0F2FD', icon: Camera },
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function formatNomorSuratPresisi(nomor: string): string {
  // Keep authentic blank space gap between slashes when no manual sequence number is filled
  return String(nomor || '00.1.2.3/          /IV.14/2026').replace(
    /\/\s+\//g,
    '/          /'
  );
}

export const KopSurat: React.FC<{
  instansi: InstansiConfig;
  jenis: 'bupati' | 'setda' | 'dishub';
  compact?: boolean;
}> = ({ instansi, jenis, compact = false }) => {
  if (jenis === 'bupati') {
    return (
      <div className="text-center mb-2.5">
        <div className="flex flex-col items-center justify-center">
          <img
            src="/logo-lamsel.png"
            alt="Logo Pemda Lampung Selatan"
            className="h-[72px] w-auto object-contain mb-1"
          />
          <div className="text-[14.5pt] font-bold tracking-wide uppercase leading-tight">
            BUPATI {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
          <div className="text-[9pt] mt-0.5">{instansi.alamatSetda}</div>
          <div className="text-[8.8pt]">{instansi.teleponSetda}</div>
        </div>
        <div className="kop-divider-single" />
      </div>
    );
  }

  // KOP SEKRETARIAT DAERAH (untuk TTD Sekda atau Asisten Ekobang) — exact proportion match to Image 2!
  if (jenis === 'setda') {
    return (
      <div
        className="mb-2"
        style={{ fontFamily: "'Bookman Old Style', 'URW Bookman', 'Times New Roman', Times, serif" }}
      >
        <div className="flex items-center gap-3 px-1">
          <img
            src="/logo-lamsel.png"
            alt="Logo Pemda Lampung Selatan"
            className={`${compact ? 'h-[76px]' : 'h-[86px]'} w-auto object-contain shrink-0`}
          />
          <div className="flex-1 text-center pr-3 leading-none">
            <div className={`${compact ? 'text-[13.5pt]' : 'text-[14.5pt]'} uppercase tracking-[0.02em] leading-[1.15]`}>
              PEMERINTAH {instansi.kabupaten}
            </div>
            <div className={`${compact ? 'text-[19pt]' : 'text-[21pt]'} font-bold uppercase tracking-[0.015em] leading-[1.08] mt-0.5`}>
              SEKRETARIAT DAERAH
            </div>
            <div className={`${compact ? 'text-[8.5pt]' : 'text-[9.2pt]'} leading-[1.3] mt-1`}>
              {instansi.alamatSetda}
            </div>
            <div className={`${compact ? 'text-[8.5pt]' : 'text-[9.2pt]'} leading-[1.3]`}>
              {instansi.teleponSetda}
            </div>
          </div>
        </div>
        <div className="kop-divider-single" />
      </div>
    );
  }

  // KOP DINAS PERHUBUNGAN — exact proportion match to Image 3!
  return (
    <div
      className="mb-2"
      style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <img
          src="/logo-lamsel.png"
          alt="Logo Pemda Lampung Selatan"
          className={`${compact ? 'h-[76px]' : 'h-[84px]'} w-auto object-contain shrink-0`}
        />
        <div className="flex-1 text-center leading-none">
          <div className={`${compact ? 'text-[13.5pt]' : 'text-[14.5pt]'} font-bold uppercase tracking-[0.01em] leading-[1.12]`}>
            PEMERINTAH {instansi.kabupaten}
          </div>
          <div className={`${compact ? 'text-[19pt]' : 'text-[21pt]'} font-bold uppercase tracking-[0.015em] leading-[1.08] mt-0.5`}>
            {instansi.dinas}
          </div>
          <div className={`${compact ? 'text-[9.5pt]' : 'text-[10pt]'} font-bold leading-[1.25] mt-0.5`}>
            {instansi.alamat}
          </div>
          <div className={`${compact ? 'text-[11.5pt]' : 'text-[12pt]'} font-bold uppercase tracking-[0.02em] leading-[1.2]`}>
            {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
        </div>
        <img
          src="/logo-dishub.png"
          alt="Logo Dinas Perhubungan"
          className={`${compact ? 'h-[74px]' : 'h-[82px]'} w-auto object-contain shrink-0`}
        />
      </div>
      <div className="kop-divider" />
    </div>
  );
};

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Bukan file gambar valid'));
      img.onload = () => {
        const ratio = Math.min(1, 1280 / img.width);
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

function splitPangkatGol(pangkatFull: string): { pangkat: string; gol: string } {
  const m = String(pangkatFull || '').match(/^(.*?)(\s*\([^)]+\))$/);
  if (m) return { pangkat: m[1].trim(), gol: m[2].trim() };
  return { pangkat: pangkatFull || '-', gol: '' };
}

function splitParagraphs(text: string): string[] {
  return String(text || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const SpjDocuments: React.FC<SpjDocumentsProps> = ({
  spj,
  master,
  user,
  onBack,
  onEdit,
  onUpdated,
}) => {
  const [activeDoc, setActiveDoc] = useState<DocType>('st');
  const [stFont, setStFont] = useState<'tnr' | 'bookman'>('tnr');
  const [uploading, setUploading] = useState(false);
  const [verifNote, setVerifNote] = useState(spj.catatanVerifikasi || '');
  const [updatingMeta, setUpdatingMeta] = useState(false);

  // Quick inline report expander right inside Berkas #6
  const [showQuickLaporanEdit, setShowQuickLaporanEdit] = useState(false);
  const [quickPoinJudul, setQuickPoinJudul] = useState('');
  const [quickPoinUraian, setQuickPoinUraian] = useState('');
  const [quickBagianJudul, setQuickBagianJudul] = useState('');
  const [quickBagianIsi, setQuickBagianIsi] = useState('');

  const isAdmin = user.role === 'super_admin' || user.role === 'admin_sekretariat';
  const instansi = master.instansi;
  const bidang = master.bidangList.find((b) => b.id === spj.bidangId) || master.bidangList[0];
  const pejabat: PejabatPenandatangan =
    master.pejabatPenandatangan.find((p) => p.id === spj.penandatanganId) ||
    master.pejabatPenandatangan[3];
  const kadishub =
    master.pejabatPenandatangan.find((p) => p.id === 'kadishub') || master.pejabatPenandatangan[3];
  const ppkKeuangan = instansi.ppkKeuangan || {
    nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
    nip: '19971111 202102 1 001',
    jabatan: 'Pejabat Penatausahaan Keuangan',
  };
  const bendahara = instansi.bendahara;

  const lamaHari = hitungLamaHari(spj.tanggalBerangkat, spj.tanggalKembali);
  const biaya = hitungTotalBiaya(spj);
  const ketuaPelaksana = spj.pegawai[0] || {
    id: '0',
    nama: '-',
    nip: '-',
    pangkat: '-',
    jabatan: '-',
  };
  const pengikut = spj.pegawai.slice(1);
  const nomorStTampil = formatNomorSuratPresisi(
    spj.penandatanganId === 'bupati' && spj.srikandiNomor ? spj.srikandiNomor : spj.nomorST
  );
  const nomorSppdTampil = formatNomorSuratPresisi(spj.nomorSPPD);

  const dasarItems =
    spj.dasarSuratList && spj.dasarSuratList.length > 0
      ? spj.dasarSuratList
      : (spj.dasarSurat || '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean);

  const keteranganST =
    spj.keteranganST && spj.keteranganST.length > 0
      ? spj.keteranganST
      : [
          'Berpakaian Dinas Lengkap;',
          'Berkoordinasi dengan instansi terkait;',
          'Melaksanakan tugas dengan penuh rasa tanggung jawab;',
          'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
        ];

  const printAreaRef = useRef<HTMLDivElement>(null);
  const [savingPdf, setSavingPdf] = useState(false);

  const spjFileBase = `SPJ_SPPD_${bidang.singkatan}_${spj.tanggalBerangkat || spj.tanggalSurat}`;

  const handlePrint = (docToPrint?: DocType) => {
    const target = docToPrint || activeDoc;
    const isLandscape = target === 'tanda_terima';
    const title = target === 'all' ? `${spjFileBase}_7_Berkas` : `${spjFileBase}_${target}`;
    if (docToPrint && docToPrint !== activeDoc) {
      setActiveDoc(docToPrint);
      setTimeout(
        () =>
          printDocumentDirect({
            title,
            orientation: isLandscape ? 'landscape' : 'portrait',
            containerEl: printAreaRef.current,
          }),
        200
      );
    } else {
      printDocumentDirect({
        title,
        orientation: isLandscape ? 'landscape' : 'portrait',
        containerEl: printAreaRef.current,
      });
    }
  };

  const handleSavePdf = async (docToExport?: DocType) => {
    const target = docToExport || activeDoc;
    const title = target === 'all' ? `${spjFileBase}_7_Berkas` : `${spjFileBase}_${target}`;
    setSavingPdf(true);
    try {
      if (docToExport && docToExport !== activeDoc) {
        setActiveDoc(docToExport);
        await new Promise((r) => setTimeout(r, 220));
      }
      await saveContainerAsPdf(printAreaRef.current, title);
    } finally {
      setSavingPdf(false);
    }
  };

  const handleUpdateSrikandi = async (status: SrikandiStatus) => {
    setUpdatingMeta(true);
    try {
      const res = await api.updateSpj(spj.id, {
        srikandiStatus: status,
        statusVerifikasi: status === 'selesai_tte' ? 'proses' : 'menunggu_srikandi',
      });
      onUpdated(res.spj);
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleVerifikasi = async (statusVerifikasi: StatusVerifikasi) => {
    setUpdatingMeta(true);
    try {
      const res = await api.updateSpj(spj.id, {
        statusVerifikasi,
        catatanVerifikasi: verifNote,
      });
      onUpdated(res.spj);
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleQuickAddPoinLaporan = async () => {
    if (!quickPoinJudul.trim() && !quickPoinUraian.trim()) return;
    setUpdatingMeta(true);
    try {
      const existing: LaporanPoinPembahasan[] = spj.laporanHasil.poinPembahasan || [];
      const next = [
        ...existing,
        { judul: quickPoinJudul.trim() || 'Poin Pembahasan', uraian: quickPoinUraian.trim() },
      ];
      const res = await api.updateSpj(spj.id, {
        laporanHasil: { ...spj.laporanHasil, poinPembahasan: next },
      });
      onUpdated(res.spj);
      setQuickPoinJudul('');
      setQuickPoinUraian('');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleQuickAddBagianLaporan = async () => {
    if (!quickBagianJudul.trim() && !quickBagianIsi.trim()) return;
    setUpdatingMeta(true);
    try {
      const existing: LaporanBagianTambahan[] = spj.laporanHasil.bagianTambahan || [];
      const next = [
        ...existing,
        { judul: quickBagianJudul.trim() || 'Catatan Tambahan', isi: quickBagianIsi.trim() },
      ];
      const res = await api.updateSpj(spj.id, {
        laporanHasil: { ...spj.laporanHasil, bagianTambahan: next },
      });
      onUpdated(res.spj);
      setQuickBagianJudul('');
      setQuickBagianIsi('');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleDeletePoinLaporan = async (idx: number) => {
    const next = (spj.laporanHasil.poinPembahasan || []).filter((_, i) => i !== idx);
    const res = await api.updateSpj(spj.id, {
      laporanHasil: { ...spj.laporanHasil, poinPembahasan: next },
    });
    onUpdated(res.spj);
  };

  const handleDeleteBagianLaporan = async (idx: number) => {
    const next = (spj.laporanHasil.bagianTambahan || []).filter((_, i) => i !== idx);
    const res = await api.updateSpj(spj.id, {
      laporanHasil: { ...spj.laporanHasil, bagianTambahan: next },
    });
    onUpdated(res.spj);
  };

  const handleQuickPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added: FotoKegiatan[] = [];
      for (const f of Array.from(files)) {
        const dataUrl = await compressPhoto(f);
        const up = await api.uploadPhoto(dataUrl);
        added.push({
          id: `foto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: up.url,
          caption: spj.peruntukan,
          lokasi: spj.tempatTujuan,
          waktu: formatTanggalID(spj.tanggalBerangkat),
        });
      }
      const res = await api.updateSpj(spj.id, {
        fotoKegiatan: [...(spj.fotoKegiatan || []), ...added],
      });
      onUpdated(res.spj);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // Chunk photos 2 per A4 page
  const photoPages: FotoKegiatan[][] = [];
  const allPhotos = spj.fotoKegiatan || [];
  if (allPhotos.length === 0) {
    photoPages.push([]);
  } else {
    for (let i = 0; i < allPhotos.length; i += 2) {
      photoPages.push(allPhotos.slice(i, i + 2));
    }
  }

  // Dynamic compact scale so ST & Surat Pernyataan ALWAYS fit 1 single A4 page cleanly!
  const pegCount = spj.pegawai.length;
  const stDense = pegCount >= 4;
  const stMed = pegCount === 3;

  // Build structured report sections
  const lap = spj.laporanHasil;
  const waktuSesi =
    lap.waktuSesi && lap.waktuSesi.length > 0 ? lap.waktuSesi : [spj.jamPelaksanaan];
  const pesertaGroups =
    lap.pesertaHadir && lap.pesertaHadir.length > 0 ? lap.pesertaHadir : [];
  const poinList: LaporanPoinPembahasan[] =
    lap.poinPembahasan && lap.poinPembahasan.length > 0
      ? lap.poinPembahasan
      : (lap.hasilKegiatan || []).map((item, idx) => ({
          judul: `Hasil Pelaksanaan #${idx + 1}`,
          uraian: item,
        }));
  const extraSections: LaporanBagianTambahan[] = lap.bagianTambahan || [];
  let sectionCounter = 1;

  const show = (id: DocType) => activeDoc === 'all' || activeDoc === id;
  const kotaUpper = (instansi.kotaKedudukan || 'Kalianda').toUpperCase();
  const kotaTitle = instansi.kotaKedudukan || 'Kalianda';

  return (
    <div className="space-y-5 print-reset-layout">
      {/* Top Action Bar */}
      <div className="no-print soft-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="soft-pill w-10 h-10 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-600 hover:text-[#4FB6F8] flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-[#4FB6F8]">
              {bidang.nama} • Pratinjau Presisi Kertas A4 (1:1)
            </div>
            <h2 className="font-extrabold text-base sm:text-lg text-[#1E293B] line-clamp-1">
              {spj.peruntukan}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(spj)}
            className="soft-pill px-4 py-2.5 rounded-full bg-[#FFF7E6] hover:bg-[#F6B744] text-[#C27803] hover:text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit Data
          </button>
          <button
            type="button"
            disabled={savingPdf}
            onClick={() => handleSavePdf()}
            className="soft-pill px-4 py-2.5 rounded-full bg-[#0B2A4A] hover:bg-[#143E6B] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5" />
            {savingPdf ? 'Menyiapkan PDF...' : 'Simpan PDF'}
          </button>
          <button
            type="button"
            onClick={() => handlePrint()}
            className="soft-pill px-4 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_6px_16px_rgba(79,182,248,0.28)] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak (Printer)
          </button>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="soft-pill px-4 py-2.5 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs shadow-[0_6px_16px_rgba(83,211,209,0.28)] flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" /> Cetak Semua 7 Berkas
          </button>
        </div>
      </div>

      {/* Print tip bar + SPT Font Switcher */}
      <div className="no-print px-4 py-2.5 rounded-2xl bg-[#EAF6FF] text-xs font-medium text-[#1C7ED6] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Tips Cetak A4 Presisi:</strong> Pilih ukuran kertas <strong>A4</strong>, skala <strong>Default (100%)</strong>, dan matikan <em>Headers and footers</em>.
        </span>
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#1E293B]">Font SPT:</span>
          <div className="inline-flex bg-white p-0.5 rounded-full border border-[#4FB6F8]/30">
            <button
              type="button"
              onClick={() => setStFont('tnr')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                stFont === 'tnr' ? 'bg-[#4FB6F8] text-white' : 'text-slate-500 hover:text-[#1E293B]'
              }`}
            >
              Times New Roman
            </button>
            <button
              type="button"
              onClick={() => setStFont('bookman')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                stFont === 'bookman'
                  ? 'bg-[#4FB6F8] text-white'
                  : 'text-slate-500 hover:text-[#1E293B]'
              }`}
            >
              Bookman Old Style
            </button>
          </div>
        </div>
      </div>

      {/* Special SRIKANDI banner if Penandatangan is Bupati */}
      {spj.penandatanganId === 'bupati' && (
        <div className="no-print p-4 rounded-3xl bg-[#FFF8EB] border border-[#F6B744]/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F6B744] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-[#9A5B04]">
                Surat Tugas TTD Bupati — Proses melalui Aplikasi SRIKANDI
              </div>
              <div className="text-xs text-[#9A5B04]/85 mt-0.5">
                Status saat ini:{' '}
                <strong className="uppercase">
                  {spj.srikandiStatus === 'selesai_tte'
                    ? 'Sudah TTE Srikandi (Selesai)'
                    : spj.srikandiStatus === 'diajukan'
                      ? 'Sudah Diajukan ke Srikandi'
                      : 'Menunggu Pengajuan di Aplikasi Srikandi'}
                </strong>
                {spj.srikandiNomor ? ` • No. ST Srikandi: ${spj.srikandiNomor}` : ''}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              disabled={updatingMeta}
              value={spj.srikandiStatus}
              onChange={(e) => handleUpdateSrikandi(e.target.value as SrikandiStatus)}
              className="px-3.5 py-2 rounded-full bg-white border border-[#F6B744]/50 text-xs font-bold text-[#1E293B]"
            >
              <option value="menunggu_pengajuan">Menunggu Pengajuan Srikandi</option>
              <option value="diajukan">Sudah Diajukan di Srikandi</option>
              <option value="selesai_tte">Sudah TTE Srikandi (Selesai)</option>
            </select>
            <a
              href={instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
              target="_blank"
              rel="noreferrer"
              className="soft-pill px-4 py-2 rounded-full bg-[#F6B744] hover:bg-[#E5A32E] text-white font-bold text-xs flex items-center gap-1.5"
            >
              Buka SRIKANDI <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Sekretariat / Admin Verification Panel */}
      {isAdmin && (
        <div className="no-print soft-card p-4 rounded-3xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#EAF6FF] text-[#4FB6F8] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <div className="font-bold text-sm text-[#1E293B]">
                Verifikasi Transparansi Sekretariat
              </div>
              <div className="text-xs text-slate-400">
                Verifikasi kelengkapan 7 berkas SPJ SPPD dari {bidang.nama}.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-1 max-w-xl justify-end">
            <input
              type="text"
              value={verifNote}
              onChange={(e) => setVerifNote(e.target.value)}
              placeholder="Catatan verifikasi Sekretariat..."
              className="flex-1 min-w-[180px] px-4 py-2 rounded-full bg-[#F4F8FD] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4FB6F8]/40"
            />
            <button
              type="button"
              disabled={updatingMeta}
              onClick={() => handleVerifikasi('terverifikasi')}
              className="soft-pill px-4 py-2 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs cursor-pointer flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
            </button>
            <button
              type="button"
              disabled={updatingMeta}
              onClick={() => handleVerifikasi('revisi')}
              className="soft-pill px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white font-bold text-xs cursor-pointer"
            >
              Revisi
            </button>
          </div>
        </div>
      )}

      {/* Main Split (becomes block in @media print via .print-reset-layout!) */}
      <div className="grid xl:grid-cols-12 gap-6 items-start print-reset-layout">
        {/* Left Sidebar: 7 Document Selector */}
        <div className="no-print xl:col-span-3 space-y-2 xl:sticky xl:top-20">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 mb-1">
            7 Berkas Resmi SPJ SPPD
          </div>
          {DOC_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = activeDoc === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveDoc(card.id)}
                className={`soft-pill w-full p-3 rounded-2xl flex items-center justify-between gap-2.5 cursor-pointer text-left ${
                  isSelected
                    ? 'bg-[#4FB6F8] text-white shadow-[0_10px_24px_rgba(79,182,248,0.32)]'
                    : 'bg-white text-[#1E293B] shadow-[0_4px_14px_rgba(30,64,115,0.04)] hover:bg-[#F8FBFF]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isSelected ? 'rgba(255,255,255,0.22)' : card.softBg,
                      color: isSelected ? '#FFFFFF' : card.color,
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-[10px] font-bold uppercase ${
                        isSelected ? 'text-white/80' : 'text-slate-400'
                      }`}
                    >
                      Berkas #{card.num} • {card.orient}
                    </div>
                    <div className="font-bold text-xs sm:text-sm leading-tight truncate">
                      {card.label}
                    </div>
                  </div>
                </div>
                {card.id === 'foto' && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-[#F0F2FD] text-[#7482D6]'
                    }`}
                  >
                    {allPhotos.length}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveDoc('all')}
            className={`soft-pill w-full px-4 py-3 rounded-full font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mt-2 ${
              activeDoc === 'all'
                ? 'bg-[#1E293B] text-white shadow-md'
                : 'bg-white text-slate-600 shadow-[0_4px_14px_rgba(30,64,115,0.05)] hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" /> Tampilkan Semua 7 Berkas
          </button>
        </div>

        {/* Right Preview: True 1:1 A4 Paper Sheets */}
        <div ref={printAreaRef} className="xl:col-span-9 a4-viewport print-reset-layout">
          {/* ============================================================== */}
          {/* 1. SURAT TUGAS (ST) — Exact A4 Portrait (210mm × 297mm)        */}
          {/* ============================================================== */}
          {show('st') && (
            <div
              className={`a4-page ${stFont === 'tnr' ? 'paper-st-tnr' : 'paper-st'}`}
              style={{
                padding: stDense ? '6mm 16mm 10mm 16mm' : '7mm 17mm 12mm 17mm',
                fontSize:
                  stFont === 'tnr'
                    ? stDense
                      ? '10pt'
                      : stMed
                        ? '10.8pt'
                        : '11.2pt'
                    : stDense
                      ? '9.2pt'
                      : stMed
                        ? '9.8pt'
                        : '10.3pt',
                lineHeight: stDense ? 1.32 : 1.4,
              }}
            >
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} compact={stDense} />

              <div className="text-center" style={{ marginBottom: stDense ? '10px' : '16px' }}>
                <div className="text-[11.5pt] tracking-wider uppercase">SURAT TUGAS</div>
                <div className="mt-0.5 whitespace-pre">Nomor : {nomorStTampil}</div>
              </div>

              {pejabat.useSrikandi && (
                <div className="no-print mb-3 p-2 border border-dashed border-black bg-amber-50/70 text-[9pt] leading-snug font-sans">
                  <strong>Alur Aplikasi SRIKANDI:</strong> Surat Tugas bertanda tangan{' '}
                  <strong>{pejabat.jabatanLabel}</strong> wajib diajukan &amp; ditandatangani
                  secara elektronik melalui <strong>Aplikasi SRIKANDI</strong>.
                </div>
              )}

              {/* Unified 3-column table so ALL colons align straight vertically */}
              <table className="w-full">
                <tbody>
                  <tr>
                    <td className="align-top w-[112px] pb-2">Dasar</td>
                    <td className="align-top w-4 pb-2">:</td>
                    <td className="align-top pb-2">
                      <table className="w-full">
                        <tbody>
                          {dasarItems.map((item, idx) => (
                            <tr key={idx}>
                              <td className="align-top w-5 pb-0.5">{idx + 1}.</td>
                              <td className="align-top text-justify pb-0.5">{item}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>

                  <tr>
                    <td
                      colSpan={3}
                      className="text-center tracking-wider"
                      style={{ padding: stDense ? '5px 0' : '9px 0' }}
                    >
                      MEMERINTAHKAN :
                    </td>
                  </tr>

                  <tr>
                    <td className="align-top pb-2">Kepada</td>
                    <td className="align-top pb-2">:</td>
                    <td className="align-top pb-2">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: stDense ? '6px' : stMed ? '9px' : '12px' }}>
                        {spj.pegawai.map((p, idx) => (
                          <table key={idx} className="w-full">
                            <tbody>
                              <tr>
                                <td className="w-5 align-top">{idx + 1}.</td>
                                <td className="w-[138px] align-top">N a m a</td>
                                <td className="w-3.5 align-top">:</td>
                                <td className="align-top uppercase">{p.nama}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">Pangkat/Golongan</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{p.pangkat}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">NIP</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{p.nip}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">Jabatan</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{p.jabatan}</td>
                              </tr>
                            </tbody>
                          </table>
                        ))}
                      </div>
                    </td>
                  </tr>

                  <tr>
                    <td className="align-top pt-1.5 pb-0.5">Untuk</td>
                    <td className="align-top pt-1.5 pb-0.5">:</td>
                    <td className="align-top pt-1.5 pb-0.5 text-justify">{spj.peruntukan}</td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Hari/Tanggal</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      {formatHariTanggalID(spj.tanggalBerangkat)}
                      {spj.tanggalKembali > spj.tanggalBerangkat
                        ? ` s/d ${formatHariTanggalID(spj.tanggalKembali)}`
                        : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Waktu/Lokasi</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      {spj.jamPelaksanaan}, {spj.tempatTujuan}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top pt-0.5">Keterangan</td>
                    <td className="align-top pt-0.5">:</td>
                    <td className="align-top pt-0.5">
                      <table className="w-full">
                        <tbody>
                          {keteranganST.map((ket, idx) => (
                            <tr key={idx}>
                              <td className="w-5 align-top">{idx + 1}.</td>
                              <td className="align-top">{ket}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Signature Block (shifted right cleanly) */}
              <div
                className="flex justify-end"
                style={{ marginTop: stDense ? '16px' : stMed ? '22px' : '30px' }}
              >
                <div className="w-[74mm] text-left">
                  <div className="mb-2">
                    {kotaUpper}, {formatTanggalID(spj.tanggalSurat)}
                  </div>
                  {pejabat.atasNama && <div>{pejabat.atasNama}</div>}
                  <div className="whitespace-pre-line leading-snug">{pejabat.jabatanResmi}</div>

                  {pejabat.useSrikandi ? (
                    <div className="my-3 p-2 border border-black text-center text-[9pt] italic">
                      Ditandatangani secara elektronik melalui
                      <br />
                      <strong>APLIKASI SRIKANDI (BSrE)</strong>
                    </div>
                  ) : (
                    <div style={{ height: stDense ? '46px' : '60px' }} />
                  )}

                  <div className="font-bold underline">{pejabat.nama}</div>
                  {pejabat.pangkat && <div>{pejabat.pangkat}</div>}
                  {pejabat.nip && pejabat.nip !== '-' && <div>NIP. {pejabat.nip}</div>}
                </div>
              </div>

              <div
                className="italic"
                style={{ marginTop: stDense ? '10px' : '18px', fontSize: '9.5pt' }}
              >
                1...Arsip-
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. SURAT PERJALANAN DINAS (SPD) — Exact A4 Portrait (2 Hal)    */}
          {/* ============================================================== */}
          {show('sppd') && (
            <>
              {/* Lembar I */}
              <div
                className="a4-page paper-sheet"
                style={{ padding: '6mm 14mm 10mm 14mm', fontSize: '9.5pt', lineHeight: 1.34 }}
              >
                <KopSurat instansi={instansi} jenis="dishub" compact />

                <div className="flex justify-end text-[9pt] mb-1.5">
                  <table>
                    <tbody>
                      <tr>
                        <td className="pr-2">Lembar ke</td>
                        <td>:</td>
                      </tr>
                      <tr>
                        <td className="pr-2">Kode No.</td>
                        <td>:</td>
                      </tr>
                      <tr>
                        <td className="pr-2">Nomor</td>
                        <td className="whitespace-pre">: {nomorSppdTampil}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-center font-bold text-[12pt] underline tracking-wide mb-2.5">
                  SURAT PERJALANAN DINAS (SPD)
                </div>

                <table className="w-full table-fixed border-collapse border border-black text-[9.5pt]">
                  <colgroup>
                    <col style={{ width: '28px' }} />
                    <col style={{ width: '44%' }} />
                    <col style={{ width: '26%' }} />
                    <col />
                  </colgroup>
                  <tbody>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">1.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Pejabat Pembuat Komitmen
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>
                        {kadishub.nama}
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">2.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Nama/NIP Pegawai yang melaksanakan Perjalanan Dinas
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top">
                        <div className="flex">
                          <span className="mr-2">:</span>
                          <div>
                            <div className="uppercase">{ketuaPelaksana.nama}</div>
                            {ketuaPelaksana.nip && ketuaPelaksana.nip !== '-' && (
                              <div className="text-[9pt]">NIP. {ketuaPelaksana.nip}</div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">3.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-0.5">
                        <div>a. Pangkat dan Golongan</div>
                        <div>b. Jabatan/Instansi</div>
                        <div>c. Tingkat Biaya Perjalanan Dinas</div>
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top space-y-0.5">
                        <div>
                          <span className="mr-2">:</span>
                          {ketuaPelaksana.pangkat}
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {ketuaPelaksana.jabatan}
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {spj.tingkatBiaya || 'Tingkat A'}
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">4.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Maksud Perjalanan Dinas
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top">
                        <div className="flex">
                          <span className="mr-2">:</span>
                          <span className="text-justify">{spj.peruntukan}</span>
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">5.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Alat Angkut yang dipergunakan
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>
                        {spj.alatAngkut}
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">6.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-0.5">
                        <div>a. Tempat Berangkat</div>
                        <div>b. Tempat Tujuan</div>
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top space-y-0.5">
                        <div>
                          <span className="mr-2">:</span>
                          {spj.tempatBerangkat}
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {spj.tempatTujuan}
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">7.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-0.5">
                        <div>a. Lamanya Perjalanan Dinas</div>
                        <div>b. Tanggal Berangkat</div>
                        <div>c. Tanggal Harus Kembali/tiba ditempat baru</div>
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top space-y-0.5">
                        <div>
                          <span className="mr-2">:</span>
                          {lamaHari} ({terbilangAngka(lamaHari).toLowerCase()}) hari
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {formatTanggalID(spj.tanggalBerangkat)}
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {formatTanggalID(spj.tanggalKembali)}
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black text-[9pt]">
                      <td
                        rowSpan={Math.max(1, pengikut.length) + 1}
                        className="border-r border-b border-black px-1.5 py-1 text-center align-top text-[9.5pt]"
                      >
                        8.
                      </td>
                      <td className="border-r border-black px-2 py-1 text-center">
                        PENGIKUT : Nama
                      </td>
                      <td className="border-r border-black px-2 py-1 text-center">
                        Tanggal Lahir
                      </td>
                      <td className="px-2 py-1 text-center">Keterangan</td>
                    </tr>
                    {pengikut.length === 0 ? (
                      <tr className="border-b border-black text-[9pt]">
                        <td className="border-r border-black px-2 py-1 text-center">-</td>
                        <td className="border-r border-black px-2 py-1 text-center">-</td>
                        <td className="px-2 py-1 text-center">-</td>
                      </tr>
                    ) : (
                      pengikut.map((pg, idx) => (
                        <tr
                          key={idx}
                          className={`text-[9pt] ${
                            idx === pengikut.length - 1
                              ? 'border-b border-black'
                              : 'border-b border-black/40'
                          }`}
                        >
                          <td className="border-r border-black px-2 py-1 uppercase align-top">
                            <div className="flex">
                              <span className="shrink-0 w-6">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <span>{pg.nama}</span>
                            </div>
                          </td>
                          <td className="border-r border-black px-2 py-1 text-center align-top">
                            {resolveTanggalLahir(pg)}
                          </td>
                          <td className="px-2 py-1 text-center align-top">-</td>
                        </tr>
                      ))
                    )}
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">9.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-0.5">
                        <div>Pembebanan Anggaran</div>
                        <div>a. Instansi</div>
                        <div>b. Akun</div>
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top space-y-0.5">
                        <div>&nbsp;</div>
                        <div>
                          <span className="mr-2">:</span>Dinas Perhubungan Kab. Lampung Selatan
                        </div>
                        <div>
                          <span className="mr-2">:</span>
                          {spj.kodeRekening}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border-r border-black px-1.5 py-1.5 text-center align-top">10.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Keterangan Lain-lain
                      </td>
                      <td colSpan={2} className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>-
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end mt-4">
                  <div className="w-[310px] text-[9.5pt]">
                    <table className="mb-2.5">
                      <tbody>
                        <tr>
                          <td className="w-24">Dikeluarkan di</td>
                          <td>: {kotaUpper}</td>
                        </tr>
                        <tr>
                          <td>Pada Tanggal</td>
                          <td>: {formatTanggalID(spj.tanggalBerangkat)}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="text-center uppercase leading-snug">
                      <div>PEJABAT PEMBUAT KOMITMEN</div>
                      <div>DINAS PERHUBUNGAN {instansi.kabupaten}</div>
                    </div>
                    <div className="h-[50px]" />
                    <div className="text-center leading-snug">
                      <div className="font-bold underline">{kadishub.nama}</div>
                      <div>{kadishub.pangkat}</div>
                      <div>NIP. {kadishub.nip}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lembar II (Visum — Exact A4 Portrait) */}
              <div
                className="a4-page paper-sheet"
                style={{ padding: '12mm 14mm 10mm 14mm', fontSize: '9pt', lineHeight: 1.35 }}
              >
                <table className="w-full border border-black">
                  <tbody>
                    <tr>
                      <td className="border border-black p-2.5 w-1/2 align-top">I.</td>
                      <td className="border border-black p-2.5 w-1/2 align-top">
                        <div>Berangkat dari : Kecamatan {spj.tempatBerangkat}</div>
                        <div>(Tempat Kedudukan) : Dinas Perhubungan Kab. Lampung Selatan</div>
                        <div>Ke : {spj.tempatTujuan}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
                        <div className="mt-2 text-center font-bold uppercase leading-tight">
                          KEPALA DINAS PERHUBUNGAN
                          <br />
                          {instansi.kabupaten}
                        </div>
                        <div className="h-[46px]" />
                        <div className="text-center leading-tight">
                          <div className="font-bold underline">{kadishub.nama}</div>
                          <div>{kadishub.pangkat}</div>
                          <div>NIP. {kadishub.nip}</div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2.5 align-top">
                        <div>II. Tiba di : {spj.tempatTujuan}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-[56px]" />
                      </td>
                      <td className="border border-black p-2.5 align-top">
                        <div>Berangkat Dari : {spj.tempatTujuan}</div>
                        <div>Ke : Kecamatan {spj.tempatBerangkat}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalKembali)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-[56px]" />
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2.5 align-top">
                        <div>III. Tiba di :</div>
                        <div>Pada Tanggal :</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-[48px]" />
                      </td>
                      <td className="border border-black p-2.5 align-top">
                        <div>Berangkat Dari :</div>
                        <div>Ke :</div>
                        <div>Pada Tanggal :</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-[48px]" />
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2.5 align-top">
                        <div>IV. Tiba di : Kecamatan {spj.tempatBerangkat}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalKembali)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-[48px]" />
                      </td>
                      <td className="border border-black p-2.5 align-top text-justify">
                        Telah diperiksa dengan keterangan bahwa perjalanan tersebut diatas benar
                        dilakukan atas perintahnya dan semata-mata untuk kepentingan Jabatan dalam
                        waktu yang sesingkat-singkatnya.
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2">
                        <strong>V. CATATAN LAIN-LAIN</strong>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2 text-[8.5pt]">
                        <strong>VI. PERHATIAN :</strong>
                        <br />
                        PPK yang menerbitkan SPD, Pegawai yang melakukan Perjalanan Dinas, Para
                        Pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran
                        yang bertanggung jawab berdasarkan peraturan-peraturan keuangan negara
                        apabila menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end mt-4">
                  <div className="w-[300px] text-center text-[9.5pt]">
                    <div className="font-bold uppercase leading-tight">
                      PEJABAT PEMBUAT KOMITMEN,
                      <br />
                      DINAS PERHUBUNGAN {instansi.kabupaten}
                    </div>
                    <div className="h-[52px]" />
                    <div className="font-bold underline">{kadishub.nama}</div>
                    <div>{kadishub.pangkat}</div>
                    <div>NIP. {kadishub.nip}</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. TANDA TERIMA — Exact A4 LANDSCAPE (297mm × 210mm)           */}
          {/* ============================================================== */}
          {show('tanda_terima') && (
            <div
              className="a4-page-landscape paper-excel"
              style={{ padding: '16mm 16mm 14mm 16mm', fontSize: '10pt' }}
            >
              <div className="text-center font-bold text-[13pt] uppercase tracking-tight">
                TANDA TERIMA BIAYA PERJALANAN DINAS DALAM DAERAH
              </div>
              <div className="text-center text-[10.5pt] mt-0.5 mb-5 whitespace-pre">
                SPPD NO. {nomorSppdTampil}
              </div>

              <table className="w-full border border-black text-[9.8pt] table-fixed">
                <thead>
                  <tr>
                    <th className="border border-black px-1.5 py-2 w-[4%] text-center font-bold">NO</th>
                    <th className="border border-black px-2 py-2 w-[23%] text-center font-bold">NAMA/NIP</th>
                    <th className="border border-black px-2 py-2 w-[13%] text-center font-bold">
                      PANGKAT/GOL
                    </th>
                    <th className="border border-black px-2 py-2 w-[18%] text-center font-bold">JABATAN</th>
                    <th className="border border-black px-2 py-2 w-[10%] text-center font-bold leading-tight">
                      LAMA PERJALANAN DINAS
                    </th>
                    <th className="border border-black px-2 py-2 w-[10%] text-center font-bold leading-tight">
                      JUMLAH DITERIMA (Rp)
                    </th>
                    <th className="border border-black px-2 py-2 w-[10%] text-center font-bold">
                      Tanda Tangan
                    </th>
                    <th className="border border-black px-2 py-2 w-[12%] text-center font-bold">
                      KET
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {spj.pegawai.map((p, idx) => {
                    const perOrang = Math.round(biaya.grandTotal / biaya.jumlahPegawai);
                    const pg = splitPangkatGol(p.pangkat);
                    return (
                      <tr key={idx}>
                        <td className="border border-black px-1.5 py-2 text-center align-middle">
                          {idx + 1}
                        </td>
                        <td className="border border-black px-2 py-2 align-middle leading-snug">
                          <div className="uppercase">{p.nama}</div>
                          <div>NIP. {p.nip}</div>
                        </td>
                        <td className="border border-black px-2 py-2 text-center align-middle leading-snug">
                          <div>{pg.pangkat}</div>
                          {pg.gol && <div>{pg.gol}</div>}
                        </td>
                        <td className="border border-black px-2 py-2 text-center align-middle">
                          {p.jabatan}
                        </td>
                        <td className="border border-black px-2 py-2 text-center align-middle">
                          {lamaHari} ({terbilangAngka(lamaHari).toLowerCase()}) hari
                        </td>
                        <td className="border border-black px-2 py-2 text-right align-middle">
                          {formatAngka(perOrang)}
                        </td>
                        <td className="border border-black px-2 py-1.5 align-top h-12">
                          {idx + 1}.
                        </td>
                        {idx === 0 && (
                          <td
                            rowSpan={spj.pegawai.length + 1}
                            className="border border-black px-2 py-2 text-center align-middle leading-snug text-[9.2pt]"
                          >
                            Perjalanan Dinas ke {spj.tempatTujuan},{' '}
                            {formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  <tr>
                    <td colSpan={5} className="border border-black px-2 py-1.5" />
                    <td className="border border-black px-2 py-1.5 text-right font-bold">
                      {formatAngka(biaya.grandTotal)}
                    </td>
                    <td className="border border-black px-2 py-1.5" />
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-16 mt-9 text-[10pt]">
                <div className="text-center">
                  <div>&nbsp;</div>
                  <div>Kepala Dinas</div>
                  <div className="h-[64px]" />
                  <div className="font-bold underline uppercase">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-[64px]" />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. RINCIAN BIAYA — Exact A4 Portrait (210mm × 297mm)           */}
          {/* ============================================================== */}
          {show('rincian') && (
            <div
              className="a4-page paper-excel"
              style={{ padding: '14mm 16mm 12mm 16mm', fontSize: '10pt' }}
            >
              <div className="text-center font-bold text-[14.5pt] tracking-tight mb-4">
                RINCIAN BIAYA PERJALANAN DINAS
              </div>

              <div className="text-[10pt] mb-3 leading-snug">
                <div className="whitespace-pre">Lampiran SPPD Nomor : {nomorSppdTampil}</div>
                <div>Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
              </div>

              <table className="w-full border border-black text-[9.8pt] mb-4">
                <thead>
                  <tr>
                    <th className="border border-black px-2 py-1.5 w-9 text-center font-bold">NO</th>
                    <th className="border border-black px-2 py-1.5 text-center font-bold">
                      PERINCIAN BIAYA
                    </th>
                    <th className="border border-black px-2 py-1.5 w-28 text-center font-bold">
                      JUMLAH (Rp)
                    </th>
                    <th className="border border-black px-2 py-1.5 w-44 text-center font-bold">
                      KETERANGAN
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border-r border-black px-2 py-1.5 text-center align-top">
                      <div>I.</div>
                      <div className="mt-0.5">a.</div>
                    </td>
                    <td className="border-r border-black px-2.5 py-1.5 align-top leading-relaxed">
                      <div className="font-bold">Uang Saku :</div>
                      <div>
                        Uang Saku {biaya.jumlahPegawai} ({terbilangAngka(biaya.jumlahPegawai)}) orang
                        x {biaya.jumlahHari} hari
                      </div>
                      <div className="flex items-center gap-3 pl-1">
                        <span>Rp.</span>
                        <span>{formatAngka(spj.rincianBiaya.uangHarianPerOrang)}</span>
                        <span>x</span>
                        <span>{biaya.jumlahPegawai} orang</span>
                        <span>x</span>
                        <span>{biaya.jumlahHari} hari</span>
                      </div>
                      {biaya.totalTransport > 0 && (
                        <div className="mt-1.5">
                          <strong>II. Transport / BBM :</strong> {spj.alatAngkut}
                        </div>
                      )}
                      {biaya.totalPenginapan > 0 && (
                        <div className="mt-1">
                          <strong>Penginapan :</strong> {biaya.jumlahPegawai} org x{' '}
                          {spj.rincianBiaya.jumlahMalam} mlm x Rp{' '}
                          {formatAngka(spj.rincianBiaya.penginapanPerMalam)}
                        </div>
                      )}
                      {biaya.totalRepresentasi > 0 && (
                        <div className="mt-1">
                          <strong>Representasi :</strong> {biaya.jumlahHari} hari x Rp{' '}
                          {formatAngka(spj.rincianBiaya.representasi)}
                        </div>
                      )}
                      <div className="h-3" />
                    </td>
                    <td className="border-r border-black px-2.5 py-1.5 text-right align-top leading-relaxed">
                      <div>&nbsp;</div>
                      <div>&nbsp;</div>
                      <div>{formatAngka(biaya.totalUangHarian)}</div>
                      {biaya.totalTransport > 0 && (
                        <div className="mt-1.5">{formatAngka(biaya.totalTransport)}</div>
                      )}
                      {biaya.totalPenginapan > 0 && (
                        <div className="mt-1">{formatAngka(biaya.totalPenginapan)}</div>
                      )}
                      {biaya.totalRepresentasi > 0 && (
                        <div className="mt-1">{formatAngka(biaya.totalRepresentasi)}</div>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-center align-top leading-relaxed">
                      <div>&nbsp;</div>
                      <div>{spj.tempatTujuan}</div>
                      <div>Tanggal {formatTanggalID(spj.tanggalBerangkat)}</div>
                    </td>
                  </tr>

                  <tr className="border-t border-black">
                    <td className="border-r border-black px-2 py-1" />
                    <td className="border-r border-black px-2.5 py-1 text-right">
                      Jumlah........................
                    </td>
                    <td className="border-r border-black px-2.5 py-1 text-right font-bold">
                      {formatAngka(biaya.grandTotal)}
                    </td>
                    <td className="px-2 py-1" />
                  </tr>

                  <tr className="border-t border-black">
                    <td className="border-r border-black px-2 py-1" />
                    <td colSpan={3} className="px-2.5 py-1 font-bold italic">
                      <span className="mr-5">Terbilang :</span>
                      {terbilangRupiah(biaya.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-10 text-[9.8pt] mb-6 leading-snug">
                <div>
                  <div className="mb-2.5">
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Telah dibayar jumlah uang sebesar :</div>
                  <div className="flex items-center justify-between max-w-[165px]">
                    <span>Rp</span>
                    <span>{formatAngka(biaya.grandTotal)}</span>
                  </div>
                  <div className="mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Bendahara Pengeluaran</div>
                    <div className="h-[58px]" />
                    <div className="font-bold underline uppercase">{bendahara.nama}</div>
                    <div>NIP. {bendahara.nip}</div>
                  </div>
                </div>
                <div>
                  <div className="mb-2.5">
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Telah menerima jumlah uang sebesar :</div>
                  <div>Rp&nbsp;&nbsp;&nbsp;{formatAngka(biaya.grandTotal)}</div>
                  <div className="mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Yang menerima</div>
                    <div className="h-[58px]" />
                    <div className="font-bold underline uppercase">{ketuaPelaksana.nama}</div>
                    <div>NIP. {ketuaPelaksana.nip}</div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <div className="text-center text-[11pt] mb-3">PERHITUNGAN SPPD RAMPUNG</div>
                <table className="w-full max-w-[380px] text-[10pt] mb-5">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-48">Ditetapkan sejumlah</td>
                      <td className="w-4">:</td>
                      <td className="w-9">Rp.</td>
                      <td className="text-right">{formatAngka(biaya.grandTotal)}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">Yang telah dibayar semua</td>
                      <td>:</td>
                      <td>Rp.</td>
                      <td className="text-right">{formatAngka(biaya.grandTotal)}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">sisa lebih/kurang</td>
                      <td>:</td>
                      <td colSpan={2}>Rp. Nihil</td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-center text-[10pt]">
                  <div className="uppercase">PEJABAT PENATAUSAHAAN KEUANGAN</div>
                  <div className="h-[58px]" />
                  <div className="font-bold underline uppercase">{ppkKeuangan.nama}</div>
                  <div>NIP. {ppkKeuangan.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. LAMPIRAN SPPD (SURAT PERNYATAAN) — Exact A4 Portrait        */}
          {/* ============================================================== */}
          {show('lampiran') && (
            <div
              className="a4-page paper-sheet"
              style={{
                padding: stDense ? '6mm 17mm 10mm 17mm' : '7mm 18mm 12mm 18mm',
                fontSize: stDense ? '9.5pt' : '10.5pt',
                lineHeight: stDense ? 1.32 : 1.42,
              }}
            >
              <KopSurat instansi={instansi} jenis="dishub" compact={stDense} />

              <div className="text-center font-bold text-[12.5pt] underline tracking-wide mb-4">
                SURAT PERNYATAAN
              </div>

              <div className="mb-2.5">Saya yang melaksanakan perjalanan dinas :</div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: stDense ? '6px' : '10px',
                  marginBottom: stDense ? '14px' : '22px',
                }}
              >
                {spj.pegawai.map((p, idx) => (
                  <table key={idx} className="w-full">
                    <tbody>
                      <tr>
                        <td className="w-6 align-top">{idx + 1}.</td>
                        <td className="w-36 align-top">N a m a</td>
                        <td className="w-4 align-top">:</td>
                        <td className="align-top uppercase">{p.nama}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">Pangkat/Golongan</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{p.pangkat}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">NIP</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{p.nip}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">Jabatan</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{p.jabatan}</td>
                      </tr>
                    </tbody>
                  </table>
                ))}
              </div>

              <p className="text-justify leading-relaxed mb-7">
                Dengan ini menyatakan bahwa benar melakukan Perjalanan Dinas sesuai dengan Surat
                Perintah Tugas No.{' '}
                <span className="whitespace-pre">{nomorStTampil}</span> Tanggal{' '}
                {formatTanggalID(spj.tanggalBerangkat)} dengan tujuan {spj.tempatTujuan} dan bukti
                perjalanan yang dilampirkan pada SPJ adalah asli serta dapat dipertanggung jawabkan
                sesuai dengan peraturan perundang-undangan yang berlaku.
              </p>

              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <div>&nbsp;</div>
                  <div>Pejabat Penatausahaan Keuangan</div>
                  <div style={{ height: stDense ? '48px' : '64px' }} />
                  <div className="font-bold underline uppercase">{ppkKeuangan.nama}</div>
                  <div>NIP. {ppkKeuangan.nip}</div>
                </div>
                <div>
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div style={{ height: stDense ? '48px' : '64px' }} />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>

              <div className="text-center mb-3">Yang Melakukan Perjalanan</div>
              <table className="w-full max-w-md mx-auto">
                <tbody>
                  {spj.pegawai.map((p, idx) => (
                    <tr key={idx}>
                      <td className={stDense ? 'py-1.5 w-7' : 'py-2.5 w-7'}>{idx + 1}.</td>
                      <td className={stDense ? 'py-1.5' : 'py-2.5'}>{p.nama}</td>
                      <td className={stDense ? 'py-1.5 w-36 text-right' : 'py-2.5 w-36 text-right'}>
                        {idx + 1}. .....................
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. LAPORAN HASIL PERJALANAN DINAS — Exact A4 Portrait          */}
          {/* ============================================================== */}
          {show('laporan') && (
            <>
              {/* Quick inline "Tambah Isi Laporan Lebih Lengkap" Panel */}
              <div className="no-print max-w-[210mm] mx-auto mb-5 soft-card rounded-3xl p-4 space-y-3 border border-[#53D3D1]/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-[#1E293B]">
                      Perluas &amp; Lengkapi Isi Laporan Perjalanan Dinas
                    </div>
                    <div className="text-xs text-slate-400">
                      Tambah Poin Pembahasan baru atau Bagian Tambahan (seperti Tinjauan Lapangan / Site Visit) langsung dari sini.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickLaporanEdit((v) => !v)}
                      className="soft-pill px-4 py-2 rounded-full bg-[#53D3D1] hover:bg-[#3FC2BF] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {showQuickLaporanEdit ? 'Tutup Form Tambah' : 'Tambah Poin / Bagian Laporan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(spj)}
                      className="soft-pill px-3.5 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-[#1C7ED6] font-bold text-xs cursor-pointer"
                    >
                      Edit Semua Bagian
                    </button>
                  </div>
                </div>

                {showQuickLaporanEdit && (
                  <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div className="p-3.5 rounded-2xl bg-[#F8FBFF] space-y-2">
                      <div className="font-bold text-xs text-[#1C7ED6]">
                        + Tambah Poin Pembahasan Baru (Nomor {poinList.length + 1})
                      </div>
                      <input
                        type="text"
                        value={quickPoinJudul}
                        onChange={(e) => setQuickPoinJudul(e.target.value)}
                        placeholder="Judul Poin (misal: Kesiapan Legalitas & Lingkungan)"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                      />
                      <textarea
                        rows={3}
                        value={quickPoinUraian}
                        onChange={(e) => setQuickPoinUraian(e.target.value)}
                        placeholder="Uraian lengkap (bisa multi-paragraf dengan Enter)..."
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        disabled={updatingMeta || (!quickPoinJudul.trim() && !quickPoinUraian.trim())}
                        onClick={handleQuickAddPoinLaporan}
                        className="soft-pill px-4 py-1.5 rounded-full bg-[#4FB6F8] text-white font-bold text-xs disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Save className="w-3.5 h-3.5" /> Tambahkan Poin
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8FBFF] space-y-2">
                      <div className="font-bold text-xs text-[#5E6CC5]">
                        + Tambah Bagian Baru (misal: IV. Catatan Hasil Tinjauan Lapangan)
                      </div>
                      <input
                        type="text"
                        value={quickBagianJudul}
                        onChange={(e) => setQuickBagianJudul(e.target.value)}
                        placeholder="Judul Bagian (misal: Catatan Hasil Tinjauan Lapangan)"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                      />
                      <textarea
                        rows={3}
                        value={quickBagianIsi}
                        onChange={(e) => setQuickBagianIsi(e.target.value)}
                        placeholder="Uraian lengkap bagian ini (pisahkan paragraf dengan Enter)..."
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        disabled={updatingMeta || (!quickBagianJudul.trim() && !quickBagianIsi.trim())}
                        onClick={handleQuickAddBagianLaporan}
                        className="soft-pill px-4 py-1.5 rounded-full bg-[#7482D6] text-white font-bold text-xs disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Save className="w-3.5 h-3.5" /> Tambahkan Bagian
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Halaman 1: Cover Laporan (Exact A4 Portrait) */}
              <div
                className="a4-page paper-sheet"
                style={{ padding: '18mm 20mm 16mm 20mm', fontSize: '10.8pt', lineHeight: 1.42 }}
              >
                <div className="mb-5 leading-snug">
                  <div>Kepada Yth,</div>
                  <div>
                    {spj.penandatanganId === 'kadishub'
                      ? `Kepala Dinas Perhubungan ${instansi.kabupaten}`
                      : `Sekretaris Daerah ${instansi.kabupaten}`}
                  </div>
                  <div>Di –</div>
                  <div className="pl-12 underline">{kotaTitle}</div>
                </div>

                <table className="w-full mb-4">
                  <tbody>
                    <tr>
                      <td className="w-28">Perihal</td>
                      <td className="w-4">:</td>
                      <td>LAPORAN HASIL PERJALANAN DINAS</td>
                    </tr>
                  </tbody>
                </table>

                <p className="text-justify mb-4 leading-relaxed">
                  Berdasarkan Surat Perintah Tugas (SPT){' '}
                  {pejabat.jabatanResmi.replace(/\n/g, ' ')} Nomor :{' '}
                  <span className="whitespace-pre">{nomorStTampil}</span> tanggal{' '}
                  {formatTanggalID(spj.tanggalBerangkat)} perihal Perjalanan Dinas ke{' '}
                  {spj.tempatTujuan};
                </p>

                <div className="mb-1">Pejabat yang diperintah :</div>
                <table className="w-full mb-3 leading-snug">
                  <tbody>
                    <tr>
                      <td className="w-48">Nama Pegawai</td>
                      <td className="w-4">:</td>
                      <td className="uppercase">{ketuaPelaksana.nama}</td>
                    </tr>
                    <tr>
                      <td>NIP</td>
                      <td>:</td>
                      <td>{ketuaPelaksana.nip}</td>
                    </tr>
                    <tr>
                      <td>Pangkat/Golongan</td>
                      <td>:</td>
                      <td>{ketuaPelaksana.pangkat}</td>
                    </tr>
                    <tr>
                      <td>Jabatan</td>
                      <td>:</td>
                      <td>{ketuaPelaksana.jabatan}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mb-1">Pengikut :</div>
                <table className="w-full border border-black text-[10pt] mb-5">
                  <thead>
                    <tr>
                      <th className="border border-black px-2 py-1 w-10 text-center">No</th>
                      <th className="border border-black px-2 py-1 text-center">Nama/NIP</th>
                      <th className="border border-black px-2 py-1 w-36 text-center">Pangkat/Gol</th>
                      <th className="border border-black px-2 py-1 w-32 text-center">Jabatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pengikut.length === 0 ? (
                      <tr>
                        <td className="border border-black px-2 py-1.5 text-center">-</td>
                        <td className="border border-black px-2 py-1.5">-</td>
                        <td className="border border-black px-2 py-1.5 text-center">-</td>
                        <td className="border border-black px-2 py-1.5 text-center">-</td>
                      </tr>
                    ) : (
                      pengikut.map((pg, idx) => {
                        const splitPg = splitPangkatGol(pg.pangkat);
                        return (
                          <tr key={idx}>
                            <td className="border border-black px-2 py-1.5 text-center align-middle">
                              {idx + 1}.
                            </td>
                            <td className="border border-black px-2 py-1.5 align-middle">
                              <div className="uppercase">{pg.nama}</div>
                              <div>NIP. {pg.nip}</div>
                            </td>
                            <td className="border border-black px-2 py-1.5 text-center align-middle leading-tight">
                              <div>{splitPg.pangkat}</div>
                              {splitPg.gol && <div>{splitPg.gol}</div>}
                            </td>
                            <td className="border border-black px-2 py-1.5 text-center align-middle">
                              {pg.jabatan}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                <table className="w-full mb-8 leading-snug">
                  <tbody>
                    <tr>
                      <td className="w-60 align-top py-1">Obyek dan Lokasi yang dikunjungi</td>
                      <td className="w-4 align-top py-1">:</td>
                      <td className="align-top py-1">{spj.tempatTujuan}</td>
                    </tr>
                    <tr>
                      <td className="align-top py-1">Maksud Perjalanan Dinas</td>
                      <td className="align-top py-1">:</td>
                      <td className="align-top py-1 text-justify">{spj.peruntukan}</td>
                    </tr>
                    <tr>
                      <td className="align-top py-1">Hasil Perjalanan Dinas</td>
                      <td className="align-top py-1">:</td>
                      <td className="align-top py-1">(Terlampir)</td>
                    </tr>
                  </tbody>
                </table>

                <div className="ml-[55%] leading-snug">
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="mt-1">Yang Melakukan Perjalanan Dinas</div>
                  <div className="h-[68px]" />
                  <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                  <div>NIP. {ketuaPelaksana.nip}</div>
                </div>
              </div>

              {/* Halaman 2+: Lampiran Detail Laporan Lengkap (Natural Multi-page A4 Flow) */}
              <div
                className="a4-flow-page paper-sheet space-y-4"
                style={{ padding: '16mm 18mm 16mm 18mm', fontSize: '10.8pt', lineHeight: 1.48 }}
              >
                <div className="text-center font-bold text-[11.5pt]">
                  Agenda: {lap.agenda || spj.peruntukan}
                </div>

                <div className="font-bold">
                  Instansi Penyelenggara: {lap.instansiPenyelenggara || spj.tempatTujuan}
                </div>

                <div>
                  <div className="font-bold mb-1.5">I. Informasi Pelaksanaan</div>
                  <table className="w-full">
                    <tbody>
                      <tr>
                        <td className="w-40 py-0.5 align-top">Hari / Tanggal</td>
                        <td className="w-4 py-0.5 align-top">:</td>
                        <td className="py-0.5 align-top">
                          {formatHariTanggalID(spj.tanggalBerangkat)}
                          {spj.tanggalKembali > spj.tanggalBerangkat
                            ? ` s/d ${formatHariTanggalID(spj.tanggalKembali)}`
                            : ''}
                        </td>
                      </tr>
                      {waktuSesi.map((sesi, idx) => (
                        <tr key={idx}>
                          <td className="py-0.5 align-top">
                            {idx === 0 ? 'Waktu Pelaksanaan' : ''}
                          </td>
                          <td className="py-0.5 align-top">:</td>
                          <td className="py-0.5 align-top">{sesi}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="py-0.5 align-top">Tempat Rapat</td>
                        <td className="py-0.5 align-top">:</td>
                        <td className="py-0.5 align-top">{lap.tempatRapat || spj.tempatTujuan}</td>
                      </tr>
                      {lap.lokasiTinjauan && (
                        <tr>
                          <td className="py-0.5 align-top">Lokasi Tinjauan</td>
                          <td className="py-0.5 align-top">:</td>
                          <td className="py-0.5 align-top">{lap.lokasiTinjauan}</td>
                        </tr>
                      )}
                      {lap.pimpinanRapat && lap.pimpinanRapat !== '-' && (
                        <tr>
                          <td className="py-0.5 align-top">Pimpinan Rapat</td>
                          <td className="py-0.5 align-top">:</td>
                          <td className="py-0.5 align-top">{lap.pimpinanRapat}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {pesertaGroups.length > 0 && (() => {
                  const num = ROMAN[sectionCounter++] || 'II';
                  return (
                    <div>
                      <div className="font-bold mb-1.5">{num}. Peserta Hadir</div>
                      <div className="space-y-2.5">
                        {pesertaGroups.map((g, gi) => (
                          <div key={gi}>
                            {g.kategori && <div className="mb-1">{g.kategori}</div>}
                            <ul className="space-y-0.5 pl-4">
                              {g.daftar.map((item, di) => (
                                <li key={di} className="flex gap-2">
                                  <span>-</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {poinList.length > 0 && (() => {
                  const num = ROMAN[sectionCounter++] || 'III';
                  return (
                    <div>
                      <div className="font-bold mb-2">
                        {num}. Poin Pembahasan / Hasil Pelaksanaan Kegiatan
                      </div>
                      <div className="space-y-3.5">
                        {poinList.map((poin, idx) => (
                          <div key={idx} className="group relative break-inside-avoid">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <div>
                                {idx + 1}. {poin.judul}
                              </div>
                              {spj.laporanHasil.poinPembahasan && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePoinLaporan(idx)}
                                  className="no-print opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 p-1 cursor-pointer transition"
                                  title="Hapus poin ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <div className="space-y-2 text-justify">
                              {splitParagraphs(poin.uraian).map((par, pi) => (
                                <p key={pi}>{par}</p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {extraSections.map((bag, idx) => {
                  const num = ROMAN[sectionCounter++] || String(sectionCounter);
                  return (
                    <div key={idx} className="group relative">
                      <div className="flex items-start justify-between gap-2 font-bold mb-1.5">
                        <div>
                          {num}. {bag.judul}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteBagianLaporan(idx)}
                          className="no-print opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 p-1 cursor-pointer transition"
                          title="Hapus bagian ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2 text-justify">
                        {splitParagraphs(bag.isi).map((par, pi) => (
                          <p key={pi}>{par}</p>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {extraSections.length === 0 && (lap.kesimpulan || lap.saran) && (() => {
                  const num = ROMAN[sectionCounter++] || 'IV';
                  return (
                    <div>
                      <div className="font-bold mb-1.5">{num}. Kesimpulan dan Saran</div>
                      {lap.kesimpulan && (
                        <p className="text-justify mb-1.5">
                          <strong>Kesimpulan:</strong> {lap.kesimpulan}
                        </p>
                      )}
                      {lap.saran && (
                        <p className="text-justify">
                          <strong>Saran / Tindak Lanjut:</strong> {lap.saran}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 7. FOTO KEGIATAN SPPD — Exact A4 Portrait (2 Foto / Halaman)   */}
          {/* ============================================================== */}
          {show('foto') && (
            <>
              <div className="no-print max-w-[210mm] mx-auto mb-5 p-3.5 rounded-2xl bg-[#F0F2FD] border-2 border-dashed border-[#7482D6]/50 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#5260B8]">
                  Upload foto Timemark / dokumentasi kegiatan (otomatis tertata 2 foto per halaman A4):
                </div>
                <label className="soft-pill px-4 py-2 rounded-full bg-[#7482D6] text-white font-bold text-xs cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Mengunggah...' : '+ Upload Foto Kegiatan'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleQuickPhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {photoPages.map((pageFotos, pIdx) => (
                <div
                  key={pIdx}
                  className="a4-page paper-sheet flex flex-col items-center"
                  style={{ padding: '7mm 16mm 12mm 16mm' }}
                >
                  <div className="text-center font-bold text-[11.5pt] leading-snug mb-4 max-w-[172mm] space-y-1">
                    <div>{spj.peruntukan}</div>
                    <div>Tempat : {spj.tempatTujuan}</div>
                    <div>{formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}</div>
                  </div>

                  {pageFotos.length > 0 ? (
                    <div className="w-full flex flex-col items-center gap-3.5">
                      {pageFotos.map((foto, idx) => (
                        <div key={foto.id || idx} className="w-full flex flex-col items-center">
                          <img
                            src={foto.url}
                            alt={foto.caption || `Foto Kegiatan ${idx + 1}`}
                            style={{ maxHeight: '108mm', maxWidth: '135mm' }}
                            className="w-auto h-auto object-contain"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="w-full max-w-[128mm] flex flex-col items-center gap-4">
                      {[1, 2].map((n) => (
                        <div
                          key={n}
                          style={{ height: '102mm' }}
                          className="w-full border border-dashed border-black/50 flex flex-col items-center justify-center text-center text-[10pt] text-slate-500"
                        >
                          <div className="font-bold">Foto Kegiatan #{n}</div>
                          <div className="text-[9pt] mt-1">
                            Klik tombol &ldquo;+ Upload Foto Kegiatan&rdquo; di atas untuk menambahkan foto
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
