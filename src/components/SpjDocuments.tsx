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
  formatRentangHari,
  formatRentangTanggal,
  formatRupiah,
  formatTanggalID,
  hitungLamaHari,
  hitungTotalBiaya,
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
  short: string;
  bg: string;
  border: string;
  text: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'st',
    num: '1',
    label: 'Surat Tugas (ST)',
    short: 'Surat Tugas',
    bg: 'bg-[#FFD147]',
    border: 'border-[#D9A300]',
    text: 'text-[#1B2A4A]',
    icon: FileText,
  },
  {
    id: 'sppd',
    num: '2',
    label: 'Blangko SPPD',
    short: 'Blangko SPPD',
    bg: 'bg-[#7378DF]',
    border: 'border-[#4D52B8]',
    text: 'text-white',
    icon: ClipboardList,
  },
  {
    id: 'tanda_terima',
    num: '3',
    label: 'Tanda Terima SPPD',
    short: 'Tanda Terima',
    bg: 'bg-[#3AB879]',
    border: 'border-[#228B56]',
    text: 'text-white',
    icon: Receipt,
  },
  {
    id: 'rincian',
    num: '4',
    label: 'Rincian SPPD',
    short: 'Rincian Biaya',
    bg: 'bg-[#1E5AA8]',
    border: 'border-[#123D78]',
    text: 'text-white',
    icon: Calculator,
  },
  {
    id: 'lampiran',
    num: '5',
    label: 'Lampiran SPPD',
    short: 'Lampiran & Riil',
    bg: 'bg-[#F26444]',
    border: 'border-[#B83D20]',
    text: 'text-white',
    icon: Paperclip,
  },
  {
    id: 'laporan',
    num: '6',
    label: 'Laporan Hasil Perjalanan',
    short: 'Laporan Hasil',
    bg: 'bg-[#1496A8]',
    border: 'border-[#0D6B78]',
    text: 'text-white',
    icon: FileCheck2,
  },
  {
    id: 'foto',
    num: '7',
    label: 'Foto Kegiatan SPPD',
    short: 'Foto Kegiatan',
    bg: 'bg-[#8E5CD6]',
    border: 'border-[#653AA5]',
    text: 'text-white',
    icon: Camera,
  },
];

