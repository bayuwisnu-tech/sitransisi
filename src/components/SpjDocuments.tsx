import React, { useState } from 'react';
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
} from 'lucide-react';
import type {
  DocType,
  FotoKegiatan,
  InstansiConfig,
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
  formatRupiah,
  formatTanggalID,
  hitungLamaHari,
  hitungTotalBiaya,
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
  color: string;
  softBg: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'st', num: '1', label: 'Surat Tugas (ST)', color: '#4FB6F8', softBg: '#EAF6FF', icon: FileText },
  { id: 'sppd', num: '2', label: 'Blangko SPPD (SPD I & II)', color: '#7482D6', softBg: '#F0F2FD', icon: ClipboardList },
  { id: 'tanda_terima', num: '3', label: 'Tanda Terima SPPD', color: '#53D3D1', softBg: '#EBFBF9', icon: Receipt },
  { id: 'rincian', num: '4', label: 'Rincian SPPD & Rampung', color: '#F6B744', softBg: '#FFF7E6', icon: Calculator },
  { id: 'lampiran', num: '5', label: 'Lampiran (Surat Pernyataan)', color: '#4FB6F8', softBg: '#EAF6FF', icon: Paperclip },
  { id: 'laporan', num: '6', label: 'Laporan Hasil Perjalanan', color: '#53D3D1', softBg: '#EBFBF9', icon: FileCheck2 },
  { id: 'foto', num: '7', label: 'Foto Kegiatan SPPD', color: '#7482D6', softBg: '#F0F2FD', icon: Camera },
];

// Official-style SVG crests matching Pemkab Lampung Selatan & Dishub (Perhubungan)
const LogoPemkabLamsel: React.FC = () => (
  <svg viewBox="0 0 80 94" className="w-16 h-20 shrink-0" aria-label="Logo Pemkab Lampung Selatan">
    <path
      d="M40 3 L74 16 L70 58 C68 74 55 85 40 91 C25 85 12 74 10 58 L6 16 Z"
      fill="#C62828"
      stroke="#111"
      strokeWidth="2.5"
    />
    <path
      d="M40 9 L68 20 L65 56 C63 69 52 79 40 84 C28 79 17 69 15 56 L12 20 Z"
      fill="#2E7D32"
      stroke="#FFD54F"
      strokeWidth="2"
    />
    <path d="M14 55 Q40 44 66 55 L64 63 Q40 53 16 63 Z" fill="#1565C0" />
    <polygon points="40,14 43,21 50,21 44,25 46,32 40,28 34,32 36,25 30,21 37,21" fill="#FFD54F" />
    <path d="M24 44 L40 28 L56 44 Z" fill="#FFD54F" stroke="#111" strokeWidth="1.2" />
    <rect x="20" y="66" width="40" height="11" rx="3" fill="#B71C1C" stroke="#FFD54F" strokeWidth="1.2" />
    <text x="40" y="74" textAnchor="middle" fill="#FFF" fontSize="6" fontWeight="bold" fontFamily="serif">
      LAMPUNG SELATAN
    </text>
  </svg>
);

const LogoDishub: React.FC = () => (
  <svg viewBox="0 0 84 84" className="w-16 h-16 shrink-0" aria-label="Logo Perhubungan">
    <circle cx="42" cy="42" r="37" fill="#1546A0" stroke="#FFD54F" strokeWidth="3.5" />
    <ellipse cx="42" cy="42" rx="18" ry="35" fill="none" stroke="#FFD54F" strokeWidth="2.2" />
    <line x1="6" y1="42" x2="78" y2="42" stroke="#FFD54F" strokeWidth="2.2" />
    <line x1="12" y1="24" x2="72" y2="24" stroke="#FFD54F" strokeWidth="1.8" />
    <line x1="12" y1="60" x2="72" y2="60" stroke="#FFD54F" strokeWidth="1.8" />
    <line x1="42" y1="6" x2="42" y2="78" stroke="#FFD54F" strokeWidth="2.2" />
    {/* Stylized Garuda / Wing silhouette */}
    <path
      d="M22 36 Q32 28 42 36 Q52 28 62 36 Q54 47 42 54 Q30 47 22 36 Z"
      fill="#FFD54F"
      stroke="#1546A0"
      strokeWidth="1.5"
    />
  </svg>
);

