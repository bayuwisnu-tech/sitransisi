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
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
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
  { id: 'sppd', num: '2', label: 'Surat Perjalanan Dinas (SPD)', color: '#7482D6', softBg: '#F0F2FD', icon: ClipboardList },
  { id: 'tanda_terima', num: '3', label: 'Tanda Terima SPPD', color: '#53D3D1', softBg: '#EBFBF9', icon: Receipt },
  { id: 'rincian', num: '4', label: 'Rincian Biaya SPPD', color: '#F6B744', softBg: '#FFF7E6', icon: Calculator },
  { id: 'lampiran', num: '5', label: 'Lampiran (Surat Pernyataan)', color: '#4FB6F8', softBg: '#EAF6FF', icon: Paperclip },
  { id: 'laporan', num: '6', label: 'Laporan Hasil Perjalanan', color: '#53D3D1', softBg: '#EBFBF9', icon: FileCheck2 },
  { id: 'foto', num: '7', label: 'Foto Kegiatan SPPD', color: '#7482D6', softBg: '#F0F2FD', icon: Camera },
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const KopSurat: React.FC<{
  instansi: InstansiConfig;
  jenis: 'bupati' | 'setda' | 'dishub';
}> = ({ instansi, jenis }) => {
  if (jenis === 'bupati') {
    return (
      <div className="text-center mb-3">
        <div className="flex flex-col items-center justify-center">
          <img
            src="/logo-lamsel.png"
            alt="Logo Pemda Lampung Selatan"
            className="h-[72px] w-auto object-contain mb-1"
          />
          <div className="text-[15pt] font-bold tracking-wide uppercase leading-tight">
            BUPATI {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
          <div className="text-[9.5pt] mt-0.5">{instansi.alamatSetda}</div>
          <div className="text-[9pt]">{instansi.teleponSetda}</div>
        </div>
        <div className="kop-divider-single" />
      </div>
    );
  }

  if (jenis === 'setda') {
    // Matches Screenshot #2 (ST TTD Asisten / Sekda) pixel-for-pixel!
    return (
      <div className="mb-2.5">
        <div className="flex items-center gap-4 px-2">
          <img
            src="/logo-lamsel.png"
            alt="Logo Pemda Lampung Selatan"
            className="h-[76px] w-auto object-contain shrink-0"
          />
          <div className="flex-1 text-center pr-6">
            <div className="text-[13.5pt] tracking-wide uppercase leading-snug">
              PEMERINTAH {instansi.kabupaten}
            </div>
            <div className="text-[19pt] font-bold uppercase tracking-wide leading-tight">
              SEKRETARIAT DAERAH
            </div>
            <div className="text-[9pt] leading-snug mt-0.5">{instansi.alamatSetda}</div>
            <div className="text-[9pt] leading-snug">{instansi.teleponSetda}</div>
          </div>
        </div>
        <div className="kop-divider-single" />
      </div>
    );
  }

  // Matches Screenshot #3 (Dishub Lampung Selatan Kop Surat with BOTH official PNG logos!)
  return (
    <div className="mb-2.5">
      <div className="flex items-center justify-between gap-3 px-2">
        <img
          src="/logo-lamsel.png"
          alt="Logo Pemda Lampung Selatan"
          className="h-[74px] w-auto object-contain shrink-0"
        />
        <div className="flex-1 text-center">
          <div className="text-[13pt] font-bold uppercase tracking-wide leading-tight">
            PEMERINTAH {instansi.kabupaten}
          </div>
          <div className="text-[18pt] font-bold uppercase tracking-wide leading-tight mt-0.5">
            {instansi.dinas}
          </div>
          <div className="text-[9.5pt] font-bold leading-snug mt-0.5">{instansi.alamat}</div>
          <div className="text-[11pt] font-bold uppercase tracking-wide">
            {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
        </div>
        <img
          src="/logo-dishub.png"
          alt="Logo Dinas Perhubungan"
          className="h-[72px] w-auto object-contain shrink-0"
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
  const [uploading, setUploading] = useState(false);
  const [verifNote, setVerifNote] = useState(spj.catatanVerifikasi || '');
  const [updatingMeta, setUpdatingMeta] = useState(false);

  // Quick inline report expander right inside Berkas #6!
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

  // Chunk photos 2 per page
  const photoPages: FotoKegiatan[][] = [];
  const allPhotos = spj.fotoKegiatan || [];
  if (allPhotos.length === 0) {
    photoPages.push([]);
  } else {
    for (let i = 0; i < allPhotos.length; i += 2) {
      photoPages.push(allPhotos.slice(i, i + 2));
    }
  }

  // Build structured report sections cleanly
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
  let sectionCounter = 1; // I. Informasi Pelaksanaan

  const show = (id: DocType) => activeDoc === 'all' || activeDoc === id;
  const kotaUpper = (instansi.kotaKedudukan || 'Kalianda').toUpperCase();
  const kotaTitle = instansi.kotaKedudukan || 'Kalianda';

  return (
    <div className="space-y-5">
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
          {/* 1. SURAT TUGAS (ST) — Exact Match to Screenshot #2             */}
          {/* ============================================================== */}
          {show('st') && (
            <div className="print-page paper-st rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-11">
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} />

              <div className="text-center mb-5">
                <div className="text-[11.5pt] tracking-wider uppercase">SURAT TUGAS</div>
                <div className="text-[10.5pt] mt-0.5">Nomor : {nomorStTampil}</div>
              </div>

              {pejabat.useSrikandi && (
                <div className="no-print mb-4 p-2.5 border border-dashed border-black bg-amber-50/70 text-[9.5pt] leading-snug font-sans">
                  <strong>Alur Aplikasi SRIKANDI:</strong> Surat Tugas bertanda tangan{' '}
                  <strong>{pejabat.jabatanLabel}</strong> wajib diajukan &amp; ditandatangani
                  secara elektronik melalui <strong>Aplikasi SRIKANDI</strong>.
                </div>
              )}

              {/* Unified 3-column table so ALL colons align straight vertically! */}
              <table className="w-full text-[10.5pt] leading-[1.45]">
                <tbody>
                  {/* Dasar */}
                  <tr>
                    <td className="align-top w-[122px] pb-3">Dasar</td>
                    <td className="align-top w-5 pb-3">:</td>
                    <td className="align-top pb-3">
                      <table className="w-full">
                        <tbody>
                          {dasarItems.map((item, idx) => (
                            <tr key={idx}>
                              <td className="align-top w-6 pb-1">{idx + 1}.</td>
                              <td className="align-top text-justify pb-1">{item}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>

                  {/* MEMERINTAHKAN : */}
                  <tr>
                    <td colSpan={3} className="text-center py-2.5 tracking-wider">
                      MEMERINTAHKAN :
                    </td>
                  </tr>

                  {/* Kepada */}
                  <tr>
                    <td className="align-top pb-3">Kepada</td>
                    <td className="align-top pb-3">:</td>
                    <td className="align-top pb-3">
                      <div className="space-y-3.5">
                        {spj.pegawai.map((p, idx) => (
                          <table key={idx} className="w-full">
                            <tbody>
                              <tr>
                                <td className="w-6 align-top">{idx + 1}.</td>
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
                    </td>
                  </tr>

                  {/* Untuk */}
                  <tr>
                    <td className="align-top pt-2 pb-1">Untuk</td>
                    <td className="align-top pt-2 pb-1">:</td>
                    <td className="align-top pt-2 pb-1 text-justify">{spj.peruntukan}</td>
                  </tr>

                  {/* Hari/Tanggal */}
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

                  {/* Waktu/Lokasi */}
                  <tr>
                    <td className="align-top py-0.5">Waktu/Lokasi</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      {spj.jamPelaksanaan}, {spj.tempatTujuan}
                    </td>
                  </tr>

                  {/* Keterangan */}
                  <tr>
                    <td className="align-top pt-1">Keterangan</td>
                    <td className="align-top pt-1">:</td>
                    <td className="align-top pt-1">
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

              {/* Right-aligned Signature Block (exact match to Screenshot #2) */}
              <div className="mt-10 ml-[48%] text-[10.5pt] leading-[1.4]">
                <div className="mb-3">
                  {kotaUpper}, {formatTanggalID(spj.tanggalSurat)}
                </div>
                {pejabat.atasNama && <div>{pejabat.atasNama}</div>}
                <div className="whitespace-pre-line">{pejabat.jabatanResmi}</div>

                {pejabat.useSrikandi ? (
                  <div className="my-4 p-2.5 border border-black text-center text-[9.5pt] italic max-w-xs">
                    Ditandatangani secara elektronik melalui
                    <br />
                    <strong>APLIKASI SRIKANDI (BSrE)</strong>
                  </div>
                ) : (
                  <div className="h-[72px]" />
                )}

                <div>{pejabat.nama}</div>
                {pejabat.pangkat && <div>{pejabat.pangkat}</div>}
                {pejabat.nip && pejabat.nip !== '-' && <div>NIP. {pejabat.nip}</div>}
              </div>

              <div className="mt-8 text-[10pt] italic">1...Arsip-</div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. SURAT PERJALANAN DINAS (SPD) — Exact Match to Screenshot #3 */}
          {/* ============================================================== */}
          {show('sppd') && (
            <>
              {/* Lembar I */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-10">
                <KopSurat instansi={instansi} jenis="dishub" />

                <div className="flex justify-end text-[9.5pt] mb-2">
                  <table>
                    <tbody>
                      <tr>
                        <td className="pr-3">Lembar ke</td>
                        <td>:</td>
                      </tr>
                      <tr>
                        <td className="pr-3">Kode No.</td>
                        <td>:</td>
                      </tr>
                      <tr>
                        <td className="pr-3">Nomor</td>
                        <td>: {spj.nomorSPPD}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-center font-bold text-[12.5pt] underline tracking-wide mb-3">
                  SURAT PERJALANAN DINAS (SPD)
                </div>

                {/* Exact clean border structure matching Screenshot #3 */}
                <table className="w-full border border-black text-[10pt]">
                  <tbody>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 w-8 text-center align-top">1.</td>
                      <td className="border-r border-black px-2 py-1.5 w-[44%] align-top">
                        Pejabat Pembuat Komitmen
                      </td>
                      <td className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>
                        {kadishub.nama}
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">2.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Nama/NIP Pegawai yang melaksanakan Perjalanan Dinas
                      </td>
                      <td className="px-2 py-1.5 align-top">
                        <div className="flex">
                          <span className="mr-2">:</span>
                          <div>
                            <div className="uppercase">{ketuaPelaksana.nama}</div>
                            {ketuaPelaksana.nip && ketuaPelaksana.nip !== '-' && (
                              <div className="text-[9.5pt]">NIP. {ketuaPelaksana.nip}</div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">3.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-1">
                        <div>a. Pangkat dan Golongan</div>
                        <div>b. Jabatan/Instansi</div>
                        <div>c. Tingkat Biaya Perjalanan Dinas</div>
                      </td>
                      <td className="px-2 py-1.5 align-top space-y-1">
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
                      <td className="border-r border-black px-2 py-2 text-center align-top">4.</td>
                      <td className="border-r border-black px-2 py-2 align-top">
                        Maksud Perjalanan Dinas
                      </td>
                      <td className="px-2 py-2 align-top">
                        <div className="flex">
                          <span className="mr-2">:</span>
                          <span className="text-justify">{spj.peruntukan}</span>
                        </div>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">5.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Alat Angkut yang dipergunakan
                      </td>
                      <td className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>
                        {spj.alatAngkut}
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">6.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-1">
                        <div>a. Tempat Berangkat</div>
                        <div>b. Tempat Tujuan</div>
                      </td>
                      <td className="px-2 py-1.5 align-top space-y-1">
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
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">7.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-1">
                        <div>a. Lamanya Perjalanan Dinas</div>
                        <div>b. Tanggal Berangkat</div>
                        <div>c. Tanggal Harus Kembali/tiba ditempat baru</div>
                      </td>
                      <td className="px-2 py-1.5 align-top space-y-1">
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
                    {/* Row 8: Pengikut with exact 3 sub-columns */}
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">8.</td>
                      <td colSpan={2} className="p-0">
                        <table className="w-full text-[9.5pt]">
                          <thead>
                            <tr className="border-b border-black">
                              <th className="border-r border-black px-2 py-1 text-center font-normal w-[46%]">
                                PENGIKUT : Nama
                              </th>
                              <th className="border-r border-black px-2 py-1 text-center font-normal w-[24%]">
                                Tanggal Lahir
                              </th>
                              <th className="px-2 py-1 text-center font-normal w-[30%]">
                                Keterangan
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {pengikut.length === 0 ? (
                              <tr>
                                <td className="border-r border-black px-2 py-1.5 text-center">-</td>
                                <td className="border-r border-black px-2 py-1.5 text-center">-</td>
                                <td className="px-2 py-1.5 text-center">-</td>
                              </tr>
                            ) : (
                              pengikut.map((pg, idx) => (
                                <tr
                                  key={idx}
                                  className={idx < pengikut.length - 1 ? 'border-b border-black/40' : ''}
                                >
                                  <td className="border-r border-black px-2 py-1 uppercase">
                                    <span className="inline-block w-7">
                                      {String(idx + 1).padStart(2, '0')}.
                                    </span>
                                    {pg.nama}
                                  </td>
                                  <td className="border-r border-black px-2 py-1 text-center">
                                    {pg.tanggalLahir || '-'}
                                  </td>
                                  <td className="px-2 py-1 text-center">-</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">9.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top space-y-1">
                        <div>Pembebanan Anggaran</div>
                        <div>a. Instansi</div>
                        <div>b. Akun</div>
                      </td>
                      <td className="px-2 py-1.5 align-top space-y-1">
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
                      <td className="border-r border-black px-2 py-1.5 text-center align-top">10.</td>
                      <td className="border-r border-black px-2 py-1.5 align-top">
                        Keterangan Lain-lain
                      </td>
                      <td className="px-2 py-1.5 align-top">
                        <span className="mr-2">:</span>-
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end mt-5">
                  <div className="w-[330px] text-[10pt]">
                    <table className="mb-3">
                      <tbody>
                        <tr>
                          <td className="w-28">Dikeluarkan di</td>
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
                    <div className="h-[62px]" />
                    <div className="text-center leading-snug">
                      <div className="font-bold underline">{kadishub.nama}</div>
                      <div>{kadishub.pangkat}</div>
                      <div>NIP. {kadishub.nip}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lembar II (Halaman Belakang / Visum) */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-10">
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
          {/* 3. TANDA TERIMA — Exact Match to Screenshot #4 (Excel Style)   */}
          {/* ============================================================== */}
          {show('tanda_terima') && (
            <div className="print-page paper-excel rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-10">
              <div className="text-center font-bold text-[12.5pt] uppercase tracking-tight">
                TANDA TERIMA BIAYA PERJALANAN DINAS DALAM DAERAH
              </div>
              <div className="text-center text-[10.5pt] mt-0.5 mb-5">
                SPPD NO. {spj.nomorSPPD}
              </div>

              <table className="w-full border border-black text-[9.5pt]">
                <thead>
                  <tr>
                    <th className="border border-black px-1.5 py-2 w-8 text-center font-bold">NO</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">NAMA/NIP</th>
                    <th className="border border-black px-2 py-2 text-center font-bold w-28">
                      PANGKAT/GOL
                    </th>
                    <th className="border border-black px-2 py-2 text-center font-bold">JABATAN</th>
                    <th className="border border-black px-2 py-2 text-center font-bold w-24 leading-tight">
                      LAMA PERJALANAN DINAS
                    </th>
                    <th className="border border-black px-2 py-2 text-center font-bold w-24 leading-tight">
                      JUMLAH DITERIMA (Rp)
                    </th>
                    <th className="border border-black px-2 py-2 text-center font-bold w-24">
                      Tanda Tangan
                    </th>
                    <th className="border border-black px-2 py-2 text-center font-bold w-32">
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
                        <td className="border border-black px-1.5 py-2.5 text-center align-middle">
                          {idx + 1}
                        </td>
                        <td className="border border-black px-2 py-2.5 align-middle leading-snug">
                          <div className="uppercase">{p.nama}</div>
                          <div>NIP. {p.nip}</div>
                        </td>
                        <td className="border border-black px-2 py-2.5 text-center align-middle leading-snug">
                          <div>{pg.pangkat}</div>
                          {pg.gol && <div>{pg.gol}</div>}
                        </td>
                        <td className="border border-black px-2 py-2.5 text-center align-middle">
                          {p.jabatan}
                        </td>
                        <td className="border border-black px-2 py-2.5 text-center align-middle">
                          {lamaHari} ({terbilangAngka(lamaHari).toLowerCase()}) hari
                        </td>
                        <td className="border border-black px-2 py-2.5 text-right align-middle">
                          {formatAngka(perOrang)}
                        </td>
                        <td className="border border-black px-2 py-2 align-top h-14">
                          {idx + 1}.
                        </td>
                        {idx === 0 && (
                          <td
                            rowSpan={spj.pegawai.length + 1}
                            className="border border-black px-2 py-2 text-center align-middle leading-snug text-[9pt]"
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

              <div className="grid grid-cols-2 gap-12 mt-8 text-[10pt]">
                <div className="text-center">
                  <div>&nbsp;</div>
                  <div>Kepala Dinas</div>
                  <div className="h-[68px]" />
                  <div className="font-bold underline uppercase">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-[68px]" />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. RINCIAN BIAYA — Exact Match to Screenshot #5 (Excel Style)  */}
          {/* ============================================================== */}
          {show('rincian') && (
            <div className="print-page paper-excel rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-10">
              <div className="text-center font-bold text-[15pt] tracking-tight mb-4">
                RINCIAN BIAYA PERJALANAN DINAS
              </div>

              <div className="text-[10.5pt] mb-3 leading-snug">
                <div>Lampiran SPPD Nomor : {spj.nomorSPPD}</div>
                <div>Tanggal : {formatTanggalID(spj.tanggalBerangkat)}</div>
              </div>

              <table className="w-full border border-black text-[10pt] mb-4">
                <thead>
                  <tr>
                    <th className="border border-black px-2 py-1.5 w-10 text-center font-bold">NO</th>
                    <th className="border border-black px-2 py-1.5 text-center font-bold">
                      PERINCIAN BIAYA
                    </th>
                    <th className="border border-black px-2 py-1.5 w-32 text-center font-bold">
                      JUMLAH (Rp)
                    </th>
                    <th className="border border-black px-2 py-1.5 w-48 text-center font-bold">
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
                        <div className="mt-2">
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
                      <div className="h-4" />
                    </td>
                    <td className="border-r border-black px-2.5 py-1.5 text-right align-top leading-relaxed">
                      <div>&nbsp;</div>
                      <div>&nbsp;</div>
                      <div>{formatAngka(biaya.totalUangHarian)}</div>
                      {biaya.totalTransport > 0 && (
                        <div className="mt-2">{formatAngka(biaya.totalTransport)}</div>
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

                  {/* Jumlah Row */}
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

                  {/* Terbilang Row */}
                  <tr className="border-t border-black">
                    <td className="border-r border-black px-2 py-1" />
                    <td colSpan={3} className="px-2.5 py-1 font-bold italic">
                      <span className="mr-6">Terbilang :</span>
                      {terbilangRupiah(biaya.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Two-column Payment Confirmation matching Screenshot #5 */}
              <div className="grid grid-cols-2 gap-10 text-[10pt] mb-6 leading-snug">
                <div>
                  <div className="mb-3">
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Telah dibayar jumlah uang sebesar :</div>
                  <div className="flex items-center justify-between max-w-[170px]">
                    <span>Rp</span>
                    <span>{formatAngka(biaya.grandTotal)}</span>
                  </div>
                  <div className="mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Bendahara Pengeluaran</div>
                    <div className="h-[64px]" />
                    <div className="font-bold underline uppercase">{bendahara.nama}</div>
                    <div>NIP. {bendahara.nip}</div>
                  </div>
                </div>
                <div>
                  <div className="mb-3">
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Telah menerima jumlah uang sebesar :</div>
                  <div>Rp&nbsp;&nbsp;&nbsp;{formatAngka(biaya.grandTotal)}</div>
                  <div className="mb-3">{terbilangRupiah(biaya.grandTotal)}</div>
                  <div className="text-center">
                    <div>Yang menerima</div>
                    <div className="h-[64px]" />
                    <div className="font-bold underline uppercase">{ketuaPelaksana.nama}</div>
                    <div>NIP. {ketuaPelaksana.nip}</div>
                  </div>
                </div>
              </div>

              {/* Perhitungan SPPD Rampung matching Screenshot #5 */}
              <div className="pt-2">
                <div className="text-center text-[11pt] mb-3">PERHITUNGAN SPPD RAMPUNG</div>
                <table className="w-full max-w-[400px] text-[10.5pt] mb-5">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-52">Ditetapkan sejumlah</td>
                      <td className="w-4">:</td>
                      <td className="w-10">Rp.</td>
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

                <div className="text-center text-[10.5pt]">
                  <div className="uppercase">PEJABAT PENATAUSAHAAN KEUANGAN</div>
                  <div className="h-[64px]" />
                  <div className="font-bold underline uppercase">{ppkKeuangan.nama}</div>
                  <div>NIP. {ppkKeuangan.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. LAMPIRAN SPPD (SURAT PERNYATAAN)                            */}
          {/* ============================================================== */}
          {show('lampiran') && (
            <div className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-12">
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
          {/* 6. LAPORAN HASIL PERJALANAN DINAS — Match Screenshots #6, #7, #8 */}
          {/* ============================================================== */}
          {show('laporan') && (
            <>
              {/* Quick inline "Tambah Isi Laporan Lebih Lengkap" Panel */}
              <div className="no-print soft-card rounded-3xl p-4 space-y-3 border border-[#53D3D1]/40">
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
                    {/* Add Poin Pembahasan */}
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

                    {/* Add Extra Roman Section */}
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

              {/* Halaman 1: Cover Laporan (Exact match to Screenshot #6) */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-9 sm:p-12">
                <div className="text-[11pt] mb-5 leading-snug">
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
                <table className="w-full text-[11pt] mb-3 leading-snug">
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

                <div className="text-[11pt] mb-1">Pengikut :</div>
                <table className="w-full border border-black text-[10.5pt] mb-5">
                  <thead>
                    <tr>
                      <th className="border border-black px-2 py-1 w-10 text-center">No</th>
                      <th className="border border-black px-2 py-1 text-center">Nama/NIP</th>
                      <th className="border border-black px-2 py-1 w-40 text-center">Pangkat/Gol</th>
                      <th className="border border-black px-2 py-1 w-36 text-center">Jabatan</th>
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

                <table className="w-full text-[11pt] mb-8 leading-snug">
                  <tbody>
                    <tr>
                      <td className="w-64 align-top py-1">Obyek dan Lokasi yang dikunjungi</td>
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

                <div className="ml-[55%] text-[11pt] leading-snug">
                  <div>
                    {kotaTitle}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="mt-1">Yang Melakukan Perjalanan Dinas</div>
                  <div className="h-[72px]" />
                  <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                  <div>NIP. {ketuaPelaksana.nip}</div>
                </div>
              </div>

              {/* Halaman 2+: Lampiran Detail Laporan Lengkap (Exact match to Screenshots #7 & #8) */}
              <div className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-9 sm:p-12 space-y-5 text-[11pt] leading-[1.5]">
                <div className="text-center font-bold text-[12pt]">
                  Agenda: {lap.agenda || spj.peruntukan}
                </div>

                <div className="font-bold">
                  Instansi Penyelenggara: {lap.instansiPenyelenggara || spj.tempatTujuan}
                </div>

                {/* I. Informasi Pelaksanaan */}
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
                      {waktuSesi.map((sesi, idx) => (
                        <tr key={idx}>
                          <td className="py-1 align-top">
                            {idx === 0 ? 'Waktu Pelaksanaan' : ''}
                          </td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 align-top">{sesi}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="py-1 align-top">Tempat Rapat</td>
                        <td className="py-1 align-top">:</td>
                        <td className="py-1 align-top">{lap.tempatRapat || spj.tempatTujuan}</td>
                      </tr>
                      {lap.lokasiTinjauan && (
                        <tr>
                          <td className="py-1 align-top">Lokasi Tinjauan</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 align-top">{lap.lokasiTinjauan}</td>
                        </tr>
                      )}
                      {lap.pimpinanRapat && lap.pimpinanRapat !== '-' && (
                        <tr>
                          <td className="py-1 align-top">Pimpinan Rapat</td>
                          <td className="py-1 align-top">:</td>
                          <td className="py-1 align-top">{lap.pimpinanRapat}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* II. Peserta Hadir (if filled) */}
                {pesertaGroups.length > 0 && (() => {
                  const num = ROMAN[sectionCounter++] || 'II';
                  return (
                    <div>
                      <div className="font-bold mb-2">{num}. Peserta Hadir</div>
                      <div className="space-y-3">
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

                {/* III. Poin Pembahasan / Hasil Kegiatan */}
                {poinList.length > 0 && (() => {
                  const num = ROMAN[sectionCounter++] || 'III';
                  return (
                    <div>
                      <div className="font-bold mb-2">
                        {num}. Poin Pembahasan / Hasil Pelaksanaan Kegiatan
                      </div>
                      <div className="space-y-4">
                        {poinList.map((poin, idx) => (
                          <div key={idx} className="group relative">
                            <div className="flex items-start justify-between gap-2 mb-1.5">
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

                {/* IV.+ Dynamic Extra Sections (Site Visit, Tindak Lanjut, etc.) */}
                {extraSections.map((bag, idx) => {
                  const num = ROMAN[sectionCounter++] || String(sectionCounter);
                  return (
                    <div key={idx} className="group relative">
                      <div className="flex items-start justify-between gap-2 font-bold mb-2">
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
                      <div className="space-y-2.5 text-justify">
                        {splitParagraphs(bag.isi).map((par, pi) => (
                          <p key={pi}>{par}</p>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {/* Fallback Kesimpulan & Saran if user didn't add extra sections */}
                {extraSections.length === 0 && (lap.kesimpulan || lap.saran) && (() => {
                  const num = ROMAN[sectionCounter++] || 'IV';
                  return (
                    <div>
                      <div className="font-bold mb-2">{num}. Kesimpulan dan Saran</div>
                      {lap.kesimpulan && (
                        <p className="text-justify mb-2">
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
          {/* 7. FOTO KEGIATAN SPPD                                          */}
          {/* ============================================================== */}
          {show('foto') && (
            <>
              <div className="no-print p-3.5 rounded-2xl bg-[#F0F2FD] border-2 border-dashed border-[#7482D6]/50 flex flex-wrap items-center justify-between gap-2">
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
                  className="print-page paper-sheet rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 flex flex-col items-center"
                >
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