const KopSurat: React.FC<{
  instansi: InstansiConfig;
  jenis: 'bupati' | 'setda' | 'dishub';
}> = ({ instansi, jenis }) => {
  if (jenis === 'bupati') {
    return (
      <div className="text-center mb-3">
        <div className="flex flex-col items-center justify-center">
          {/* Emblem Garuda / Pemda */}
          <div className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center font-bold text-xs mb-1.5">
            PEMDA
          </div>
          <div className="text-[15pt] font-bold tracking-wide uppercase">
            BUPATI {instansi.kabupaten.replace(/^KABUPATEN\s+/i, '')}
          </div>
          <div className="text-[9.5pt] mt-0.5">
            {instansi.alamat} • Telp. {instansi.telepon} • Email: {instansi.email}
          </div>
        </div>
        <div className="kop-divider" />
      </div>
    );
  }

  return (
    <div className="mb-3">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-lg border-2 border-black flex flex-col items-center justify-center text-[8pt] font-bold text-center leading-tight shrink-0">
          <span>LOGO</span>
          <span>PEMDA</span>
        </div>
        <div className="flex-1 text-center pr-12">
          <div className="text-[12pt] font-bold uppercase tracking-wide">
            PEMERINTAH {instansi.kabupaten}
          </div>
          <div className="text-[15pt] font-bold uppercase tracking-wide">
            {jenis === 'setda' ? 'SEKRETARIAT DAERAH' : instansi.dinas}
          </div>
          <div className="text-[9.5pt] leading-snug mt-0.5">
            {instansi.alamat} Kode Pos {instansi.kodePos}
          </div>
          <div className="text-[9pt]">
            Telp. {instansi.telepon} • Email: {instansi.email} • Website: {instansi.website}
          </div>
        </div>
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

  const isAdmin = user.role === 'admin_sekretariat';
  const instansi = master.instansi;
  const bidang = master.bidangList.find((b) => b.id === spj.bidangId) || master.bidangList[0];
  const pejabat: PejabatPenandatangan =
    master.pejabatPenandatangan.find((p) => p.id === spj.penandatanganId) ||
    master.pejabatPenandatangan[3];
  const kadishub =
    master.pejabatPenandatangan.find((p) => p.id === 'kadishub') || master.pejabatPenandatangan[3];
  const pptk = instansi.pptk[spj.bidangId] || instansi.pptk.sekretariat;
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
  const nomorStTampil = spj.penandatanganId === 'bupati' && spj.srikandiNomor ? spj.srikandiNomor : spj.nomorST;

  const handlePrint = (docToPrint?: DocType) => {
    if (docToPrint && docToPrint !== activeDoc) {
      setActiveDoc(docToPrint);
      setTimeout(() => window.print(), 120);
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
          caption: `Dokumentasi ${spj.peruntukan.slice(0, 75)}`,
          lokasi: spj.tempatTujuan,
          waktu: `${formatHariTanggalID(spj.tanggalBerangkat)} (${spj.jamPelaksanaan})`,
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

  const show = (id: DocType) => activeDoc === 'all' || activeDoc === id;

  return (
    <div className="space-y-5">
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-[#FEF9EA] p-4 rounded-3xl border-2 border-[#1B2A4A]/15">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="tactile-card px-3.5 py-2 rounded-2xl bg-white border-2 border-b-4 border-[#1B2A4A]/20 font-display font-bold text-xs sm:text-sm text-[#1B2A4A] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali
          </button>
          <div>
            <div className="text-xs font-extrabold text-[#1B2A4A]/60 uppercase">
              {bidang.nama} • {spj.nomorSPPD}
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg text-[#1B2A4A] line-clamp-1">
              {spj.peruntukan}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(spj)}
            className="tactile-card px-4 py-2 rounded-2xl bg-[#FFD147] text-[#1B2A4A] font-display font-bold text-xs sm:text-sm border-b-4 border-[#D9A300] flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" /> Edit Data
          </button>
          <button
            type="button"
            onClick={() => handlePrint()}
            className="tactile-card px-4 py-2 rounded-2xl bg-[#1E5AA8] text-white font-display font-bold text-xs sm:text-sm border-b-4 border-[#123D78] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Cetak Dokumen Ini
          </button>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="tactile-card px-4 py-2 rounded-2xl bg-[#3AB879] text-white font-display font-bold text-xs sm:text-sm border-b-4 border-[#228B56] flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-4 h-4" /> Cetak Semua 7 Berkas (Bundel)
          </button>
        </div>
      </div>

      {/* Special SRIKANDI banner if Penandatangan is Bupati */}
      {spj.penandatanganId === 'bupati' && (
        <div className="no-print p-4 rounded-3xl bg-[#FFF1EE] border-2 border-[#F26444] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F26444] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-sm text-[#9E280E]">
                Surat Tugas TTD Bupati — Proses melalui Aplikasi SRIKANDI
              </div>
              <div className="text-xs text-[#7D2410] mt-0.5">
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
              className="px-3 py-2 rounded-xl bg-white border-2 border-[#F26444]/40 text-xs font-bold text-[#1B2A4A]"
            >
              <option value="menunggu_pengajuan">Menunggu Pengajuan Srikandi</option>
              <option value="diajukan">Sudah Diajukan di Srikandi</option>
              <option value="selesai_tte">Sudah TTE Srikandi (Selesai)</option>
            </select>
            <a
              href={instansi.srikandiUrl || 'https://srikandi.arsip.go.id'}
              target="_blank"
              rel="noreferrer"
              className="tactile-card px-3.5 py-2 rounded-xl bg-[#F26444] text-white font-display font-bold text-xs border-b-3 border-[#B83D20] flex items-center gap-1.5"
            >
              Buka SRIKANDI <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Sekretariat Verification Panel */}
      {isAdmin && (
        <div className="no-print p-4 rounded-3xl bg-[#EEF7FF] border-2 border-[#1E5AA8]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#1E5AA8] shrink-0" />
            <div>
              <div className="font-display font-bold text-sm text-[#1E5AA8]">
                Panel Verifikasi Transparansi Sekretariat
              </div>
              <div className="text-xs text-[#1B2A4A]/70">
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
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-white border border-[#1E5AA8]/30 text-xs font-semibold"
            />
            <button
              type="button"
              disabled={updatingMeta}
              onClick={() => handleVerifikasi('terverifikasi')}
              className="tactile-card px-3.5 py-1.5 rounded-xl bg-[#3AB879] text-white font-display font-bold text-xs border-b-3 border-[#228B56] cursor-pointer flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Setujui / Verifikasi
            </button>
            <button
              type="button"
              disabled={updatingMeta}
              onClick={() => handleVerifikasi('revisi')}
              className="tactile-card px-3.5 py-1.5 rounded-xl bg-[#F26444] text-white font-display font-bold text-xs border-b-3 border-[#B83D20] cursor-pointer"
            >
              Minta Revisi
            </button>
          </div>
        </div>
      )}

      {/* Main Split: Colorful 7-Card Tactile Selector (Inspired by uploaded image) + Live A4 Print Sheet */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation Stack (7 Colorful Tactile Document Cards) */}
        <div className="no-print lg:col-span-4 space-y-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#1B2A4A]/65 px-1">
            Kelengkapan 7 Berkas SPJ SPPD
          </div>
          {DOC_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = activeDoc === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveDoc(card.id)}
                className={`tactile-card w-full px-4 py-3.5 rounded-2xl border-b-4 ${card.bg} ${card.border} ${card.text} flex items-center justify-between gap-3 cursor-pointer text-left ${
                  isSelected
                    ? 'ring-4 ring-[#1B2A4A]/35 translate-x-1'
                    : 'opacity-90 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase opacity-80">
                      Berkas #{card.num}
                    </div>
                    <div className="font-display font-bold text-base leading-tight truncate">
                      {card.label}
                    </div>
                  </div>
                </div>
                {card.id === 'foto' && (
                  <span className="bg-white/25 text-xs font-extrabold px-2 py-0.5 rounded-lg shrink-0">
                    {spj.fotoKegiatan?.length || 0} foto
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveDoc('all')}
            className={`tactile-card w-full px-4 py-3 rounded-2xl border-2 border-b-4 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
              activeDoc === 'all'
                ? 'bg-[#1B2A4A] text-white border-black'
                : 'bg-white text-[#1B2A4A] border-[#1B2A4A]/20 hover:bg-[#FEF9EA]'
            }`}
          >
            <Layers className="w-4 h-4" /> Tampilkan Semua 7 Berkas Sekaligus
          </button>
        </div>

        {/* Right Official Print-Ready Document Preview */}
        <div className="lg:col-span-8 print-only-container space-y-6">
          {/* ============================================================== */}
          {/* 1. SURAT TUGAS (ST)                                            */}
          {/* ============================================================== */}
          {show('st') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} />

              <div className="text-center mb-5">
                <div className="text-[13.5pt] font-bold underline tracking-wider">SURAT TUGAS</div>
                <div className="text-[11pt] mt-0.5">Nomor : {nomorStTampil}</div>
              </div>

              {pejabat.useSrikandi && (
                <div className="mb-4 p-2.5 border border-dashed border-black bg-amber-50/70 text-[9.5pt] leading-snug">
                  <strong>Catatan Tata Naskah (Aplikasi SRIKANDI):</strong> Penandatangan Surat Tugas ini adalah{' '}
                  <strong>{pejabat.jabatanLabel}</strong>. Pengajuan nomor &amp; Tanda Tangan Elektronik (TTE)
                  diproses melalui <strong>Aplikasi SRIKANDI</strong> (Status:{' '}
                  {spj.srikandiStatus === 'selesai_tte'
                    ? 'Selesai TTE'
                    : spj.srikandiStatus === 'diajukan'
                      ? 'Sedang Diproses di Srikandi'
                      : 'Menunggu Pengajuan di Srikandi'}
                  ).
                </div>
              )}

              <table className="w-full mb-3">
                <tbody>
                  <tr>
                    <td className="align-top w-28 font-bold">Dasar</td>
                    <td className="align-top w-4">:</td>
                    <td className="align-top text-justify">{spj.dasarSurat}</td>
                  </tr>
                </tbody>
              </table>

              <div className="text-center font-bold tracking-widest my-3">MEMERINTAHKAN :</div>

              <table className="w-full mb-4">
                <tbody>
                  <tr>
                    <td className="align-top w-28 font-bold">Kepada</td>
                    <td className="align-top w-4">:</td>
                    <td className="align-top">
                      <div className="space-y-2.5">
                        {spj.pegawai.map((p, idx) => (
                          <table key={idx} className="w-full">
                            <tbody>
                              <tr>
                                <td className="w-6 align-top">{idx + 1}.</td>
                                <td className="w-32 align-top">Nama</td>
                                <td className="w-3 align-top">:</td>
                                <td className="font-bold align-top">{p.nama}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">NIP</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{p.nip}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">Pangkat / Gol.</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{p.pangkat}</td>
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
                    <td className="pt-3 align-top font-bold">Untuk</td>
                    <td className="pt-3 align-top">:</td>
                    <td className="pt-3 align-top text-justify">
                      <div>Melaksanakan perjalanan dinas dalam rangka {spj.peruntukan}, yang akan dilaksanakan pada:</div>
                      <table className="w-full mt-2">
                        <tbody>
                          <tr>
                            <td className="w-32">Hari</td>
                            <td className="w-3">:</td>
                            <td>{formatRentangHari(spj.tanggalBerangkat, spj.tanggalKembali)}</td>
                          </tr>
                          <tr>
                            <td>Tanggal</td>
                            <td>:</td>
                            <td>{formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}</td>
                          </tr>
                          <tr>
                            <td>Jam / Waktu</td>
                            <td>:</td>
                            <td>{spj.jamPelaksanaan}</td>
                          </tr>
                          <tr>
                            <td>Tempat / Tujuan</td>
                            <td>:</td>
                            <td>{spj.tempatTujuan}</td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-justify mb-6">
                Demikian Surat Tugas ini diberikan untuk dilaksanakan dengan penuh rasa tanggung jawab
                dan menyampaikan laporan hasil pelaksanaan tugas kepada pimpinan.
              </p>

              {/* Signature Block */}
              <div className="flex justify-end">
                <div className="w-80 text-left">
                  <div>
                    Ditetapkan di : {instansi.kotaKedudukan}
                  </div>
                  <div className="mb-3">
                    Pada Tanggal : {formatTanggalID(spj.tanggalSurat)}
                  </div>
                  {pejabat.atasNama && <div className="font-bold">{pejabat.atasNama}</div>}
                  <div className="font-bold uppercase">{pejabat.jabatanResmi},</div>

                  {pejabat.useSrikandi ? (
                    <div className="my-4 p-2.5 border border-black text-center text-[9.5pt] italic">
                      Ditandatangani secara elektronik melalui
                      <br />
                      <strong>APLIKASI SRIKANDI (BSrE)</strong>
                    </div>
                  ) : (
                    <div className="h-20" />
                  )}

                  <div className="font-bold underline">{pejabat.nama}</div>
                  {pejabat.pangkat && <div>{pejabat.pangkat}</div>}
                  {pejabat.nip && <div>NIP. {pejabat.nip}</div>}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. BLANGKO SPPD (LEMBAR I & LEMBAR II VISUM)                   */}
          {/* ============================================================== */}
          {show('sppd') && (
            <>
              {/* Lembar I */}
              <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
                <KopSurat instansi={instansi} jenis="dishub" />

                <div className="flex justify-end text-[10pt] mb-2">
                  <table>
                    <tbody>
                      <tr>
                        <td className="pr-2">Lembar ke</td>
                        <td>: 1 (Satu)</td>
                      </tr>
                      <tr>
                        <td className="pr-2">Kode No.</td>
                        <td>: {bidang.kode}</td>
                      </tr>
                      <tr>
                        <td className="pr-2">Nomor</td>
                        <td>: {spj.nomorSPPD}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-center font-bold text-[13pt] underline mb-3">
                  SURAT PERINTAH PERJALANAN DINAS (SPPD)
                </div>

                <table className="w-full border border-black text-[10.5pt]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-2 w-8 text-center">1.</td>
                      <td className="border border-black p-2 w-2/5">
                        Pejabat berwenang yang memberi perintah
                      </td>
                      <td className="border border-black p-2 font-bold">{pejabat.jabatanResmi}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center">2.</td>
                      <td className="border border-black p-2">
                        Nama / NIP Pegawai yang melaksanakan perjalanan dinas
                      </td>
                      <td className="border border-black p-2">
                        <div className="font-bold">{ketuaPelaksana.nama}</div>
                        <div>NIP. {ketuaPelaksana.nip}</div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">3.</td>
                      <td className="border border-black p-2 align-top">
                        a. Pangkat dan Golongan
                        <br />
                        b. Jabatan / Instansi
                        <br />
                        c. Tingkat Biaya Perjalanan Dinas
                      </td>
                      <td className="border border-black p-2 align-top">
                        a. {ketuaPelaksana.pangkat}
                        <br />
                        b. {ketuaPelaksana.jabatan} ({bidang.nama})
                        <br />
                        c. Sesuai Standar Biaya Daerah
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">4.</td>
                      <td className="border border-black p-2 align-top">Maksud Perjalanan Dinas</td>
                      <td className="border border-black p-2 align-top">{spj.peruntukan}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center">5.</td>
                      <td className="border border-black p-2">Alat angkutan yang dipergunakan</td>
                      <td className="border border-black p-2">{spj.alatAngkut}</td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">6.</td>
                      <td className="border border-black p-2 align-top">
                        a. Tempat berangkat
                        <br />
                        b. Tempat tujuan
                      </td>
                      <td className="border border-black p-2 align-top">
                        a. {spj.tempatBerangkat}
                        <br />
                        b. {spj.tempatTujuan}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">7.</td>
                      <td className="border border-black p-2 align-top">
                        a. Lamanya Perjalanan Dinas
                        <br />
                        b. Tanggal berangkat
                        <br />
                        c. Tanggal harus kembali
                      </td>
                      <td className="border border-black p-2 align-top">
                        a. {lamaHari} ({lamaHari === 1 ? 'Satu' : lamaHari}) Hari
                        <br />
                        b. {formatHariTanggalID(spj.tanggalBerangkat)} (Pukul {spj.jamPelaksanaan})
                        <br />
                        c. {formatHariTanggalID(spj.tanggalKembali)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">8.</td>
                      <td className="border border-black p-2 align-top">Pengikut : Nama / Jabatan</td>
                      <td className="border border-black p-2 align-top">
                        {pengikut.length === 0 ? (
                          <span>- (Tidak ada pengikut)</span>
                        ) : (
                          <ol className="list-decimal pl-4 space-y-0.5">
                            {pengikut.map((pg, idx) => (
                              <li key={idx}>
                                <strong>{pg.nama}</strong> ({pg.jabatan})
                              </li>
                            ))}
                          </ol>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center align-top">9.</td>
                      <td className="border border-black p-2 align-top">
                        Pembebanan Anggaran :
                        <br />
                        a. Instansi
                        <br />
                        b. Mata Anggaran / Kode Rekening
                      </td>
                      <td className="border border-black p-2 align-top">
                        <br />
                        a. {instansi.dinas} ({bidang.nama})
                        <br />
                        b. {spj.kodeRekening}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-2 text-center">10.</td>
                      <td className="border border-black p-2">Keterangan lain-lain</td>
                      <td className="border border-black p-2">
                        Dasar ST Nomor: {nomorStTampil}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-end mt-5">
                  <div className="w-80 text-[10.5pt]">
                    <div>Dikeluarkan di : {instansi.kotaKedudukan}</div>
                    <div className="mb-2">Pada Tanggal : {formatTanggalID(spj.tanggalSurat)}</div>
                    <div className="font-bold uppercase">{kadishub.jabatanResmi},</div>
                    <div className="h-16" />
                    <div className="font-bold underline">{kadishub.nama}</div>
                    {kadishub.pangkat && <div>{kadishub.pangkat}</div>}
                    {kadishub.nip && <div>NIP. {kadishub.nip}</div>}
                  </div>
                </div>
              </div>

              {/* Lembar II (Halaman Belakang / Visum) */}
              <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
                <div className="text-center font-bold text-[11.5pt] mb-3 uppercase">
                  LEMBAR II — VISUM PERJALANAN DINAS (HALAMAN BELAKANG SPPD)
                </div>
                <table className="w-full border border-black text-[9.5pt]">
                  <tbody>
                    <tr>
                      <td className="border border-black p-3 w-1/2 align-top" />
                      <td className="border border-black p-3 w-1/2 align-top">
                        <div>
                          <strong>I. Berangkat dari :</strong> {spj.tempatBerangkat}
                        </div>
                        <div>(Tempat Kedudukan)</div>
                        <div>
                          <strong>Ke :</strong> {spj.tempatTujuan}
                        </div>
                        <div>
                          <strong>Pada Tanggal :</strong> {formatTanggalID(spj.tanggalBerangkat)}
                        </div>
                        <div className="mt-2 font-bold">{pptk.jabatan},</div>
                        <div className="h-14" />
                        <div className="font-bold underline">{pptk.nama}</div>
                        <div>NIP. {pptk.nip}</div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>
                          <strong>II. Tiba di :</strong> {spj.tempatTujuan}
                        </div>
                        <div>
                          <strong>Pada Tanggal :</strong> {formatTanggalID(spj.tanggalBerangkat)}
                        </div>
                        <div className="mt-2 font-bold">Kepala / Pejabat Setempat,</div>
                        <div className="h-14" />
                        <div>(...................................................)</div>
                        <div>NIP. .............................................</div>
                      </td>
                      <td className="border border-black p-3 align-top">
                        <div>
                          <strong>Berangkat dari :</strong> {spj.tempatTujuan}
                        </div>
                        <div>
                          <strong>Ke :</strong> {spj.tempatBerangkat}
                        </div>
                        <div>
                          <strong>Pada Tanggal :</strong> {formatTanggalID(spj.tanggalKembali)}
                        </div>
                        <div className="mt-2 font-bold">Kepala / Pejabat Setempat,</div>
                        <div className="h-14" />
                        <div>(...................................................)</div>
                        <div>NIP. .............................................</div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>
                          <strong>III. Tiba di :</strong> ...................................
                        </div>
                        <div>
                          <strong>Pada Tanggal :</strong> ..............................
                        </div>
                        <div className="mt-2 font-bold">Kepala / Pejabat Setempat,</div>
                        <div className="h-12" />
                        <div>(...................................................)</div>
                      </td>
                      <td className="border border-black p-3 align-top">
                        <div>
                          <strong>Berangkat dari :</strong> ..............................
                        </div>
                        <div>
                          <strong>Ke :</strong> ..................................................
                        </div>
                        <div>
                          <strong>Pada Tanggal :</strong> ..............................
                        </div>
                        <div className="mt-2 font-bold">Kepala / Pejabat Setempat,</div>
                        <div className="h-12" />
                        <div>(...................................................)</div>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black p-3 align-top">
                        <div>
                          <strong>IV. Tiba kembali di :</strong> {spj.tempatBerangkat}
                        </div>
                        <div>(Tempat Kedudukan)</div>
                        <div>
                          <strong>Pada Tanggal :</strong> {formatTanggalID(spj.tanggalKembali)}
                        </div>
                        <div className="mt-2 font-bold">{pptk.jabatan},</div>
                        <div className="h-14" />
                        <div className="font-bold underline">{pptk.nama}</div>
                        <div>NIP. {pptk.nip}</div>
                      </td>
                      <td className="border border-black p-3 align-top">
                        <div className="text-justify">
                          Telah diperiksa dengan keterangan bahwa perjalanan tersebut atas perintahnya
                          dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.
                        </div>
                        <div className="mt-2 font-bold uppercase">{kadishub.jabatanResmi},</div>
                        <div className="h-14" />
                        <div className="font-bold underline">{kadishub.nama}</div>
                        <div>NIP. {kadishub.nip}</div>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2.5">
                        <strong>V. Catatan Lain-lain :</strong> -
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border border-black p-2.5 text-[9pt]">
                        <strong>VI. PERHATIAN :</strong> Pejabat yang berwenang menerbitkan SPPD, pegawai
                        yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba,
                        serta bendahara pengeluaran bertanggung jawab berdasarkan peraturan keuangan negara
                        apabila negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. TANDA TERIMA SPPD (KWITANSI PEMBAYARAN)                     */}
          {/* ============================================================== */}
          {show('tanda_terima') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="flex justify-end text-[10pt] mb-2">
                <table>
                  <tbody>
                    <tr>
                      <td className="pr-2">Tahun Anggaran</td>
                      <td>: {new Date(spj.tanggalSurat || Date.now()).getFullYear()}</td>
                    </tr>
                    <tr>
                      <td className="pr-2">Kode Rekening</td>
                      <td>: {spj.kodeRekening}</td>
                    </tr>
                    <tr>
                      <td className="pr-2">Nomor SPPD</td>
                      <td>: {spj.nomorSPPD}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="text-center font-bold text-[13.5pt] underline mb-4">
                TANDA TERIMA / KWITANSI SPPD
              </div>

              <table className="w-full mb-4 text-[11pt]">
                <tbody>
                  <tr>
                    <td className="w-44 py-1 align-top">Sudah terima dari</td>
                    <td className="w-4 py-1 align-top">:</td>
                    <td className="py-1 align-top font-bold">
                      Bendahara Pengeluaran {instansi.dinas} {instansi.kabupaten}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top">Uang sejumlah</td>
                    <td className="py-1 align-top">:</td>
                    <td className="py-1.5 align-top">
                      <div className="border-2 border-black bg-slate-100 px-3 py-1.5 font-bold italic">
                        # {terbilangRupiah(biaya.grandTotal)} #
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top">Untuk pembayaran</td>
                    <td className="py-1 align-top">:</td>
                    <td className="py-1 align-top text-justify">
                      Biaya Perjalanan Dinas ({bidang.nama}) dalam rangka{' '}
                      <strong>{spj.peruntukan}</strong> ke {spj.tempatTujuan} pada hari{' '}
                      {formatRentangHari(spj.tanggalBerangkat, spj.tanggalKembali)}, tanggal{' '}
                      {formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)} sesuai Surat Tugas
                      Nomor {nomorStTampil} dan SPPD Nomor {spj.nomorSPPD}.
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="mb-4 inline-block border-2 border-black px-5 py-2 font-bold text-[13pt]">
                Terbilang : {formatRupiah(biaya.grandTotal)}
              </div>

              {/* Daftar Penerima & Paraf */}
              <div className="mb-5">
                <div className="font-bold text-[10.5pt] mb-1.5">Daftar Penerima Biaya SPPD :</div>
                <table className="w-full border border-black text-[10pt]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black p-1.5 w-8">No</th>
                      <th className="border border-black p-1.5 text-left">Nama / NIP</th>
                      <th className="border border-black p-1.5 text-left">Jabatan</th>
                      <th className="border border-black p-1.5 text-right w-32">Jumlah Diterima</th>
                      <th className="border border-black p-1.5 w-32">Tanda Tangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spj.pegawai.map((p, idx) => {
                      const perOrang = Math.round(biaya.grandTotal / biaya.jumlahPegawai);
                      return (
                        <tr key={idx}>
                          <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                          <td className="border border-black p-1.5">
                            <div className="font-bold">{p.nama}</div>
                            <div className="text-[9pt]">NIP. {p.nip}</div>
                          </td>
                          <td className="border border-black p-1.5">{p.jabatan}</td>
                          <td className="border border-black p-1.5 text-right font-bold">
                            {formatRupiah(perOrang)}
                          </td>
                          <td className="border border-black p-2 align-bottom text-[9pt]">
                            {idx + 1}. ........................
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="font-bold bg-slate-50">
                      <td colSpan={3} className="border border-black p-1.5 text-right">
                        JUMLAH TOTAL
                      </td>
                      <td className="border border-black p-1.5 text-right">
                        {formatRupiah(biaya.grandTotal)}
                      </td>
                      <td className="border border-black p-1.5" />
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signature Row */}
              <div className="grid grid-cols-3 gap-4 text-center text-[10pt] mt-6">
                <div>
                  <div>Mengetahui / Menyetujui,</div>
                  <div className="font-bold uppercase">Pengguna Anggaran</div>
                  <div className="h-16" />
                  <div className="font-bold underline">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div>
                  <div>Lunas Dibayar,</div>
                  <div className="font-bold">Bendahara Pengeluaran</div>
                  <div className="h-16" />
                  <div className="font-bold underline">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
                <div>
                  <div>
                    {instansi.kotaKedudukan}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="font-bold">Yang Menerima,</div>
                  <div className="h-16" />
                  <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                  <div>NIP. {ketuaPelaksana.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. RINCIAN SPPD (+ PERHITUNGAN SPPD RAMPUNG)                   */}
          {/* ============================================================== */}
          {show('rincian') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="text-center font-bold text-[13pt] underline mb-3">
                RINCIAN BIAYA PERJALANAN DINAS (SPPD)
              </div>

              <table className="w-full text-[10.5pt] mb-3">
                <tbody>
                  <tr>
                    <td className="w-40">Lampiran SPPD Nomor</td>
                    <td className="w-3">:</td>
                    <td className="font-bold">{spj.nomorSPPD}</td>
                  </tr>
                  <tr>
                    <td>Tanggal</td>
                    <td>:</td>
                    <td>{formatTanggalID(spj.tanggalSurat)}</td>
                  </tr>
                  <tr>
                    <td>Bidang / Sub Kegiatan</td>
                    <td>:</td>
                    <td>
                      {bidang.nama} — {bidang.subKegiatan}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full border border-black text-[10.5pt] mb-4">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black p-2 w-10">No</th>
                    <th className="border border-black p-2 text-left">PERINCIAN BIAYA</th>
                    <th className="border border-black p-2 text-right w-36">JUMLAH (Rp)</th>
                    <th className="border border-black p-2 text-left w-44">KETERANGAN</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-2 text-center">1.</td>
                    <td className="border border-black p-2">
                      Uang Harian ({biaya.jumlahPegawai} orang × {biaya.jumlahHari} hari ×{' '}
                      {formatRupiah(spj.rincianBiaya.uangHarianPerOrang)})
                    </td>
                    <td className="border border-black p-2 text-right">
                      {formatAngka(biaya.totalUangHarian)}
                    </td>
                    <td className="border border-black p-2">Standar Biaya Daerah</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 text-center">2.</td>
                    <td className="border border-black p-2">
                      Biaya Transportasi / BBM ({spj.alatAngkut})
                    </td>
                    <td className="border border-black p-2 text-right">
                      {formatAngka(biaya.totalTransport)}
                    </td>
                    <td className="border border-black p-2">Sesuai Daftar Pengeluaran Riil</td>
                  </tr>
                  {biaya.totalPenginapan > 0 && (
                    <tr>
                      <td className="border border-black p-2 text-center">3.</td>
                      <td className="border border-black p-2">
                        Biaya Penginapan ({biaya.jumlahPegawai} orang × {spj.rincianBiaya.jumlahMalam}{' '}
                        malam × {formatRupiah(spj.rincianBiaya.penginapanPerMalam)})
                      </td>
                      <td className="border border-black p-2 text-right">
                        {formatAngka(biaya.totalPenginapan)}
                      </td>
                      <td className="border border-black p-2">Bill Hotel / 30% Riil</td>
                    </tr>
                  )}
                  {biaya.totalRepresentasi > 0 && (
                    <tr>
                      <td className="border border-black p-2 text-center">
                        {biaya.totalPenginapan > 0 ? '4.' : '3.'}
                      </td>
                      <td className="border border-black p-2">
                        Uang Representasi ({biaya.jumlahHari} hari ×{' '}
                        {formatRupiah(spj.rincianBiaya.representasi)})
                      </td>
                      <td className="border border-black p-2 text-right">
                        {formatAngka(biaya.totalRepresentasi)}
                      </td>
                      <td className="border border-black p-2">Sesuai ketentuan</td>
                    </tr>
                  )}
                  <tr className="font-bold bg-slate-50">
                    <td colSpan={2} className="border border-black p-2 text-center">
                      JUMLAH TOTAL
                    </td>
                    <td className="border border-black p-2 text-right">
                      Rp {formatAngka(biaya.grandTotal)}
                    </td>
                    <td className="border border-black p-2" />
                  </tr>
                  <tr>
                    <td colSpan={4} className="border border-black p-2 italic">
                      <strong>Terbilang :</strong> {terbilangRupiah(biaya.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-8 text-[10pt] mb-6">
                <div>
                  <div>Telah dibayar sejumlah</div>
                  <div className="font-bold mb-1">{formatRupiah(biaya.grandTotal)}</div>
                  <div>Bendahara Pengeluaran,</div>
                  <div className="h-14" />
                  <div className="font-bold underline">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
                <div>
                  <div>
                    {instansi.kotaKedudukan}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div>Telah menerima jumlah uang sebesar</div>
                  <div className="font-bold mb-1">{formatRupiah(biaya.grandTotal)}</div>
                  <div>Yang Menerima,</div>
                  <div className="h-14" />
                  <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                  <div>NIP. {ketuaPelaksana.nip}</div>
                </div>
              </div>

              {/* Perhitungan SPPD Rampung */}
              <div className="border-t-2 border-black pt-4">
                <div className="text-center font-bold underline mb-3">PERHITUNGAN SPPD RAMPUNG</div>
                <table className="w-full max-w-md text-[10.5pt] mb-4">
                  <tbody>
                    <tr>
                      <td className="py-0.5">Ditetapkan sejumlah</td>
                      <td className="w-4">:</td>
                      <td className="text-right font-bold">{formatRupiah(biaya.grandTotal)}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">Yang telah dibayar semula</td>
                      <td>:</td>
                      <td className="text-right">{formatRupiah(biaya.grandTotal)}</td>
                    </tr>
                    <tr className="border-t border-black font-bold">
                      <td className="py-0.5">Sisa kurang / lebih</td>
                      <td>:</td>
                      <td className="text-right">Rp 0</td>
                    </tr>
                  </tbody>
                </table>
                <div className="flex justify-end text-[10pt]">
                  <div className="w-72">
                    <div className="font-bold uppercase">Pejabat Pembuat Komitmen / PA,</div>
                    <div className="h-14" />
                    <div className="font-bold underline">{kadishub.nama}</div>
                    <div>NIP. {kadishub.nip}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. LAMPIRAN SPPD (DAFTAR PENGELUARAN RIIL & DAFTAR PELAKSANA)  */}
          {/* ============================================================== */}
          {show('lampiran') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="text-center font-bold text-[13pt] underline mb-1">
                LAMPIRAN SPPD — DAFTAR PENGELUARAN RIIL
              </div>
              <div className="text-center text-[10pt] mb-4">
                Lampiran Surat Perintah Perjalanan Dinas Nomor : {spj.nomorSPPD}
              </div>

              <div className="text-[10.5pt] mb-3">Yang bertanda tangan di bawah ini :</div>
              <table className="w-full text-[10.5pt] mb-3 ml-4">
                <tbody>
                  <tr>
                    <td className="w-36">Nama</td>
                    <td className="w-4">:</td>
                    <td className="font-bold">{ketuaPelaksana.nama}</td>
                  </tr>
                  <tr>
                    <td>NIP</td>
                    <td>:</td>
                    <td>{ketuaPelaksana.nip}</td>
                  </tr>
                  <tr>
                    <td>Jabatan</td>
                    <td>:</td>
                    <td>
                      {ketuaPelaksana.jabatan} ({bidang.nama})
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-justify text-[10.5pt] mb-3">
                Berdasarkan Surat Perintah Perjalanan Dinas (SPPD) Nomor <strong>{spj.nomorSPPD}</strong>{' '}
                tanggal <strong>{formatTanggalID(spj.tanggalSurat)}</strong>, dengan ini kami menyatakan
                dengan sesungguhnya bahwa biaya transport pegawai dan/atau pengeluaran riil di bawah ini yang
                tidak dapat diperoleh bukti-bukti pengeluarannya meliputi :
              </p>

              <table className="w-full border border-black text-[10.5pt] mb-4">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black p-2 w-10">No</th>
                    <th className="border border-black p-2 text-left">Uraian Pengeluaran Riil</th>
                    <th className="border border-black p-2 text-right w-40">Jumlah (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {(spj.rincianBiaya.pengeluaranRiil || []).length > 0 ? (
                    spj.rincianBiaya.pengeluaranRiil.map((item, idx) => (
                      <tr key={idx}>
                        <td className="border border-black p-2 text-center">{idx + 1}.</td>
                        <td className="border border-black p-2">{item.uraian}</td>
                        <td className="border border-black p-2 text-right">
                          {formatRupiah(item.jumlah)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="border border-black p-2 text-center">1.</td>
                      <td className="border border-black p-2">Biaya Transportasi / BBM PP</td>
                      <td className="border border-black p-2 text-right">
                        {formatRupiah(biaya.totalTransport)}
                      </td>
                    </tr>
                  )}
                  <tr className="font-bold bg-slate-50">
                    <td colSpan={2} className="border border-black p-2 text-right">
                      JUMLAH
                    </td>
                    <td className="border border-black p-2 text-right">
                      {formatRupiah(
                        biaya.totalPengeluaranRiil > 0
                          ? biaya.totalPengeluaranRiil
                          : biaya.totalTransport
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="border border-black p-2 italic">
                      <strong>Terbilang :</strong>{' '}
                      {terbilangRupiah(
                        biaya.totalPengeluaranRiil > 0
                          ? biaya.totalPengeluaranRiil
                          : biaya.totalTransport
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-justify text-[10.5pt] mb-4">
                Jumlah uang tersebut pada angka di atas benar-benar dikeluarkan untuk pelaksanaan perjalanan
                dinas dimaksud dan apabila di kemudian hari terdapat kelebihan atas pembayaran, kami bersedia
                untuk menyetorkan kelebihan tersebut ke Kas Daerah.
              </p>

              {/* Lampiran Daftar Lengkap Pegawai Pelaksana */}
              <div className="mb-5">
                <div className="font-bold text-[10.5pt] mb-1.5">
                  Lampiran Daftar Pelaksana Tugas ({spj.pegawai.length} Orang) :
                </div>
                <table className="w-full border border-black text-[9.5pt]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black p-1.5 w-8">No</th>
                      <th className="border border-black p-1.5 text-left">Nama</th>
                      <th className="border border-black p-1.5 text-left">NIP</th>
                      <th className="border border-black p-1.5 text-left">Pangkat/Gol</th>
                      <th className="border border-black p-1.5 text-left">Jabatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spj.pegawai.map((p, idx) => (
                      <tr key={idx}>
                        <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                        <td className="border border-black p-1.5 font-bold">{p.nama}</td>
                        <td className="border border-black p-1.5">{p.nip}</td>
                        <td className="border border-black p-1.5">{p.pangkat}</td>
                        <td className="border border-black p-1.5">{p.jabatan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-8 text-[10pt] mt-6">
                <div>
                  <div>Mengetahui / Menyetujui,</div>
                  <div className="font-bold">{pptk.jabatan}</div>
                  <div className="h-16" />
                  <div className="font-bold underline">{pptk.nama}</div>
                  <div>NIP. {pptk.nip}</div>
                </div>
                <div>
                  <div>
                    {instansi.kotaKedudukan}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="font-bold">Pelaksana SPD,</div>
                  <div className="h-16" />
                  <div className="font-bold underline">{ketuaPelaksana.nama}</div>
                  <div>NIP. {ketuaPelaksana.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. LAPORAN HASIL PERJALANAN DINAS                              */}
          {/* ============================================================== */}
          {show('laporan') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="text-center font-bold text-[13pt] underline mb-4">
                LAPORAN HASIL PERJALANAN DINAS
              </div>

              <table className="w-full text-[10.5pt] mb-4">
                <tbody>
                  <tr>
                    <td className="w-36 align-top">Kepada Yth.</td>
                    <td className="w-4 align-top">:</td>
                    <td className="font-bold align-top">{kadishub.jabatanResmi} {instansi.kabupaten}</td>
                  </tr>
                  <tr>
                    <td className="align-top">Dari</td>
                    <td className="align-top">:</td>
                    <td className="align-top">
                      {spj.pegawai.map((p) => p.nama).join(', ')} ({bidang.nama})
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top">Tanggal</td>
                    <td className="align-top">:</td>
                    <td className="align-top">{formatTanggalID(spj.tanggalKembali)}</td>
                  </tr>
                  <tr>
                    <td className="align-top">Perihal</td>
                    <td className="align-top">:</td>
                    <td className="font-bold align-top">
                      Laporan Hasil Perjalanan Dinas {spj.peruntukan}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="border-t border-black my-3" />

              <div className="space-y-3 text-[11pt]">
                <div>
                  <div className="font-bold">I. PENDAHULUAN</div>
                  <p className="text-justify pl-5 mt-1">{spj.laporanHasil.pendahuluan}</p>
                </div>

                <div>
                  <div className="font-bold">II. DASAR PELAKSANAAN</div>
                  <ol className="list-decimal pl-10 mt-1 space-y-0.5">
                    <li>
                      Surat Tugas {pejabat.jabatanLabel} Nomor: <strong>{nomorStTampil}</strong> tanggal{' '}
                      {formatTanggalID(spj.tanggalSurat)}.
                    </li>
                    <li>
                      Surat Perintah Perjalanan Dinas (SPPD) Nomor: <strong>{spj.nomorSPPD}</strong>.
                    </li>
                  </ol>
                </div>

                <div>
                  <div className="font-bold">III. WAKTU, TEMPAT &amp; PERUNTUKAN</div>
                  <table className="w-full pl-5 mt-1">
                    <tbody>
                      <tr>
                        <td className="pl-5 w-40">Hari / Tanggal</td>
                        <td className="w-3">:</td>
                        <td>
                          {formatRentangHari(spj.tanggalBerangkat, spj.tanggalKembali)},{' '}
                          {formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)}
                        </td>
                      </tr>
                      <tr>
                        <td className="pl-5">Jam Pelaksanaan</td>
                        <td>:</td>
                        <td>{spj.jamPelaksanaan}</td>
                      </tr>
                      <tr>
                        <td className="pl-5">Tempat / Tujuan</td>
                        <td>:</td>
                        <td>{spj.tempatTujuan}</td>
                      </tr>
                      <tr>
                        <td className="pl-5 align-top">Peruntukan</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{spj.peruntukan}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="font-bold">IV. HASIL PELAKSANAAN KEGIATAN</div>
                  <ol className="list-decimal pl-10 mt-1 space-y-1 text-justify">
                    {(spj.laporanHasil.hasilKegiatan || []).map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ol>
                </div>

                <div>
                  <div className="font-bold">V. KESIMPULAN DAN SARAN</div>
                  <div className="pl-5 mt-1 space-y-1 text-justify">
                    <p>
                      <strong>Kesimpulan:</strong> {spj.laporanHasil.kesimpulan}
                    </p>
                    <p>
                      <strong>Saran / Tindak Lanjut:</strong> {spj.laporanHasil.saran}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="font-bold">VI. PENUTUP</div>
                  <p className="text-justify pl-5 mt-1">
                    Demikian laporan hasil perjalanan dinas ini kami sampaikan sebagai bahan pertanggungjawaban
                    pelaksanaan tugas dan bahan pertimbangan pimpinan lebih lanjut. Atas perhatian Bapak/Ibu
                    diucapkan terima kasih.
                  </p>
                </div>
              </div>

              <div className="mt-7 flex justify-end">
                <div className="w-80 text-[10.5pt]">
                  <div>
                    {instansi.kotaKedudukan}, {formatTanggalID(spj.tanggalKembali)}
                  </div>
                  <div className="font-bold mb-2">Yang Melaporkan,</div>
                  <div className="space-y-4">
                    {spj.pegawai.map((p, idx) => (
                      <div key={idx}>
                        <div className="h-12" />
                        <div className="font-bold underline">
                          {spj.pegawai.length > 1 ? `${idx + 1}. ` : ''}
                          {p.nama}
                        </div>
                        <div>NIP. {p.nip}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 7. FOTO KEGIATAN SPPD (DOKUMENTASI)                            */}
          {/* ============================================================== */}
          {show('foto') && (
            <div className="print-page paper-sheet rounded-2xl border-2 border-[#1B2A4A]/15 shadow-lg p-7 sm:p-10">
              <KopSurat instansi={instansi} jenis="dishub" />

              <div className="text-center font-bold text-[13pt] underline mb-1">
                DOKUMENTASI FOTO KEGIATAN SPPD
              </div>
              <div className="text-center text-[10pt] mb-4">
                Lampiran SPPD Nomor : {spj.nomorSPPD} • {bidang.nama}
              </div>

              <table className="w-full border border-black text-[10pt] mb-4">
                <tbody>
                  <tr>
                    <td className="border border-black p-1.5 font-bold w-36 bg-slate-50">Kegiatan</td>
                    <td className="border border-black p-1.5">{spj.peruntukan}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">Hari / Tanggal / Jam</td>
                    <td className="border border-black p-1.5">
                      {formatRentangHari(spj.tanggalBerangkat, spj.tanggalKembali)},{' '}
                      {formatRentangTanggal(spj.tanggalBerangkat, spj.tanggalKembali)} ({spj.jamPelaksanaan})
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">Lokasi</td>
                    <td className="border border-black p-1.5">{spj.tempatTujuan}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">Pelaksana</td>
                    <td className="border border-black p-1.5">
                      {spj.pegawai.map((p) => p.nama).join(', ')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Quick upload bar inside document view (hidden when printing) */}
              <div className="no-print mb-4 p-3 rounded-2xl bg-[#F3EEFF] border-2 border-dashed border-[#8E5CD6] flex flex-wrap items-center justify-between gap-2 font-sans">
                <div className="text-xs font-bold text-[#4B2680]">
                  Tambah foto dokumentasi kegiatan langsung ke berkas SPJ ini:
                </div>
                <label className="tactile-card px-3.5 py-1.5 rounded-xl bg-[#8E5CD6] text-white font-display font-bold text-xs border-b-3 border-[#653AA5] cursor-pointer flex items-center gap-1.5">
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

              {(spj.fotoKegiatan || []).length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  {spj.fotoKegiatan.map((foto, idx) => (
                    <div key={foto.id || idx} className="border border-black p-2 flex flex-col">
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border border-black/30">
                        <img
                          src={foto.url}
                          alt={foto.caption}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="mt-2 text-[9.5pt] leading-snug">
                        <div className="font-bold">
                          Foto {idx + 1}: {foto.caption || 'Dokumentasi Kegiatan'}
                        </div>
                        {foto.lokasi && <div className="text-[8.5pt]">Lokasi: {foto.lokasi}</div>}
                        {foto.waktu && <div className="text-[8.5pt]">Waktu: {foto.waktu}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="border border-dashed border-black p-3 h-52 flex flex-col items-center justify-center text-center text-[9.5pt] text-slate-600"
                    >
                      <div className="font-bold">Tempel / Upload Foto Kegiatan #{n}</div>
                      <div className="text-[8.5pt] mt-1">
                        ({spj.tempatTujuan} — {formatTanggalID(spj.tanggalBerangkat)})
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-7 flex justify-end text-[10pt]">
                <div className="w-72">
                  <div>Mengetahui,</div>
                  <div className="font-bold">{pptk.jabatan}</div>
                  <div className="h-14" />
                  <div className="font-bold underline">{pptk.nama}</div>
                  <div>NIP. {pptk.nip}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