const KopSurat: React.FC<{
  instansi: InstansiConfig;
  jenis: 'bupati' | 'setda' | 'dishub';
}> = ({ instansi, jenis }) => {
  if (jenis === 'bupati') {
    return (
      <div className="text-center mb-3">
        <div className="flex flex-col items-center justify-center">
          <LogoPemkabLamsel />
          <div className="text-[15pt] font-bold tracking-wide uppercase mt-1">
            BUPATI {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
          <div className="text-[9.5pt] mt-0.5">{instansi.alamatSetda}</div>
          <div className="text-[9pt]">{instansi.teleponSetda}</div>
        </div>
        <div className="kop-divider" />
      </div>
    );
  }

  if (jenis === 'setda') {
    return (
      <div className="mb-3">
        <div className="flex items-center gap-3">
          <LogoPemkabLamsel />
          <div className="flex-1 text-center pr-8">
            <div className="text-[14pt] tracking-wide uppercase">
              PEMERINTAH {instansi.kabupaten}
            </div>
            <div className="text-[18pt] font-bold uppercase tracking-wide leading-tight">
              SEKRETARIAT DAERAH
            </div>
            <div className="text-[9.5pt] leading-snug mt-0.5">{instansi.alamatSetda}</div>
            <div className="text-[9.5pt] leading-snug">{instansi.teleponSetda}</div>
          </div>
        </div>
        <div className="kop-divider" />
      </div>
    );
  }

  // Dishub Lampung Selatan Kop Surat (2 logos: Pemkab left, Perhubungan right!)
  return (
    <div className="mb-3">
      <div className="flex items-center justify-between gap-3">
        <LogoPemkabLamsel />
        <div className="flex-1 text-center">
          <div className="text-[13.5pt] font-bold uppercase tracking-wide">
            PEMERINTAH {instansi.kabupaten}
          </div>
          <div className="text-[18pt] font-bold uppercase tracking-wide leading-tight">
            {instansi.dinas}
          </div>
          <div className="text-[10.5pt] leading-snug mt-0.5">{instansi.alamat}</div>
          <div className="text-[11.5pt] font-bold uppercase tracking-wide">
            {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
        </div>
        <LogoDishub />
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

export const SpjDocuments: React.FC<SpjDocumentsProps> = ({
  spj,
  master,
  user,
  onBack,
  onEdit,
  onUpdated,
}) => {
  const [activeDoc, setActiveDoc] = useState<DocType>('st');
  const [uploading, setUploading] = useState(false);
  const [verifNote, setVerifNote] = useState(spj.catatanVerifikasi || '');
  const [updatingMeta, setUpdatingMeta] = useState(false);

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
  const nomorStTampil =
    spj.penandatanganId === 'bupati' && spj.srikandiNomor ? spj.srikandiNomor : spj.nomorST;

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

  const handlePrint = (docToPrint?: DocType) => {
    if (docToPrint && docToPrint !== activeDoc) {
      setActiveDoc(docToPrint);
      setTimeout(() => window.print(), 140);
    } else {
      window.print();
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

  // Chunk photos 2 per page (exact match to user's uploaded 20-page Foto Kegiatan PDF!)
  const photoPages: FotoKegiatan[][] = [];
  const allPhotos = spj.fotoKegiatan || [];
  if (allPhotos.length === 0) {
    photoPages.push([]);
  } else {
    for (let i = 0; i < allPhotos.length; i += 2) {
      photoPages.push(allPhotos.slice(i, i + 2));
    }
  }

  const show = (id: DocType) => activeDoc === 'all' || activeDoc === id;
  const kotaUpper = (instansi.kotaKedudukan || 'Kalianda').toUpperCase();
  const kotaTitle = instansi.kotaKedudukan || 'Kalianda';

  return (
    <div className="space-y-5">
      {/* Top Action Bar (hidden when printing) */}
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
              {bidang.nama} • {spj.nomorSPPD}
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
            onClick={() => handlePrint()}
            className="soft-pill px-4 py-2.5 rounded-full bg-[#4FB6F8] hover:bg-[#38A7F2] text-white font-bold text-xs shadow-[0_6px_16px_rgba(79,182,248,0.28)] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak Dokumen Ini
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

      {/* Sekretariat Verification Panel */}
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

      {/* Main Split: 7 Clean Pastel Document Selector Cards + Official A4 Print Preview */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="no-print lg:col-span-3 space-y-2 lg:sticky lg:top-20">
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
                      Berkas #{card.num}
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

        {/* Official Print-Ready Documents */}
        <div className="lg:col-span-9 print-only-container space-y-6">
          {/* ============================================================== */}
          {/* 1. SURAT TUGAS (ST) — Matched to Uploaded Lampung Selatan ST   */}
          {/* ============================================================== */}
          {show('st') && (
            <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-12">
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} />

              <div className="text-center mb-5">
                <div className="text-[12pt] tracking-wider uppercase">SURAT TUGAS</div>
                <div className="text-[11pt] mt-0.5">Nomor : {nomorStTampil}</div>
              </div>

              {pejabat.useSrikandi && (
                <div className="no-print mb-4 p-2.5 border border-dashed border-black bg-amber-50/70 text-[9.5pt] leading-snug">
                  <strong>Alur Aplikasi SRIKANDI:</strong> Surat Tugas bertanda tangan{' '}
                  <strong>{pejabat.jabatanLabel}</strong> wajib diajukan &amp; ditandatangani
                  secara elektronik melalui <strong>Aplikasi SRIKANDI</strong>.
                </div>
              )}

              {/* Dasar */}
              <table className="w-full mb-3 text-[11pt]">
                <tbody>
                  <tr>
                    <td className="align-top w-32">Dasar</td>
                    <td className="align-top w-4">:</td>
                    <td className="align-top">
                      <table className="w-full">
                        <tbody>
                          {dasarItems.map((item, idx) => (
                            <tr key={idx}>
                              <td className="align-top w-6">{idx + 1}.</td>
                              <td className="align-top text-justify pb-1">{item}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="text-center tracking-wider my-3 text-[11pt]">MEMERINTAHKAN :</div>

              {/* Kepada */}
              <table className="w-full mb-3 text-[11pt]">
                <tbody>
                  <tr>
                    <td className="align-top w-32">Kepada</td>
                    <td className="align-top w-4">:</td>
                    <td className="align-top">
                      <div className="space-y-3">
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
                    </td>
                  </tr>

                  <tr>
                    <td className="pt-3 align-top">Untuk</td>
                    <td className="pt-3 align-top">:</td>
                    <td className="pt-3 align-top text-justify">{spj.peruntukan}</td>
                  </tr>
                  <tr>
                    <td className="pt-1 align-top">Hari/Tanggal</td>
                    <td className="pt-1 align-top">:</td>
                    <td className="pt-1 align-top">
                      {formatHariTanggalID(spj.tanggalBerangkat)}
                      {spj.tanggalKembali > spj.tanggalBerangkat
                        ? ` s/d ${formatHariTanggalID(spj.tanggalKembali)}`
                        : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-1 align-top">Waktu/Lokasi</td>
                    <td className="pt-1 align-top">:</td>
                    <td className="pt-1 align-top">
                      {spj.jamPelaksanaan}, {spj.tempatTujuan}
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-1 align-top">Keterangan</td>
                    <td className="pt-1 align-top">:</td>
                    <td className="pt-1 align-top">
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

              {/* Signature Block matching uploaded ST */}
              <div className="flex justify-end mt-8">
                <div className="w-80 text-[11pt]">
                  <div className="mb-3">
                    {kotaUpper}, {formatTanggalID(spj.tanggalSurat)}
                  </div>
                  {pejabat.atasNama && <div>{pejabat.atasNama}</div>}
                  <div className="whitespace-pre-line leading-snug">{pejabat.jabatanResmi}</div>

                  {pejabat.useSrikandi ? (
                    <div className="my-4 p-2.5 border border-black text-center text-[9.5pt] italic">
                      Ditandatangani secara elektronik melalui
                      <br />
                      <strong>APLIKASI SRIKANDI (BSrE)</strong>
                    </div>
                  ) : (
                    <div className="h-20" />
                  )}

                  <div>{pejabat.nama}</div>
                  {pejabat.pangkat && <div>{pejabat.pangkat}</div>}
                  {pejabat.nip && pejabat.nip !== '-' && <div>NIP. {pejabat.nip}</div>}
                </div>
              </div>

              <div className="mt-8 text-[10.5pt] italic">1...Arsip-</div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. BLANGKO SPPD (SPD LEMBAR I & II) — Matched to Excel         */}
          {/* ============================================================== */}
          {show('sppd') && (
            <>
              {/* Lembar I */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-10">
                <KopSurat instansi={instansi} jenis="dishub" />

                <div className="flex justify-end text-[10pt] mb-2">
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
                        <td>: {spj.nomorSPPD}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-center font-bold text-[12.5pt] underline mb-3">
                  SURAT PERJALANAN DINAS (SPD)
                </div>

                <table className="w-full border border-black text-[10pt]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-1.5 w-8 text-center">1.</td>
                      <td className="border border-black p-1.5 w-2/5">Pejabat Pembuat Komitmen</td>
                      <td className="border border-black p-1.5 font-bold">{kadishub.nama}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center">2.</td>
                      <td className="border border-black p-1.5">
                        Nama/NIP Pegawai yang melaksanakan Perjalanan Dinas
                      </td>
                      <td className="border border-black p-1.5">
                        <div className="font-bold uppercase">{ketuaPelaksana.nama}</div>
                        {ketuaPelaksana.nip && ketuaPelaksana.nip !== '-' && (
                          <div>NIP. {ketuaPelaksana.nip}</div>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">3.</td>
                      <td className="border border-black p-1.5 align-top">
                        a. Pangkat dan Golongan
                        <br />
                        b. Jabatan/Instansi
                        <br />
                        c. Tingkat Biaya Perjalanan Dinas
                      </td>
                      <td className="border border-black p-1.5 align-top">
                        a. {ketuaPelaksana.pangkat}
                        <br />
                        b. {ketuaPelaksana.jabatan}
                        <br />
                        c. {spj.tingkatBiaya || 'Tingkat A'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">4.</td>
                      <td className="border border-black p-1.5 align-top">Maksud Perjalanan Dinas</td>
                      <td className="border border-black p-1.5 align-top">{spj.peruntukan}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center">5.</td>
                      <td className="border border-black p-1.5">Alat Angkut yang dipergunakan</td>
                      <td className="border border-black p-1.5">{spj.alatAngkut}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">6.</td>
                      <td className="border border-black p-1.5 align-top">
                        a. Tempat Berangkat
                        <br />
                        b. Tempat Tujuan
                      </td>
                      <td className="border border-black p-1.5 align-top">
                        a. {spj.tempatBerangkat}
                        <br />
                        b. {spj.tempatTujuan}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">7.</td>
                      <td className="border border-black p-1.5 align-top">
                        a. Lamanya Perjalanan Dinas
                        <br />
                        b. Tanggal Berangkat
                        <br />
                        c. Tanggal Harus Kembali/tiba ditempat baru
                      </td>
                      <td className="border border-black p-1.5 align-top">
                        a. {lamaHari} ({terbilangAngka(lamaHari).toLowerCase()}) hari
                        <br />
                        b. {formatTanggalID(spj.tanggalBerangkat)}
                        <br />
                        c. {formatTanggalID(spj.tanggalKembali)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">8.</td>
                      <td colSpan={2} className="border border-black p-0">
                        <table className="w-full text-[9.5pt]">
                          <thead>
                            <tr>
                              <th className="border-b border-r border-black p-1.5 text-left w-1/2">
                                PENGIKUT : Nama
                              </th>
                              <th className="border-b border-r border-black p-1.5 text-left w-1/4">
                                Tanggal Lahir
                              </th>
                              <th className="border-b border-black p-1.5 text-left w-1/4">
                                Keterangan
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {pengikut.length === 0 ? (
                              <tr>
                                <td className="border-r border-black p-1.5">-</td>
                                <td className="border-r border-black p-1.5">-</td>
                                <td className="p-1.5">-</td>
                              </tr>
                            ) : (
                              pengikut.map((pg, idx) => (
                                <tr key={idx}>
                                  <td className="border-r border-b border-black/40 p-1.5 uppercase">
                                    {String(idx + 1).padStart(2, '0')}. {pg.nama}
                                  </td>
                                  <td className="border-r border-b border-black/40 p-1.5">
                                    {pg.tanggalLahir || '-'}
                                  </td>
                                  <td className="border-b border-black/40 p-1.5">-</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center align-top">9.</td>
                      <td className="border border-black p-1.5 align-top">
                        Pembebanan Anggaran
                        <br />
                        a. Instansi
                        <br />
                        b. Akun
                      </td>
                      <td className="border border-black p-1.5 align-top">
                        <br />
                        a. Dinas Perhubungan Kab. Lampung Selatan
                        <br />
                        b. {spj.kodeRekening}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-1.5 text-center">10.</td>
                      <td className="border border-black p-1.5">Keterangan Lain-lain</td>
                      <td className="border border-black p-1.5">-</td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end mt-5">
                  <div className="w-80 text-[10pt]">
                    <div>Dikeluarkan di : {kotaUpper}</div>
                    <div className="mb-3">Pada Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
                    <div className="text-center font-bold uppercase">
                      PEJABAT PEMBUAT KOMITMEN
                      <br />
                      DINAS PERHUBUNGAN {instansi.kabupaten}
                    </div>
                    <div className="h-16" />
                    <div className="text-center">
                      <div className="font-bold underline">{kadishub.nama}</div>
                      <div>{kadishub.pangkat}</div>
                      <div>NIP. {kadishub.nip}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lembar II (Halaman Belakang / Visum — Matched to Excel Sheet1) */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-10">
                <table className="w-full border border-black text-[9.5pt]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-3 w-1/2 align-top">I.</td>
                      <td className="border border-black p-3 w-1/2 align-top">
                        <div>Berangkat dari : Kecamatan {spj.tempatBerangkat}</div>
                        <div>(Tempat Kedudukan) : Dinas Perhubungan Kab. Lampung Selatan</div>
                        <div>Ke : {spj.tempatTujuan}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
                        <div className="mt-3 text-center font-bold uppercase">
                          KEPALA DINAS PERHUBUNGAN
                          <br />
                          {instansi.kabupaten}
                        </div>
                        <div className="h-14" />
                        <div className="text-center">
                          <div className="font-bold underline">{kadishub.nama}</div>
                          <div>{kadishub.pangkat}</div>
                          <div>NIP. {kadishub.nip}</div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>II. Tiba di : {spj.tempatTujuan}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-16" />
                      </td>
                      <td className="border border-black p-3 align-top">
                        <div>Berangkat Dari : {spj.tempatTujuan}</div>
                        <div>Ke : Kecamatan {spj.tempatBerangkat}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalKembali)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-16" />
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>III. Tiba di :</div>
                        <div>Pada Tanggal :</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-14" />
                      </td>
                      <td className="border border-black p-3 align-top">
                        <div>Berangkat Dari :</div>
                        <div>Ke :</div>
                        <div>Pada Tanggal :</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-14" />
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>IV. Tiba di : Kecamatan {spj.tempatBerangkat}</div>
                        <div>Pada Tanggal : {formatTanggalID(spj.tanggalKembali)}</div>
                        <div className="mt-1">Kepala :</div>
                        <div className="h-14" />
                      </td>
                      <td className="border border-black p-3 align-top text-justify">
                        Telah diperiksa dengan keterangan bahwa perjalanan tersebut diatas benar
                        dilakukan atas perintahnya dan semata-mata untuk kepentingan Jabatan dalam
                        waktu yang sesingkat-singkatnya.
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2.5">
                        <strong>V. CATATAN LAIN-LAIN</strong>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2.5 text-[9pt]">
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

                <div className="flex justify-end mt-5">
                  <div className="w-80 text-center text-[10pt]">
                    <div className="font-bold uppercase">
                      PEJABAT PEMBUAT KOMITMEN,
                      <br />
                      DINAS PERHUBUNGAN {instansi.kabupaten}
                    </div>
                    <div className="h-16" />
                    <div className="font-bold underline">{kadishub.nama}</div>
                    <div>{kadishub.pangkat}</div>
                    <div>NIP. {kadishub.nip}</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. TANDA TERIMA SPPD — Matched to Excel "Bandar Lampung"       */}
          {/* ============================================================== */}
          {show('tanda_terima') && (
            <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-10">
              <div className="text-center font-bold text-[12pt] uppercase mb-1">
                TANDA TERIMA BIAYA PERJALANAN DINAS DALAM DAERAH
              </div>
              <div className="text-center font-bold text-[11pt] mb-5">
                SPPD NO. {spj.nomorSPPD}
              </div>

              <table className="w-full border border-black text-[9.5pt]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-black p-1.5 w-8">NO</th>
                    <th className="border border-black p-1.5">NAMA/NIP</th>
                    <th className="border border-black p-1.5">PANGKAT/GOL</th>
                    <th className="border border-black p-1.5">JABATAN</th>
                    <th className="border border-black p-1.5 w-24">LAMA PERJALANAN DINAS</th>
                    <th className="border border-black p-1.5 w-28">JUMLAH DITERIMA (Rp)</th>
                    <th className="border border-black p-1.5 w-24">Tanda Tangan</th>
                    <th className="border border-black p-1.5 w-32">KET</th>
                  </tr>
                </thead>
                <tbody>
                  {spj.pegawai.map((p, idx) => {
                    const perOrang = Math.round(biaya.grandTotal / biaya.jumlahPegawai);
                    const pg = splitPangkatGol(p.pangkat);
                    return (
                      <tr key={idx}>
                        <td className="border border-black p-1.5 text-center align-top">
                          {idx + 1}
                        </td>
                        <td className="border border-black p-1.5 align-top">
                          <div className="uppercase">{p.nama}</div>
                          <div>NIP. {p.nip}</div>
                        </td>
                        <td className="border border-black p-1.5 text-center align-top">
                          <div>{pg.pangkat}</div>
                          {pg.gol && <div>{pg.gol}</div>}
                        </td>
                        <td className="border border-black p-1.5 align-top">{p.jabatan}</td>
                        <td className="border border-black p-1.5 text-center align-top">
                          {lamaHari} ({terbilangAngka(lamaHari).toLowerCase()}) hari
                        </td>
                        <td className="border border-black p-1.5 text-right align-top">
                          {formatAngka(perOrang)}
                        </td>
                        <td className="border border-black p-1.5 align-top">
                          {idx + 1}.
                        </td>
                        {idx === 0 && (
                          <td
                            rowSpan={spj.pegawai.length + 1}
                            className="border border-black p-1.5 align-top text-[9pt]"
                          >
                            Perjalanan Dinas ke {spj.tempatTujuan},{' '}
                            {formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  <tr className="font-bold">
                    <td colSpan={5} className="border border-black p-1.5 text-right">
                      JUMLAH
                    </td>
                    <td className="border border-black p-1.5 text-right">
                      {formatAngka(biaya.grandTotal)}
                    </td>
                    <td className="border border-black p-1.5" />
                  </tr>
                </tbody>
              </table>

              {/* Bottom Signatures matching uploaded Excel */}
              <div className="grid grid-cols-2 gap-8 mt-8 text-[10.5pt]">
                <div className="text-center">
                  <div>&nbsp;</div>
                  <div>Kepala Dinas</div>
                  <div className="h-16" />
                  <div className="font-bold">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-16" />
                  <div className="font-bold">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. RINCIAN SPPD — Matched to Excel "NATAR / PALAS / CANDIPURO" */}
          {/* ============================================================== */}
          {show('rincian') && (
            <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-10">
              <div className="text-center font-bold text-[13pt] underline mb-4">
                RINCIAN BIAYA PERJALANAN DINAS
              </div>

              <div className="text-[10.5pt] mb-3 space-y-0.5">
                <div>Lampiran SPPD Nomor : {spj.nomorSPPD}</div>
                <div>Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
              </div>

              <table className="w-full border border-black text-[10pt] mb-4">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-black p-2 w-10">NO</th>
                    <th className="border border-black p-2 text-center">PERINCIAN BIAYA</th>
                    <th className="border border-black p-2 text-right w-32">JUMLAH (Rp)</th>
                    <th className="border border-black p-2 text-left w-44">KETERANGAN</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-2 text-center align-top">I.</td>
                    <td className="border border-black p-2 align-top">
                      <div className="font-bold">Uang Saku :</div>
                      <div>
                        a. Uang Saku {biaya.jumlahPegawai} ({terbilangAngka(biaya.jumlahPegawai)})
                        orang x {biaya.jumlahHari} hari
                      </div>
                      <div className="pl-4">
                        Rp. {formatAngka(spj.rincianBiaya.uangHarianPerOrang)} x{' '}
                        {biaya.jumlahPegawai} orang x {biaya.jumlahHari} hari
                      </div>
                    </td>
                    <td className="border border-black p-2 text-right align-bottom">
                      {formatAngka(biaya.totalUangHarian)}
                    </td>
                    <td className="border border-black p-2 align-top">
                      <div>{spj.tempatTujuan}</div>
                      <div>Tanggal {formatTanggalID(spj.tanggalBerangkat)}</div>
                    </td>
                  </tr>

                  {biaya.totalTransport > 0 && (
                    <tr>
                      <td className="border border-black p-2 text-center align-top">II.</td>
                      <td className="border border-black p-2">
                        Biaya Transportasi / BBM ({spj.alatAngkut})
                      </td>
                      <td className="border border-black p-2 text-right">
                        {formatAngka(biaya.totalTransport)}
                      </td>
                      <td className="border border-black p-2">Sesuai Bukti</td>
                    </tr>
                  )}

                  {biaya.totalPenginapan > 0 && (
                    <tr>
                      <td className="border border-black p-2 text-center align-top">III.</td>
                      <td className="border border-black p-2">
                        Biaya Penginapan ({biaya.jumlahPegawai} orang x {spj.rincianBiaya.jumlahMalam}{' '}
                        malam x Rp {formatAngka(spj.rincianBiaya.penginapanPerMalam)})
                      </td>
                      <td className="border border-black p-2 text-right">
                        {formatAngka(biaya.totalPenginapan)}
                      </td>
                      <td className="border border-black p-2">Sesuai Bill</td>
                    </tr>
                  )}

                  {biaya.totalRepresentasi > 0 && (
                    <tr>
                      <td className="border border-black p-2 text-center align-top">IV.</td>
                      <td className="border border-black p-2">
                        Uang Representasi ({biaya.jumlahHari} hari x Rp{' '}
                        {formatAngka(spj.rincianBiaya.representasi)})
                      </td>
                      <td className="border border-black p-2 text-right">
                        {formatAngka(biaya.totalRepresentasi)}
                      </td>
                      <td className="border border-black p-2">-</td>
                    </tr>
                  )}

                  <tr className="font-bold">
                    <td className="border border-black p-2" />
                    <td className="border border-black p-2">
                      Jumlah....................................................................
                    </td>
                    <td className="border border-black p-2 text-right">
                      {formatAngka(biaya.grandTotal)}
                    </td>
                    <td className="border border-black p-2" />
                  </tr>
                  <tr>
                    <td className="border border-black p-2" />
                    <td colSpan={3} className="border border-black p-2 italic">
                      <strong>Terbilang :</strong> {terbilangRupiah(biaya.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-8 text-[10pt] mb-6">
                <div>
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="mt-2">Telah dibayar jumlah uang sebesar :</div>
                  <div className="font-bold">{formatRupiah(biaya.grandTotal)}</div>
                  <div className="italic mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Bendahara Pengeluaran</div>
                    <div className="h-14" />
                    <div className="font-bold">{bendahara.nama}</div>
                    <div>NIP. {bendahara.nip}</div>
                  </div>
                </div>
                <div>
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="mt-2">Telah menerima jumlah uang sebesar :</div>
                  <div className="font-bold">{formatRupiah(biaya.grandTotal)}</div>
                  <div className="italic mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Yang menerima</div>
                    <div className="h-14" />
                    <div className="font-bold uppercase">{ketuaPelaksana.nama}</div>
                    <div>NIP. {ketuaPelaksana.nip}</div>
                  </div>
                </div>
              </div>

              {/* Perhitungan SPPD Rampung */}
              <div className="border-t-2 border-black pt-4">
                <div className="text-center font-bold underline mb-3">PERHITUNGAN SPPD RAMPUNG</div>
                <table className="w-full max-w-md mx-auto text-[10.5pt] mb-5">
                  <tbody>
                    <tr>
                      <td className="py-0.5">Ditetapkan sejumlah</td>
                      <td className="w-4">:</td>
                      <td>Rp.</td>
                      <td className="text-right font-bold">{formatAngka(biaya.grandTotal)}</td>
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
                      <td colSpan={2} className="font-bold">
                        Rp. Nihil
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-center text-[10.5pt]">
                  <div className="font-bold uppercase">PEJABAT PENATAUSAHAAN KEUANGAN</div>
                  <div className="h-16" />
                  <div className="font-bold">{ppkKeuangan.nama}</div>
                  <div>NIP. {ppkKeuangan.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. LAMPIRAN SPPD (SURAT PERNYATAAN) — Matched to Uploaded PDF  */}
          {/* ============================================================== */}
          {show('lampiran') && (
            <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-12">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="text-center font-bold text-[13pt] underline tracking-wide mb-5">
                SURAT PERNYATAAN
              </div>

              <div className="text-[11pt] mb-3">Saya yang melaksanakan perjalanan dinas :</div>

              <div className="space-y-3 mb-6 text-[11pt]">
                {spj.pegawai.map((p, idx) => (
                  <table key={idx} className="w-full">
                    <tbody>
                      <tr>
                        <td className="w-7 align-top">{idx + 1}.</td>
                        <td className="w-40 align-top">N a m a</td>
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

              <p className="text-justify text-[11pt] leading-relaxed mb-8">
                Dengan ini menyatakan bahwa benar melakukan Perjalanan Dinas sesuai dengan Surat
                Perintah Tugas No. {nomorStTampil} Tanggal {formatTanggalID(spj.tanggalBerangkat)}{' '}
                dengan tujuan {spj.tempatTujuan} dan bukti perjalanan yang dilampirkan pada SPJ
                adalah asli serta dapat dipertanggung jawabkan sesuai dengan peraturan
                perundang-undangan yang berlaku.
              </p>

              <div className="grid grid-cols-2 gap-8 text-[11pt] mb-10">
                <div>
                  <div>&nbsp;</div>
                  <div>Pejabat Penatausahaan Keuangan</div>
                  <div className="h-20" />
                  <div className="font-bold underline uppercase">{ppkKeuangan.nama}</div>
                  <div>NIP. {ppkKeuangan.nip}</div>
                </div>
                <div>
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-20" />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>

              <div className="text-center text-[11pt] mb-5">Yang Melakukan Perjalanan</div>
              <table className="w-full max-w-lg mx-auto text-[11pt]">
                <tbody>
                  {spj.pegawai.map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-3 w-8">{idx + 1}.</td>
                      <td className="py-3">{p.nama}</td>
                      <td className="py-3 w-40 text-right">
                        {idx + 1}. .....................
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. LAPORAN HASIL PERJALANAN DINAS — Matched to 4-page PDF      */}
          {/* ============================================================== */}
          {show('laporan') && (
            <>
              {/* Halaman 1: Cover Laporan */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-12">
                <div className="text-[11pt] mb-5">
                  <div>Kepada Yth,</div>
                  <div>
                    {spj.penandatanganId === 'kadishub'
                      ? `Kepala Dinas Perhubungan ${instansi.kabupaten}`
                      : `Sekretaris Daerah ${instansi.kabupaten}`}
                  </div>
                  <div>Di –</div>
                  <div className="pl-12 underline">{kotaTitle}</div>
                </div>

                <table className="w-full text-[11pt] mb-4">
                  <tbody>
                    <tr>
                      <td className="w-28">Perihal</td>
                      <td className="w-4">:</td>
                      <td>LAPORAN HASIL PERJALANAN DINAS</td>
                    </tr>
                  </tbody>
                </table>

                <p className="text-justify text-[11pt] mb-4 leading-relaxed">
                  Berdasarkan Surat Perintah Tugas (SPT){' '}
                  {pejabat.jabatanResmi.replace(/\n/g, ' ')} Nomor : {nomorStTampil} tanggal{' '}
                  {formatTanggalID(spj.tanggalBerangkat)} perihal Perjalanan Dinas ke{' '}
                  {spj.tempatTujuan};
                </p>

                <div className="text-[11pt] mb-1">Pejabat yang diperintah :</div>
                <table className="w-full text-[11pt] mb-3">
                  <tbody>
                    <tr>
                      <td className="w-44">Nama Pegawai</td>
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

                <div className="text-[11pt] mb-1">Pengikut :</div>
                <table className="w-full border border-black text-[10.5pt] mb-5">
                  <thead>
                    <tr>
                      <th className="border border-black p-1.5 w-10">No</th>
                      <th className="border border-black p-1.5">Nama/NIP</th>
                      <th className="border border-black p-1.5 w-40">Pangkat/Gol</th>
                      <th className="border border-black p-1.5 w-36">Jabatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pengikut.length === 0 ? (
                      <tr>
                        <td className="border border-black p-1.5 text-center">-</td>
                        <td className="border border-black p-1.5">-</td>
                        <td className="border border-black p-1.5 text-center">-</td>
                        <td className="border border-black p-1.5 text-center">-</td>
                      </tr>
                    ) : (
                      pengikut.map((pg, idx) => (
                        <tr key={idx}>
                          <td className="border border-black p-1.5 text-center">{idx + 1}.</td>
                          <td className="border border-black p-1.5">
                            <div className="uppercase">{pg.nama}</div>
                            <div>NIP. {pg.nip}</div>
                          </td>
                          <td className="border border-black p-1.5 text-center">{pg.pangkat}</td>
                          <td className="border border-black p-1.5 text-center">{pg.jabatan}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                <table className="w-full text-[11pt] mb-8">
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

                <div className="flex justify-end">
                  <div className="w-72 text-[11pt]">
                    <div>
                      {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                    </div>
                    <div className="mt-1">Yang Melakukan Perjalanan Dinas</div>
                    <div className="h-20" />
                    <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                    <div>NIP. {ketuaPelaksana.nip}</div>
                  </div>
                </div>
              </div>

              {/* Halaman 2: Lampiran Detail Hasil Perjalanan */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-12">
                <div className="text-center font-bold text-[12pt] mb-4">
                  Agenda: {spj.peruntukan}
                </div>

                <div className="font-bold text-[11pt] mb-4">
                  Instansi Penyelenggara:{' '}
                  {spj.laporanHasil.instansiPenyelenggara || spj.tempatTujuan}
                </div>

                <div className="space-y-4 text-[11pt]">
                  <div>
                    <div className="font-bold mb-2">I. Informasi Pelaksanaan</div>
                    <table className="w-full">
                      <tbody>
                        <tr>
                          <td className="w-44 py-1 align-top">Hari / Tanggal</td>
                          <td className="w-4 py-1 align-top">:</td>
                          <td className="py-1 align-top">
                            {formatHariTanggalID(spj.tanggalBerangkat)}
                            {spj.tanggalKembali > spj.tanggalBerangkat
                              ? ` s/d ${formatHariTanggalID(spj.tanggalKembali)}`
                              : ''}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 align-top">Waktu Pelaksanaan</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 align-top">{spj.jamPelaksanaan}</td>
                        </tr>
                        <tr>
                          <td className="py-1 align-top">Tempat / Lokasi</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 align-top">{spj.tempatTujuan}</td>
                        </tr>
                        {spj.laporanHasil.pimpinanRapat &&
                          spj.laporanHasil.pimpinanRapat !== '-' && (
                            <tr>
                              <td className="py-1 align-top">Pimpinan Rapat</td>
                              <td className="py-1 align-top">:</td>
                              <td className="py-1 align-top">{spj.laporanHasil.pimpinanRapat}</td>
                            </tr>
                          )}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <div className="font-bold mb-1.5">II. Pendahuluan &amp; Pelaksana Tugas</div>
                    <p className="text-justify mb-2">{spj.laporanHasil.pendahuluan}</p>
                    <ul className="list-disc pl-6 space-y-0.5">
                      {spj.pegawai.map((p, idx) => (
                        <li key={idx}>
                          {p.nama} ({p.jabatan})
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-bold mb-1.5">III. Poin Pembahasan / Hasil Kegiatan</div>
                    <ol className="list-decimal pl-6 space-y-2 text-justify">
                      {(spj.laporanHasil.hasilKegiatan || []).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ol>
                  </div>

                  <div>
                    <div className="font-bold mb-1.5">
                      IV. Catatan Tinjauan Lapangan, Kesimpulan &amp; Saran
                    </div>
                    <p className="text-justify mb-2">
                      <strong>Kesimpulan:</strong> {spj.laporanHasil.kesimpulan}
                    </p>
                    <p className="text-justify">
                      <strong>Saran / Tindak Lanjut:</strong> {spj.laporanHasil.saran}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 7. FOTO KEGIATAN SPPD — Matched to 20-page Vertical PDF!       */}
          {/* ============================================================== */}
          {show('foto') && (
            <>
              {/* Quick upload bar (hidden when printing) */}
              <div className="no-print p-3.5 rounded-2xl bg-[#F3EEFF] border-2 border-dashed border-[#8E5CD6] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#4B2680]">
                  Upload foto Timemark / dokumentasi kegiatan (otomatis tertata 2 foto per halaman A4 seperti contoh):
                </div>
                <label className="tactile-card px-4 py-2 rounded-xl bg-[#8E5CD6] text-white font-display font-bold text-xs border-b-3 border-[#653AA5] cursor-pointer flex items-center gap-1.5">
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
                  className="print-page paper-sheet rounded-2xl border border-slate-300 shadow-md p-8 sm:p-10 flex flex-col items-center"
                >
                  {/* Exact centered bold serif header from uploaded 20-page Foto Kegiatan PDF */}
                  <div className="text-center font-bold text-[12pt] leading-snug mb-5 max-w-2xl space-y-1.5">
                    <div>{spj.peruntukan}</div>
                    <div>Tempat : {spj.tempatTujuan}</div>
                    <div>{formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}</div>
                  </div>

                  {pageFotos.length > 0 ? (
                    <div className="w-full max-w-md flex flex-col items-center gap-4">
                      {pageFotos.map((foto, idx) => (
                        <div key={foto.id || idx} className="w-full flex flex-col items-center">
                          <img
                            src={foto.url}
                            alt={foto.caption || `Foto Kegiatan ${idx + 1}`}
                            className="w-full max-h-[380px] object-contain"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="w-full max-w-md flex flex-col items-center gap-5">
                      {[1, 2].map((n) => (
                        <div
                          key={n}
                          className="w-full h-72 border border-dashed border-black/50 flex flex-col items-center justify-center text-center text-[10pt] text-slate-500"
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
