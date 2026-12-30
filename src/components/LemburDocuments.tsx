import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ClipboardCheck,
  Edit3,
  FileDown,
  FileText,
  Layers,
  Printer,
  Receipt,
  Upload,
} from 'lucide-react';
import { printDocumentDirect, saveContainerAsPdf } from '../utils/pdfExport';
import type {
  FotoKegiatan,
  LemburDocType,
  LemburRecord,
  MasterData,
} from '../types';
import {
  extractShortGolongan,
  formatAngka,
  formatHariTanggalID,
  formatRentangTanggal,
  formatTanggalID,
  getNamaHari,
  hitungBiayaLembur,
} from '../utils/format';
import { api } from '../utils/api';
import { KopSurat } from './SpjDocuments';

interface LemburDocumentsProps {
  lembur: LemburRecord;
  master: MasterData;
  onBack: () => void;
  onEdit: (l: LemburRecord) => void;
  onUpdated: (l: LemburRecord) => void;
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

const LEMBUR_TABS: {
  id: LemburDocType;
  num: string;
  label: string;
  orient: string;
  color: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'spt', num: '1', label: 'Surat Tugas (ST)', orient: 'A4 Portrait', color: '#4FB6F8', icon: FileText },
  { id: 'absen', num: '2', label: 'Daftar Hadir (per Hari)', orient: 'A4 Portrait', color: '#7482D6', icon: ClipboardCheck },
  { id: 'tanda_terima', num: '3', label: 'Tanda Terima Lembur', orient: 'A4 Landscape', color: '#53D3D1', icon: Receipt },
  { id: 'foto', num: '4', label: 'Foto Lembur', orient: 'A4 Portrait', color: '#F6B744', icon: Camera },
];

function formatTanggalPadded(dateISO: string): string {
  const parts = String(dateISO || '').split('-').map(Number);
  if (parts.length !== 3) return '-';
  const dd = String(parts[2]).padStart(2, '0');
  return `${dd} ${BULAN_NAMA[parts[1] - 1] || ''} ${parts[0]}`;
}

