import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ClipboardCheck,
  Edit3,
  FileText,
  Layers,
  Printer,
  Receipt,
  Upload,
} from 'lucide-react';
import type {
  FotoKegiatan,
  LemburDocType,
  LemburRecord,
  MasterData,
} from '../types';
import {
  formatAngka,
  formatHariTanggalID,
  formatRentangTanggal,
  formatTanggalID,
  hitungBiayaLembur,
  terbilangRupiah,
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

const LEMBUR_TABS: {
  id: LemburDocType;
  num: string;
  label: string;
  orient: string;
  color: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'spt', num: '1', label: 'SPT Lembur', orient: 'A4 Portrait', color: '#4FB6F8', icon: FileText },
  { id: 'absen', num: '2', label: 'Absen Lembur', orient: 'A4 Portrait', color: '#7482D6', icon: ClipboardCheck },
  { id: 'tanda_terima', num: '3', label: 'Tanda Terima Lembur', orient: 'A4 Landscape', color: '#53D3D1', icon: Receipt },
  { id: 'foto', num: '4', label: 'Foto Lembur', orient: 'A4 Portrait', color: '#F6B744', icon: Camera },
];

function splitPangkatGol(pangkatRaw: string): { pangkat: string; gol: string } {
  const m = String(pangkatRaw || '').match(/^(.*?)\s*(\([^)]+\))\s*$/);
  if (m) return { pangkat: m[1].trim(), gol: m[2].trim() };
  return { pangkat: pangkatRaw || '-', gol: '' };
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
  const showUangMakanCol = Boolean(lembur.pakaiUangMakan) || calc.totalUangMakan > 0;
  const totalTandaTerimaCols = 9 + (showUangMakanCol ? 1 : 0) + (lembur.pakaiPph ? 1 : 0);
  const show = (id: LemburDocType) => activeDoc === 'all' || activeDoc === id;
  const nomorTampil = String(lembur.nomorSPT || '00.1.2.3/          /IV.14/2026').replace(
    /\/\s+\//g,
    '/          /'
  );

  const handlePrint = (mode?: LemburDocType) => {
    const target = mode || activeDoc;
    const isLandscape = target === 'tanda_terima';
    const styleId = 'sijalan-dynamic-print-page';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${
      isLandscape ? 'A4 landscape' : 'A4 portrait'
    }; margin: 0; } }`;

    if (mode && mode !== activeDoc) {
      setActiveDoc(mode);
      setTimeout(() => window.print(), 220);
    } else {
      window.print();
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
          waktu: `${formatHariTanggalID(lembur.tanggalMulai)} (${lembur.jamMulai} - ${lembur.jamSelesai} WIB)`,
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
      <div className="no-print soft-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border border-slate-100">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#7482D6]">
              Laporan Lembur • {bidangObj?.nama}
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
            className="soft-pill px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit Lembur
          </button>
          <button
            type="button"
            onClick={() => handlePrint()}
            className="soft-pill px-5 py-2 rounded-full bg-[#7482D6] hover:bg-[#5E6CC5] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {activeDoc === 'all' ? 'Cetak Semua (4 Berkas)' : 'Cetak Berkas Ini (A4)'}
          </button>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="soft-pill px-4 py-2 rounded-full bg-[#0B2A4A] hover:bg-[#143E6B] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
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
                className={`soft-pill pl-1.5 pr-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#7482D6] text-white shadow-sm'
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
                <span>
                  {t.num}. {t.label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveDoc('all')}
            className={`soft-pill px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              activeDoc === 'all'
                ? 'bg-[#0B2A4A] text-white'
                : 'bg-white text-slate-600 border border-slate-100'
            }`}
          >
            Semua (4 Berkas)
          </button>
        </div>

        {show('spt') && (
          <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-slate-200 text-[11px] font-bold">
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
        <div className="print-container">
          {/* 1. SPT LEMBUR — A4 Portrait */}
          {show('spt') && (
            <div
              className={`a4-page ${sptFont === 'bookman' ? 'paper-st' : 'paper-st-tnr'}`}
              style={{ padding: '13mm 18mm 12mm 18mm', fontSize: '10.5pt', lineHeight: 1.42 }}
            >
              <KopSurat instansi={instansi} jenis={pejabat.kopJenis} />

              <div className="text-center mt-2 mb-4">
                <div className="font-bold text-[12pt] tracking-wide uppercase">
                  SURAT PERINTAH TUGAS LEMBUR
                </div>
                <div className="whitespace-pre text-[10.5pt]">Nomor : {nomorTampil}</div>
              </div>

              <table className="w-full mb-2.5">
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

              <div className="text-center font-bold tracking-[0.06em] my-2.5">MEMERINTAHKAN :</div>

              <table className="w-full mb-3">
                <tbody>
                  <tr>
                    <td className="w-[100px] align-top">Kepada</td>
                    <td className="w-4 align-top">:</td>
                    <td className="align-top">
                      {lembur.pegawai.map((p, idx) => (
                        <table key={idx} className="w-full mb-2">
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
                    <td className="align-top pt-1">Untuk</td>
                    <td className="align-top pt-1">:</td>
                    <td className="align-top pt-1 text-justify">
                      Melaksanakan kerja lembur dalam rangka {lembur.peruntukan}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Hari/Tanggal</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      {formatHariTanggalID(lembur.tanggalMulai)}
                      {lembur.tanggalSelesai > lembur.tanggalMulai
                        ? ` s/d ${formatHariTanggalID(lembur.tanggalSelesai)}`
                        : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top py-0.5">Waktu/Lokasi</td>
                    <td className="align-top py-0.5">:</td>
                    <td className="align-top py-0.5">
                      Pukul {lembur.jamMulai} s/d {lembur.jamSelesai} WIB, {lembur.lokasi}
                    </td>
                  </tr>
                  <tr>
                    <td className="align-top pt-0.5">Keterangan</td>
                    <td className="align-top pt-0.5">:</td>
                    <td className="align-top pt-0.5">
                      <table className="w-full">
                        <tbody>
                          {(lembur.keteranganSPT || []).map((k, idx) => (
                            <tr key={idx}>
                              <td className="w-5 align-top">{idx + 1}.</td>
                              <td className="align-top">{k}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="flex justify-end mt-6">
                <div className="w-[74mm] text-left">
                  <div className="mb-2">
                    {kotaUpper}, {formatTanggalID(lembur.tanggalSurat)}
                  </div>
                  {pejabat.atasNama && <div>{pejabat.atasNama}</div>}
                  <div className="whitespace-pre-line leading-snug">{pejabat.jabatanResmi}</div>
                  <div className="h-[58px]" />
                  <div className="font-bold underline">{pejabat.nama}</div>
                  {pejabat.pangkat && <div>{pejabat.pangkat}</div>}
                  {pejabat.nip && pejabat.nip !== '-' && <div>NIP. {pejabat.nip}</div>}
                </div>
              </div>
            </div>
          )}

          {/* 2. ABSEN LEMBUR (DAFTAR HADIR) — A4 Portrait */}
          {show('absen') && (
            <div
              className="a4-page paper-sheet"
              style={{ padding: '14mm 16mm 14mm 16mm', fontSize: '10pt', lineHeight: 1.4 }}
            >
              <KopSurat instansi={instansi} jenis="dishub" compact />

              <div className="text-center font-bold text-[12pt] uppercase underline tracking-wide mt-3 mb-4">
                DAFTAR HADIR KERJA LEMBUR
              </div>

              <table className="w-full text-[9.8pt] mb-4">
                <tbody>
                  <tr>
                    <td className="w-36 py-0.5">Hari / Tanggal</td>
                    <td className="w-4">:</td>
                    <td>
                      {formatHariTanggalID(lembur.tanggalMulai)}
                      {lembur.tanggalSelesai > lembur.tanggalMulai
                        ? ` s/d ${formatHariTanggalID(lembur.tanggalSelesai)}`
                        : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Waktu Lembur</td>
                    <td>:</td>
                    <td>
                      Pukul {lembur.jamMulai} WIB s/d {lembur.jamSelesai} WIB ({lembur.jamPerHari}{' '}
                      jam/hari)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Lokasi</td>
                    <td>:</td>
                    <td>{lembur.lokasi}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 align-top">Uraian Kegiatan</td>
                    <td className="align-top">:</td>
                    <td className="text-justify">{lembur.peruntukan}</td>
                  </tr>
                </tbody>
              </table>

              <table className="w-full border-collapse border border-black text-[9.5pt]">
                <thead>
                  <tr className="bg-slate-100/70">
                    <th className="border border-black px-2 py-2 w-9 text-center">NO</th>
                    <th className="border border-black px-2 py-2 text-center">NAMA / NIP</th>
                    <th className="border border-black px-2 py-2 w-[18%] text-center">
                      PANGKAT / GOL
                    </th>
                    <th className="border border-black px-2 py-2 w-[18%] text-center">JABATAN</th>
                    <th className="border border-black px-2 py-2 w-[13%] text-center">JAM LEMBUR</th>
                    <th className="border border-black px-2 py-2 w-[18%] text-center">
                      TANDA TANGAN
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lembur.pegawai.map((p, idx) => (
                    <tr key={idx}>
                      <td className="border border-black px-2 py-3 text-center align-middle">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-2 py-2.5 align-middle">
                        <div className="uppercase font-semibold">{p.nama}</div>
                        <div className="text-[8.8pt]">NIP. {p.nip}</div>
                      </td>
                      <td className="border border-black px-2 py-2.5 text-center align-middle">
                        {p.pangkat}
                      </td>
                      <td className="border border-black px-2 py-2.5 text-center align-middle">
                        {p.jabatan}
                      </td>
                      <td className="border border-black px-2 py-2.5 text-center align-middle">
                        <div>
                          {lembur.jamMulai} – {lembur.jamSelesai}
                        </div>
                        <div className="text-[8.5pt]">({p.jumlahJam} jam)</div>
                      </td>
                      <td className="border border-black px-2 py-2 align-top h-14">
                        <div className={idx % 2 === 0 ? 'text-left' : 'text-center'}>
                          {idx + 1}. ....................
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-12 mt-10 text-[10pt]">
                <div className="text-center">
                  <div>Mengetahui,</div>
                  <div className="uppercase">KEPALA DINAS PERHUBUNGAN</div>
                  <div className="uppercase">{instansi.kabupaten}</div>
                  <div className="h-[60px]" />
                  <div className="font-bold underline uppercase">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, {formatTanggalID(lembur.tanggalSelesai)}
                  </div>
                  <div>Pejabat Pelaksana Teknis Kegiatan (PPTK)</div>
                  <div>{bidangObj?.nama}</div>
                  <div className="h-[60px]" />
                  <div className="font-bold underline uppercase">{pptk?.nama || '-'}</div>
                  <div>NIP. {pptk?.nip || '-'}</div>
                </div>
              </div>
            </div>
          )}

          {/* 3. TANDA TERIMA LEMBUR — A4 Landscape */}
          {show('tanda_terima') && (
            <div
              className="a4-page-landscape paper-excel"
              style={{ padding: '12mm 14mm 12mm 14mm', fontSize: '9.5pt' }}
            >
              <div className="text-center font-bold uppercase text-[11pt] leading-snug mb-3">
                <div>
                  DAFTAR TANDA TERIMA PEMBAYARAN UANG LEMBUR
                  {showUangMakanCol ? ' & UANG MAKAN LEMBUR' : ''}
                </div>
                <div>DINAS PERHUBUNGAN {instansi.kabupaten}</div>
                <div className="text-[9.5pt] font-normal normal-case mt-0.5">
                  Sub Kegiatan: {lembur.subKegiatan} • Kode Rekening: {lembur.kodeRekening} •
                  Tanggal: {formatRentangTanggal(lembur.tanggalMulai, lembur.tanggalSelesai)}
                  {lembur.pakaiTarifLibur2x ? ' (Hari Libur / Weekend — Tarif 2×)' : ''}
                </div>
              </div>

              <table className="w-full border-collapse border border-black text-[9pt]">
                <thead>
                  <tr className="bg-slate-100/70">
                    <th className="border border-black px-1.5 py-2 w-8 text-center">NO</th>
                    <th className="border border-black px-2 py-2 text-center">NAMA / NIP</th>
                    <th className="border border-black px-2 py-2 w-[11%] text-center">PANGKAT/GOL</th>
                    <th className="border border-black px-2 py-2 w-[14%] text-center">JABATAN</th>
                    <th className="border border-black px-1.5 py-2 w-[6%] text-center">JAM</th>
                    <th className="border border-black px-2 py-2 w-[9%] text-center">
                      TARIF/JAM (Rp)
                    </th>
                    <th className="border border-black px-2 py-2 w-[10%] text-center">
                      UANG LEMBUR (Rp)
                    </th>
                    {showUangMakanCol && (
                      <th className="border border-black px-2 py-2 w-[9%] text-center">
                        UANG MAKAN (Rp)
                      </th>
                    )}
                    {lembur.pakaiPph && (
                      <th className="border border-black px-2 py-2 w-[8%] text-center">
                        PPh 21 (Rp)
                      </th>
                    )}
                    <th className="border border-black px-2 py-2 w-[11%] text-center">
                      JUMLAH DITERIMA (Rp)
                    </th>
                    <th className="border border-black px-2 py-2 w-[12%] text-center">
                      TANDA TANGAN
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {calc.perPegawai.map((row, idx) => {
                    const pg = splitPangkatGol(row.pegawai.pangkat);
                    return (
                      <tr key={idx}>
                        <td className="border border-black px-1.5 py-2 text-center align-middle">
                          {idx + 1}
                        </td>
                        <td className="border border-black px-2 py-2 align-middle">
                          <div className="uppercase">{row.pegawai.nama}</div>
                          <div className="text-[8.5pt]">NIP. {row.pegawai.nip}</div>
                        </td>
                        <td className="border border-black px-2 py-2 text-center align-middle">
                          <div>{pg.pangkat}</div>
                          {pg.gol && <div>{pg.gol}</div>}
                        </td>
                        <td className="border border-black px-2 py-2 text-center align-middle">
                          {row.pegawai.jabatan}
                        </td>
                        <td className="border border-black px-1.5 py-2 text-center align-middle">
                          {row.pegawai.jumlahJam}
                        </td>
                        <td className="border border-black px-2 py-2 text-right align-middle">
                          {formatAngka(row.pegawai.tarifPerJam)}
                        </td>
                        <td className="border border-black px-2 py-2 text-right align-middle">
                          {formatAngka(row.uangLembur)}
                        </td>
                        {showUangMakanCol && (
                          <td className="border border-black px-2 py-2 text-right align-middle">
                            {formatAngka(row.uangMakan)}
                          </td>
                        )}
                        {lembur.pakaiPph && (
                          <td className="border border-black px-2 py-2 text-right align-middle">
                            {formatAngka(row.potonganPph)}
                          </td>
                        )}
                        <td className="border border-black px-2 py-2 text-right font-bold align-middle">
                          {formatAngka(row.jumlahDiterima)}
                        </td>
                        <td className="border border-black px-2 py-1.5 align-top h-11">
                          {idx + 1}.
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="font-bold bg-slate-50/70">
                    <td colSpan={6} className="border border-black px-2 py-2 text-right">
                      JUMLAH TOTAL
                    </td>
                    <td className="border border-black px-2 py-2 text-right">
                      {formatAngka(calc.totalUangLembur)}
                    </td>
                    {showUangMakanCol && (
                      <td className="border border-black px-2 py-2 text-right">
                        {formatAngka(calc.totalUangMakan)}
                      </td>
                    )}
                    {lembur.pakaiPph && (
                      <td className="border border-black px-2 py-2 text-right">
                        {formatAngka(calc.totalPph)}
                      </td>
                    )}
                    <td className="border border-black px-2 py-2 text-right">
                      {formatAngka(calc.totalBersih)}
                    </td>
                    <td className="border border-black px-2 py-2" />
                  </tr>
                  <tr>
                    <td
                      colSpan={totalTandaTerimaCols}
                      className="border border-black px-2.5 py-1.5 italic font-bold"
                    >
                      Terbilang : {terbilangRupiah(calc.totalBersih)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-3 gap-8 mt-7 text-[9.5pt]">
                <div className="text-center">
                  <div>Mengetahui / Menyetujui,</div>
                  <div>Kepala Dinas Perhubungan</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{kadishub.nama}</div>
                  <div>NIP. {kadishub.nip}</div>
                </div>
                <div className="text-center">
                  <div>&nbsp;</div>
                  <div>PPTK {bidangObj?.nama}</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{pptk?.nama || '-'}</div>
                  <div>NIP. {pptk?.nip || '-'}</div>
                </div>
                <div className="text-center">
                  <div>
                    {kotaTitle}, {formatTanggalID(lembur.tanggalSelesai)}
                  </div>
                  <div>Bendahara Pengeluaran</div>
                  <div className="h-[54px]" />
                  <div className="font-bold underline uppercase">{bendahara.nama}</div>
                  <div>NIP. {bendahara.nip}</div>
                </div>
              </div>
            </div>
          )}

          {/* 4. FOTO LEMBUR — A4 Portrait */}
          {show('foto') && (
            <>
              {fotoChunks.length === 0 ? (
                <div
                  className="a4-page paper-sheet flex flex-col justify-between"
                  style={{ padding: '14mm 18mm 14mm 18mm', fontSize: '10pt' }}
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
                    style={{ padding: '14mm 18mm 14mm 18mm', fontSize: '10pt' }}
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