export const LemburDocuments: React.FC<LemburDocumentsProps> = ({
  lembur,
  master,
  onBack,
  onEdit,
  onUpdated,
}) => {
  const [activeDoc, setActiveDoc] = useState<LemburDocType>('spt');
  const [sptFont, setSptFont] = useState<'tnr' | 'bookman'>('tnr');
  const [uploadingFoto, setUploadingFoto] = useState(false);

  const instansi = master.instansi;
  const pejabat =
    master.pejabatPenandatangan.find((p) => p.id === lembur.penandatanganId) ||
    master.pejabatPenandatangan.find((p) => p.id === 'kadishub') ||
    master.pejabatPenandatangan[0];
  const kadishub =
    master.pejabatPenandatangan.find((p) => p.id === 'kadishub') || master.pejabatPenandatangan[0];
  const bendahara = instansi.bendahara;
  const pptk = instansi.pptk?.[lembur.bidangId];
  const bidangObj = master.bidangList.find((b) => b.id === lembur.bidangId);
  const kotaUpper = (instansi.kotaKedudukan || 'KALIANDA').toUpperCase();
  const kotaTitle = instansi.kotaKedudukan || 'Kalianda';

  const calc = hitungBiayaLembur(lembur);
  const jadwalHarian = calc.jadwalHarian;
  const showUangMakanCol = Boolean(lembur.pakaiUangMakan) || calc.totalUangMakan > 0;
  const show = (id: LemburDocType) => activeDoc === 'all' || activeDoc === id;
  const nomorTampil = String(lembur.nomorSPT || '00.1.2.3/          /IV.14/2026').replace(
    /\/\s+\//g,
    '/          /'
  );

  const firstTanggal = jadwalHarian[0]?.tanggal || lembur.tanggalMulai;
  const refParts = String(firstTanggal || '').split('-').map(Number);
  const bulanNama = BULAN_NAMA[(refParts[1] || 1) - 1] || 'Mei';
  const tahunNum = refParts[0] || new Date().getFullYear();

  const stDense = lembur.pegawai.length >= 5;
  const stMed = lembur.pegawai.length >= 3;

  // Format daftar hari/tanggal untuk ST Lembur
  const hariTanggalST =
    jadwalHarian.length <= 1
      ? formatHariTanggalID(firstTanggal)
      : `${jadwalHarian.map((h) => Number(h.tanggal.slice(8, 10))).join(', ')} ${bulanNama} ${tahunNum}`;

  const pjJabatan =
    lembur.penanggungJawabJabatan || pptk?.jabatan || `Kepala ${bidangObj?.nama || 'Bidang'}`;
  const pjNama = lembur.penanggungJawabNama || pptk?.nama || '-';
  const pjNip = lembur.penanggungJawabNip || pptk?.nip || '-';

  const printAreaRef = useRef<HTMLDivElement>(null);
  const [savingPdf, setSavingPdf] = useState(false);

  const lemburFileBase = `Laporan_Lembur_${bidangObj?.singkatan || lembur.bidangId}_${bulanNama}_${tahunNum}`;

  const handlePrint = (mode?: LemburDocType) => {
    const target = mode || activeDoc;
    const isLandscape = target === 'tanda_terima';
    const title = target === 'all' ? `${lemburFileBase}_4_Berkas` : `${lemburFileBase}_${target}`;

    if (mode && mode !== activeDoc) {
      setActiveDoc(mode);
      setTimeout(
        () =>
          printDocumentDirect({
            title,
            orientation: isLandscape ? 'landscape' : 'portrait',
            containerEl: printAreaRef.current,
          }),
        220
      );
    } else {
      printDocumentDirect({
        title,
        orientation: isLandscape ? 'landscape' : 'portrait',
        containerEl: printAreaRef.current,
      });
    }
  };

  const handleSavePdf = async (mode?: LemburDocType) => {
    const target = mode || activeDoc;
    const title = target === 'all' ? `${lemburFileBase}_4_Berkas` : `${lemburFileBase}_${target}`;
    setSavingPdf(true);
    try {
      if (mode && mode !== activeDoc) {
        setActiveDoc(mode);
        await new Promise((r) => setTimeout(r, 240));
      }
      await saveContainerAsPdf(printAreaRef.current, title);
    } finally {
      setSavingPdf(false);
    }
  };

  const handleQuickAddFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadingFoto(true);
    try {
      const added: FotoKegiatan[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        const res = await api.uploadPhoto(dataUrl);
        added.push({
          id: `fl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.url,
          caption: `Dokumentasi Lembur: ${lembur.peruntukan.slice(0, 75)}`,
          lokasi: lembur.lokasi,
          waktu: `${formatHariTanggalID(firstTanggal)}`,
        });
      }
      const res = await api.updateLembur(lembur.id, {
        fotoLembur: [...(lembur.fotoLembur || []), ...added],
      });
      onUpdated(res.lembur);
    } finally {
      setUploadingFoto(false);
      e.target.value = '';
    }
  };

  const fotoChunks: FotoKegiatan[][] = [];
  for (let i = 0; i < (lembur.fotoLembur || []).length; i += 2) {
    fotoChunks.push(lembur.fotoLembur.slice(i, i + 2));
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="no-print soft-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#F4F8FD] border border-[#D2E2F3] hover:bg-[#EAF6FF] text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#7482D6]">
              Laporan Lembur • {bidangObj?.nama} • {jadwalHarian.length} Hari ({bulanNama} {tahunNum})
            </div>
            <h2 className="font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
              {lembur.peruntukan}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(lembur)}
            className="soft-pill px-4 py-2 rounded-full bg-[#F4F8FD] border border-[#D2E2F3] hover:bg-[#EAF6FF] text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit Lembur
          </button>
          <button
            type="button"
            disabled={savingPdf}
            onClick={() => handleSavePdf()}
            className="soft-pill px-4 py-2 rounded-full bg-[#0B2A4A] hover:bg-[#143E6B] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            {savingPdf ? 'Menyiapkan PDF...' : 'Simpan PDF'}
          </button>
          <button
            type="button"
            onClick={() => handlePrint()}
            className="soft-pill px-5 py-2 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {activeDoc === 'all' ? 'Cetak Semua (Printer)' : 'Cetak (Printer)'}
          </button>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="soft-pill px-4 py-2 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" /> Cetak 4 Berkas
          </button>
        </div>
      </div>

      {/* Doc Switcher Pills */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {LEMBUR_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeDoc === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveDoc(t.id)}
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
                <span>
                  {t.num}. {t.label}
                  {t.id === 'absen' ? ` (${jadwalHarian.length} Hal)` : ''}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveDoc('all')}
            className={`soft-pill px-4 py-2 rounded-full text-xs font-bold cursor-pointer border ${
              activeDoc === 'all'
                ? 'bg-[#0B2A4A] text-white border-[#0B2A4A]'
                : 'bg-white text-slate-600 border-[#C8DCF2]'
            }`}
          >
            Semua (4 Berkas)
          </button>
        </div>

        {show('spt') && (
          <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#C8DCF2] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSptFont('tnr')}
              className={`px-3 py-1 rounded-full cursor-pointer ${
                sptFont === 'tnr' ? 'bg-[#4FB6F8] text-white' : 'text-slate-500'
              }`}
            >
              Times New Roman
            </button>
            <button
              type="button"
              onClick={() => setSptFont('bookman')}
              className={`px-3 py-1 rounded-full cursor-pointer ${
                sptFont === 'bookman' ? 'bg-[#4FB6F8] text-white' : 'text-slate-500'
              }`}
            >
              Bookman Old Style
            </button>
          </div>
        )}
      </div>

      {/* ==================== PRINTABLE A4 SHEETS ==================== */}
      <div className="a4-viewport print-reset-layout">
        <div ref={printAreaRef} className="print-container">
          {/* ============================================================== */}
          {/* 1. SURAT TUGAS (ST) — IDENTIK DENGAN FORMAT ST SPPD            */}
          {/* ============================================================== */}
          {show('spt') && (
            <div
              className={`a4-page ${sptFont === 'bookman' ? 'paper-st' : 'paper-st-tnr'}`}
              style={{
                padding: stDense ? '6mm 16mm 10mm 16mm' : '7mm 18mm 12mm 18mm',
                fontSize: stDense ? '9.5pt' : stMed ? '10pt' : '10.5pt',
                lineHeight: stDense ? 1.28 : 1.42,
              }}
            >
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} compact={stDense} />

              <div className="text-center" style={{ marginTop: stDense ? '4px' : '10px', marginBottom: stDense ? '10px' : '16px' }}>
                <div className="font-bold text-[12pt] tracking-wide">SURAT TUGAS</div>
                <div className="whitespace-pre text-[10.5pt]">Nomor : {nomorTampil}</div>
              </div>

              <table className="w-full" style={{ marginBottom: stDense ? '8px' : '12px' }}>
                <tbody>
                  <tr>
                    <td className="w-[100px] align-top">Dasar</td>
                    <td className="w-4 align-top">:</td>
                    <td className="align-top">
                      <table className="w-full">
                        <tbody>
                          {(lembur.dasarSuratList || []).map((d, i) => (
                            <tr key={i}>
                              <td className="w-5 align-top">{i + 1}.</td>
                              <td className="align-top text-justify pb-1">{d}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div
                className="text-center font-bold tracking-[0.06em]"
                style={{ margin: stDense ? '6px 0' : '12px 0' }}
              >
                MEMERINTAHKAN :
              </div>

              <table className="w-full" style={{ marginBottom: stDense ? '8px' : '14px' }}>
                <tbody>
                  <tr>
                    <td className="w-[100px] align-top">Kepada</td>
                    <td className="w-4 align-top">:</td>
                    <td className="align-top">
                      {lembur.pegawai.map((p, idx) => (
                        <table key={idx} className="w-full" style={{ marginBottom: stDense ? '5px' : '9px' }}>
                          <tbody>
                            <tr>
                              <td className="w-5 align-top">{idx + 1}.</td>
                              <td className="w-[138px] align-top">N a m a</td>
                              <td className="w-3 align-top">:</td>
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
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top pt-1.5 pb-0.5">Untuk</td>
                    <td className="align-top pt-1.5 pb-0.5">:</td>
                    <td className="align-top pt-1.5 pb-0.5 text-justify">{lembur.peruntukan}</td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Hari/Tanggal</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">{hariTanggalST}</td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Waktu/Lokasi</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      {lembur.jamMulai} WIB s/d {lembur.jamSelesai} WIB, {lembur.lokasi}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top pt-0.5">Keterangan</td>
                    <td className="align-top pt-0.5">:</td>
                    <td className="align-top pt-0.5">
                      <table className="w-full">
                        <tbody>
                          {(
                            lembur.keteranganSPT?.length
                              ? lembur.keteranganSPT
                              : [
                                  'Berpakaian Dinas Lengkap;',
                                  'Berkoordinasi dengan instansi terkait;',
                                  'Melaksanakan tugas dengan penuh rasa tanggung jawab;',
                                  'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
                                ]
                          ).map((ket, idx) => (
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

              <div
                className="flex justify-end"
                style={{ marginTop: stDense ? '16px' : stMed ? '22px' : '30px' }}
              >
                <div className="w-[74mm] text-left">
                  <div className="mb-2">
                    {kotaUpper}, {formatTanggalID(lembur.tanggalSurat)}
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
          {/* 2. DAFTAR HADIR JAM KERJA LEMBUR — GENERATE 1 LEMBAR PER HARI  */}
          {/* ============================================================== */}
          {show('absen') &&
            jadwalHarian.map((hari, dayIdx) => (
              <div
                key={hari.tanggal || dayIdx}
                className="a4-page paper-excel"
                style={{ padding: '16mm 14mm 14mm 14mm', fontSize: '10pt', lineHeight: 1.4 }}
              >
                <div className="text-center font-bold text-[13pt] uppercase tracking-wide mb-2">
                  DAFTAR HADIR JAM KERJA LEMBUR
                </div>

                {/* Centered Hari / Tanggal metadata matching official Excel screenshot */}
                <div className="flex justify-center mb-5">
                  <table className="text-[10.5pt]">
                    <tbody>
                      <tr>
                        <td className="w-20 py-0.5">Hari</td>
                        <td className="w-4 py-0.5">:</td>
                        <td className="py-0.5">{getNamaHari(hari.tanggal)}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5">Tanggal</td>
                        <td className="py-0.5">:</td>
                        <td className="py-0.5">{formatTanggalPadded(hari.tanggal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <table className="w-full border-collapse border border-black text-[9.8pt]">
                  <thead>
                    <tr>
                      <th
                        rowSpan={2}
                        className="border border-black px-1.5 py-2 w-9 text-center font-bold align-middle"
                      >
                        No
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-black px-2 py-2 text-center font-bold align-middle"
                      >
                        Nama
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-black px-2 py-2 w-14 text-center font-bold align-middle"
                      >
                        Gol
                      </th>
                      <th
                        colSpan={4}
                        className="border border-black px-2 py-1.5 text-center font-bold uppercase"
                      >
                        LEMBUR SAMPAI DENGAN JAM
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-black px-2 py-2 w-16 text-center font-bold align-middle"
                      >
                        Ket
                      </th>
                    </tr>
                    <tr>
                      <th className="border border-black px-1.5 py-1.5 w-16 text-center font-bold leading-tight">
                        Jam
                        <br />
                        Mulai
                      </th>
                      <th className="border border-black px-2 py-1.5 w-32 text-center font-bold">
                        Paraf
                      </th>
                      <th className="border border-black px-1.5 py-1.5 w-16 text-center font-bold leading-tight">
                        Jam
                        <br />
                        Selesai
                      </th>
                      <th className="border border-black px-2 py-1.5 w-32 text-center font-bold">
                        Paraf
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lembur.pegawai.map((p, idx) => {
                      const jamHariIni =
                        p.jamPerTanggal && p.jamPerTanggal[hari.tanggal] !== undefined
                          ? p.jamPerTanggal[hari.tanggal]
                          : hari.jumlahJam;
                      return (
                        <tr key={p.id || idx}>
                          <td className="border border-black px-1.5 py-3 text-center align-middle">
                            {idx + 1}
                          </td>
                          <td className="border border-black px-2.5 py-3 align-middle uppercase">
                            {p.nama}
                          </td>
                          <td className="border border-black px-2 py-3 text-center align-middle">
                            {extractShortGolongan(p.pangkat)}
                          </td>
                          <td className="border border-black px-1.5 py-3 text-center align-middle">
                            {hari.jamMulai}
                          </td>
                          <td className="border border-black px-2.5 py-3 align-middle whitespace-nowrap">
                            {idx + 1} &nbsp;.........................
                          </td>
                          <td className="border border-black px-1.5 py-3 text-center align-middle">
                            {hari.jamSelesai}
                          </td>
                          <td className="border border-black px-2.5 py-3 align-middle whitespace-nowrap">
                            {idx + 1} &nbsp;.........................
                          </td>
                          <td className="border border-black px-1.5 py-3 text-center align-middle">
                            {jamHariIni} jam
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Penanggung Jawab Lembur Signature Block matching official Excel screenshot */}
                <div className="flex justify-end mt-10 pr-4">
                  <div className="w-[82mm] text-left text-[10pt] leading-snug">
                    <div>Penanggung Jawab Lembur</div>
                    <div>{pjJabatan}</div>
                    <div className="h-[58px]" />
                    <div className="font-bold underline uppercase">{pjNama}</div>
                    {pjNip && pjNip !== '-' && <div className="font-bold">NIP. {pjNip}</div>}
                  </div>
                </div>
              </div>
            ))}

          {/* ============================================================== */}
          {/* 3. FORMAT TANDA TERIMA LEMBUR — EXACT A4 LANDSCAPE TEMPLATE    */}
          {/* ============================================================== */}
          {show('tanda_terima') && (
            <div
              className="a4-page-landscape paper-excel"
              style={{ padding: '12mm 10mm 12mm 10mm', fontSize: '8.5pt', lineHeight: 1.32 }}
            >
              {/* 3-line bold centered official title */}
              <div className="text-center font-bold text-[10.5pt] leading-snug mb-3.5">
                <div>
                  Pembayaran Uang Lembur Pegawai Negeri Sipil Dinas Perhubungan Kabupaten Lampung
                  Selatan
                </div>
                <div>Lembur kegiatan {lembur.peruntukan}</div>
                <div>
                  Bulan {bulanNama.toUpperCase()} {tahunNum}
                </div>
              </div>

              <table className="w-full border-collapse border border-black text-[8.2pt]">
                <thead>
                  <tr>
                    <th
                      rowSpan={3}
                      className="border border-black px-1 py-1.5 w-7 text-center font-bold align-middle"
                    >
                      No
                    </th>
                    <th
                      rowSpan={3}
                      className="border border-black px-2 py-1.5 text-center font-bold align-middle min-w-[130px]"
                    >
                      Nama
                    </th>
                    <th
                      rowSpan={3}
                      className="border border-black px-1 py-1.5 w-11 text-center font-bold align-middle"
                    >
                      Gol
                    </th>
                    <th
                      colSpan={jadwalHarian.length + 1}
                      className="border border-black px-1 py-1 text-center font-bold"
                    >
                      Bulan {bulanNama} {tahunNum}
                    </th>
                    <th
                      rowSpan={2}
                      colSpan={5}
                      className="border border-black px-1 py-1 text-center font-bold align-middle"
                    >
                      Lembur Hari Biasa
                    </th>
                    <th
                      rowSpan={2}
                      colSpan={5}
                      className="border border-black px-1 py-1 text-center font-bold align-middle"
                    >
                      Lembur Hari Libur
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black px-1.5 py-1 text-center font-bold align-middle"
                    >
                      Jml
                    </th>
                    {showUangMakanCol && (
                      <th
                        rowSpan={2}
                        className="border border-black px-1.5 py-1 text-center font-bold align-middle"
                      >
                        Jml
                      </th>
                    )}
                    <th
                      rowSpan={2}
                      className="border border-black px-1.5 py-1 text-center font-bold align-middle"
                    >
                      Jml
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black px-1.5 py-1 text-center font-bold align-middle"
                    >
                      Jml
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black px-1.5 py-1 text-center font-bold align-middle"
                    >
                      Jml
                    </th>
                    <th
                      rowSpan={3}
                      className="border border-black px-2 py-1.5 w-28 text-center font-bold align-middle"
                    >
                      Tanda
                    </th>
                  </tr>
                  <tr>
                    <th
                      colSpan={jadwalHarian.length + 1}
                      className="border border-black px-1 py-1 text-center font-bold"
                    >
                      Tanggal
                    </th>
                  </tr>
                  <tr>
                    {jadwalHarian.map((h) => (
                      <th
                        key={h.tanggal}
                        className={`border border-black px-1 py-1 text-center font-semibold min-w-[20px] ${
                          h.isLibur ? 'text-red-600' : 'text-black'
                        }`}
                      >
                        {Number(h.tanggal.slice(8, 10))}
                      </th>
                    ))}
                    <th className="border border-black px-1 py-1 text-center font-bold min-w-[26px]">
                      Jml
                    </th>
                    {/* Lembur Hari Biasa subheaders */}
                    <th className="border border-black px-1 py-1 text-center font-bold w-8">Jam</th>
                    <th className="border-t border-b border-black px-0.5 py-1 text-center w-3" />
                    <th className="border-t border-b border-black px-1 py-1 text-center font-bold w-12">
                      Rp
                    </th>
                    <th className="border-t border-b border-black px-0.5 py-1 text-center w-3" />
                    <th className="border border-black px-1 py-1 text-center font-bold min-w-[50px]">
                      Rp
                    </th>
                    {/* Lembur Hari Libur subheaders */}
                    <th className="border border-black px-1 py-1 text-center font-bold w-8">Jam</th>
                    <th className="border-t border-b border-black px-0.5 py-1 text-center w-3" />
                    <th className="border-t border-b border-black px-1 py-1 text-center font-bold w-12">
                      Rp
                    </th>
                    <th className="border-t border-b border-black px-0.5 py-1 text-center w-3" />
                    <th className="border border-black px-1 py-1 text-center font-bold min-w-[54px]">
                      Rp
                    </th>

                    <th className="border border-black px-1.5 py-1 text-center font-bold whitespace-nowrap">
                      U.Lembur
                    </th>
                    {showUangMakanCol && (
                      <th className="border border-black px-1.5 py-1 text-center font-bold whitespace-nowrap">
                        U.Makan
                      </th>
                    )}
                    <th className="border border-black px-1.5 py-1 text-center font-bold">Bruto</th>
                    <th className="border border-black px-1.5 py-1 text-center font-bold">PPh</th>
                    <th className="border border-black px-1.5 py-1 text-center font-bold">
                      Diterima
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {calc.perPegawai.map((row, idx) => (
                    <tr key={row.pegawai.id || idx}>
                      <td className="border border-black px-1 py-2 text-center align-middle">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-2 py-2 align-middle">
                        {row.pegawai.nama}
                      </td>
                      <td className="border border-black px-1 py-2 text-center align-middle">
                        {extractShortGolongan(row.pegawai.pangkat)}
                      </td>
                      {jadwalHarian.map((h) => {
                        const j =
                          row.pegawai.jamPerTanggal &&
                          row.pegawai.jamPerTanggal[h.tanggal] !== undefined
                            ? row.pegawai.jamPerTanggal[h.tanggal]
                            : h.jumlahJam;
                        return (
                          <td
                            key={h.tanggal}
                            className="border border-black px-1 py-2 text-center align-middle"
                          >
                            {j}
                          </td>
                        );
                      })}
                      <td className="border border-black px-1 py-2 text-center align-middle font-semibold">
                        {row.totalJam}
                      </td>

                      {/* Lembur Hari Biasa */}
                      <td className="border-t border-b border-l border-black px-1 py-2 text-center align-middle">
                        {row.jamBiasa}
                      </td>
                      <td className="border-t border-b border-black px-0.5 py-2 text-center align-middle">
                        X
                      </td>
                      <td className="border-t border-b border-black px-1 py-2 text-right align-middle">
                        {formatAngka(row.tarifBiasa)}
                      </td>
                      <td className="border-t border-b border-black px-0.5 py-2 text-center align-middle">
                        =
                      </td>
                      <td className="border-t border-b border-r border-black px-1.5 py-2 text-right align-middle">
                        {formatAngka(row.uangBiasa)}
                      </td>

                      {/* Lembur Hari Libur */}
                      <td className="border-t border-b border-l border-black px-1 py-2 text-center align-middle">
                        {row.jamLibur}
                      </td>
                      <td className="border-t border-b border-black px-0.5 py-2 text-center align-middle">
                        X
                      </td>
                      <td className="border-t border-b border-black px-1 py-2 text-right align-middle">
                        {formatAngka(row.tarifLibur)}
                      </td>
                      <td className="border-t border-b border-black px-0.5 py-2 text-center align-middle">
                        =
                      </td>
                      <td className="border-t border-b border-r border-black px-1.5 py-2 text-right align-middle">
                        {formatAngka(row.uangLibur)}
                      </td>

                      <td className="border border-black px-1.5 py-2 text-right align-middle">
                        {formatAngka(row.uangLembur)}
                      </td>
                      {showUangMakanCol && (
                        <td className="border border-black px-1.5 py-2 text-right align-middle">
                          {formatAngka(row.uangMakan)}
                        </td>
                      )}
                      <td className="border border-black px-1.5 py-2 text-right align-middle">
                        {formatAngka(row.jumlahKotor)}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-middle">
                        {row.potonganPph > 0 ? formatAngka(row.potonganPph) : '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-middle font-bold">
                        {formatAngka(row.jumlahDiterima)}
                      </td>
                      <td className="border border-black px-2 py-2 align-middle whitespace-nowrap">
                        {idx + 1}. .........................
                      </td>
                    </tr>
                  ))}

                  {/* JUMLAH Footer Row */}
                  <tr className="font-bold">
                    <td colSpan={3} className="border border-black px-2 py-2.5 text-center">
                      JUMLAH
                    </td>
                    <td colSpan={jadwalHarian.length + 1} className="border border-black px-1 py-2.5" />
                    <td colSpan={4} className="border-t border-b border-l border-black px-1 py-2.5" />
                    <td className="border-t border-b border-r border-black px-1.5 py-2.5 text-right">
                      {formatAngka(calc.totalUangBiasa)}
                    </td>
                    <td colSpan={4} className="border-t border-b border-l border-black px-1 py-2.5" />
                    <td className="border-t border-b border-r border-black px-1.5 py-2.5 text-right">
                      {formatAngka(calc.totalUangLibur)}
                    </td>
                    <td className="border border-black px-1.5 py-2.5 text-right">
                      {formatAngka(calc.totalUangLembur)}
                    </td>
                    {showUangMakanCol && (
                      <td className="border border-black px-1.5 py-2.5 text-right">
                        {formatAngka(calc.totalUangMakan)}
                      </td>
                    )}
                    <td className="border border-black px-1.5 py-2.5 text-right">
                      {formatAngka(calc.totalKotor)}
                    </td>
                    <td className="border border-black px-1.5 py-2.5 text-right">
                      {calc.totalPph > 0 ? formatAngka(calc.totalPph) : '-'}
                    </td>
                    <td className="border border-black px-1.5 py-2.5 text-right">
                      {formatAngka(calc.totalBersih)}
                    </td>
                    <td className="border border-black px-2 py-2.5" />
                  </tr>
                </tbody>
              </table>

              {/* 3-Column Official Signature Block matching screenshot */}
              <div className="grid grid-cols-3 gap-6 mt-7 text-[9.2pt] leading-snug">
                <div className="text-center">
                  <div>Mengetahui :</div>
                  <div>Pengguna Anggaran (PA)</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>&nbsp;</div>
                  <div>Pejabat Pelaksana Teknis Kegiatan</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{pptk?.nama || pjNama}</div>
                  <div>NIP. {pptk?.nip || pjNip}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {bulanNama} {tahunNum}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. FOTO LEMBUR — A4 PORTRAIT                                   */}
          {/* ============================================================== */}
          {show('foto') && (
            <>
              {fotoChunks.length === 0 ? (
                <div
                  className="a4-page paper-sheet flex flex-col justify-between"
                  style={{ padding: '7mm 18mm 14mm 18mm', fontSize: '10pt' }}
                >
                  <div>
                    <KopSurat instansi={instansi} jenis="dishub" compact />
                    <div className="text-center font-bold text-[12pt] uppercase underline mt-3 mb-4">
                      DOKUMENTASI FOTO KEGIATAN LEMBUR
                    </div>
                    <div className="no-print p-8 rounded-2xl border-2 border-dashed border-slate-300 text-center space-y-3 my-8 font-sans">
                      <div className="text-sm font-bold text-slate-600">
                        Belum ada foto kegiatan lembur yang diunggah
                      </div>
                      <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4FB6F8] text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingFoto ? 'Mengunggah...' : 'Unggah Foto Lembur Sekarang'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleQuickAddFoto}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ) : (
                fotoChunks.map((chunk, pageIdx) => (
                  <div
                    key={pageIdx}
                    className="a4-page paper-sheet"
                    style={{ padding: '7mm 18mm 14mm 18mm', fontSize: '10pt' }}
                  >
                    <KopSurat instansi={instansi} jenis="dishub" compact />
                    <div className="text-center font-bold text-[12pt] uppercase underline mt-2 mb-3">
                      DOKUMENTASI FOTO KEGIATAN LEMBUR
                      {fotoChunks.length > 1 ? ` (HALAMAN ${pageIdx + 1})` : ''}
                    </div>
                    <div className="text-center text-[9.5pt] mb-4">
                      {lembur.peruntukan} • {formatRentangTanggal(lembur.tanggalMulai, lembur.tanggalSelesai)}
                    </div>
                    <div className="space-y-5">
                      {chunk.map((f, idx) => (
                        <div key={f.id} className="border border-black p-2.5">
                          <img
                            src={f.url}
                            alt={f.caption}
                            className="w-full h-[94mm] object-cover block"
                          />
                          <div className="mt-2 text-center text-[9.5pt] font-semibold">
                            Foto {pageIdx * 2 + idx + 1}: {f.caption}
                          </div>
                          {(f.lokasi || f.waktu) && (
                            <div className="text-center text-[8.5pt] text-slate-700">
                              {[f.lokasi, f.waktu].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
