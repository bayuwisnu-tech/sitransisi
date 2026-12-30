import React from 'react';
import { ArrowLeft, Edit3, Printer } from 'lucide-react';
import type { MasterData, NotaDinasRecord } from '../types';
import {
  formatAngka,
  formatTanggalID,
  hitungTotalNotaDinas,
  terbilangRupiah,
} from '../utils/format';
import { KopSurat } from './SpjDocuments';

interface NotaDinasDocumentProps {
  nota: NotaDinasRecord;
  master: MasterData;
  onBack: () => void;
  onEdit: (n: NotaDinasRecord) => void;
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

export const NotaDinasDocument: React.FC<NotaDinasDocumentProps> = ({
  nota,
  master,
  onBack,
  onEdit,
}) => {
  const instansi = master.instansi;
  const bidangObj = master.bidangList.find((b) => b.id === nota.bidangId);
  const total = hitungTotalNotaDinas(nota);
  const bulanNama = BULAN_NAMA[(nota.bulanPencairan || 1) - 1] || '';
  const tahun = nota.tahunAnggaran || Number(String(nota.tanggalNota || '').slice(0, 4)) || new Date().getFullYear();

  const nomorTampil = `${nota.kodeKlasifikasi || '900'}/${
    nota.nomorUrut && nota.nomorUrut.trim() ? nota.nomorUrut.trim() : '          '
  }/${nota.kodeOpd || 'IV.14'}/${tahun}`;

  const subKegiatanItems =
    nota.subKegiatanList && nota.subKegiatanList.filter((s) => s.trim()).length > 0
      ? nota.subKegiatanList.map((s) => s.trim()).filter(Boolean)
      : String(nota.namaSubKegiatan || '')
          .split(/\s*;\s*/)
          .map((s) => s.trim())
          .filter(Boolean);
  const isMultiSubKeg = subKegiatanItems.length > 1;

  const handlePrint = () => {
    const styleId = 'sijalan-dynamic-print-page';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: A4 portrait; margin: 0; } }`;
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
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
            <div className="text-xs font-bold text-[#0F8B8D]">
              Nota Dinas Pencairan • {bidangObj?.nama} • {bulanNama} {tahun}
            </div>
            <h2 className="font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
              {nota.hal}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(nota)}
            className="soft-pill px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EAF6FF] text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit Nota Dinas
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="soft-pill px-5 py-2 rounded-full bg-[#53D3D1] hover:bg-[#36C2BF] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Cetak Nota Dinas (A4)
          </button>
        </div>
      </div>

      {/* Exact A4 Portrait Print Sheet */}
      <div className="a4-viewport print-reset-layout">
        <div className="print-container">
          <div
            className="a4-page paper-st-tnr"
            style={{ padding: '7mm 18mm 14mm 18mm', fontSize: '10.5pt', lineHeight: 1.44 }}
          >
            <KopSurat instansi={instansi} jenis="dishub" />

            <div className="text-center font-bold text-[12.5pt] tracking-[0.06em] uppercase mt-2 mb-4">
              NOTA DINAS
            </div>

            {/* Header Metadata Block */}
            <table className="w-full text-[10.2pt] mb-3 border-b-2 border-black pb-2">
              <tbody>
                <tr>
                  <td className="w-[105px] align-top py-0.5">Yth.</td>
                  <td className="w-4 align-top py-0.5">:</td>
                  <td className="align-top py-0.5 font-semibold">
                    {String(nota.ythTujuan || '')
                      .replace(/\s*Cq\.\s*Kasubag Perencanaan dan Keuangan/gi, '')
                      .trim()}
                  </td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Dari</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5">
                    {nota.dariPengirim ||
                      `Pejabat Pelaksana Teknis Kegiatan (PPTK) Sub Kegiatan ${nota.namaSubKegiatan}`}
                  </td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Tembusan</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5">
                    {(nota.tembusan || []).map((t, i) => (
                      <div key={i}>
                        {i + 1}. {String(t).replace(/\s*\/\s*Bendahara Pengeluaran Pembantu/gi, '').trim()}
                      </div>
                    ))}
                  </td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Tanggal</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5">{formatTanggalID(nota.tanggalNota)}</td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Nomor</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5 whitespace-pre">{nomorTampil}</td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Sifat</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5">{nota.sifat || 'Penting'}</td>
                </tr>
                <tr>
                  <td className="align-top py-0.5">Lampiran</td>
                  <td className="align-top py-0.5">:</td>
                  <td className="align-top py-0.5">{nota.lampiran || '1 (satu) berkas'}</td>
                </tr>
                <tr>
                  <td className="align-top pt-0.5 pb-2">Hal</td>
                  <td className="align-top pt-0.5 pb-2">:</td>
                  <td className="align-top pt-0.5 pb-2 font-bold">{nota.hal}</td>
                </tr>
              </tbody>
            </table>

            {/* Body Opening */}
            <div className="mt-3 mb-2">Dengan hormat,</div>
            {isMultiSubKeg ? (
              <div className="mb-3">
                <p className="text-justify indent-8 mb-1.5">
                  Sehubungan dengan pelaksanaan kegiatan Tahun Anggaran <strong>{tahun}</strong>{' '}
                  untuk usulan pencairan Bulan{' '}
                  <strong>
                    {bulanNama} {tahun}
                  </strong>{' '}
                  (Mekanisme Pencairan: <strong>{nota.mekanismeDefault}</strong>) pada Sub Kegiatan:
                </p>
                <ol className="list-decimal pl-12 mb-1.5 space-y-0.5 font-bold">
                  {subKegiatanItems.map((sk, idx) => (
                    <li key={idx}>{sk}</li>
                  ))}
                </ol>
                <p className="text-justify">
                  bersama ini kami mengajukan usulan pencairan dana dengan rincian sebagai berikut:
                </p>
              </div>
            ) : (
              <p className="text-justify mb-3 indent-8">
                Sehubungan dengan pelaksanaan kegiatan pada Sub Kegiatan{' '}
                <strong>{subKegiatanItems[0] || nota.namaSubKegiatan}</strong> Tahun Anggaran{' '}
                <strong>{tahun}</strong> untuk usulan pencairan Bulan{' '}
                <strong>
                  {bulanNama} {tahun}
                </strong>{' '}
                (Mekanisme Pencairan: <strong>{nota.mekanismeDefault}</strong>), bersama ini kami
                mengajukan usulan pencairan dana dengan rincian sebagai berikut:
              </p>
            )}

            {/* Rincian Belanja Table */}
            <table className="w-full border-collapse border border-black text-[9.5pt] mb-3.5">
              <thead>
                <tr className="bg-slate-100/80">
                  <th className="border border-black px-2 py-2 w-8 text-center">NO</th>
                  <th className="border border-black px-2 py-2 w-[25%] text-center">
                    KODE REKENING
                  </th>
                  <th className="border border-black px-2 py-2 text-center">
                    JENIS BELANJA &amp; URAIAN
                  </th>
                  <th className="border border-black px-2 py-2 w-[13%] text-center">
                    MEKANISME
                  </th>
                  <th className="border border-black px-2 py-2 w-[19%] text-center">
                    JUMLAH USULAN (Rp)
                  </th>
                </tr>
              </thead>
              <tbody>
                {(nota.rincianBelanja || []).map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="border border-black px-2 py-2 text-center align-top">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-2 py-2 align-top font-mono text-[8.8pt]">
                      {item.kodeRekening}
                    </td>
                    <td className="border border-black px-2 py-2 align-top">
                      <div className="font-bold">{item.jenisBelanja}</div>
                      {item.uraian && <div className="text-[9pt] mt-0.5">{item.uraian}</div>}
                      {isMultiSubKeg && item.subKegiatan && (
                        <div className="text-[8.3pt] italic text-slate-700 mt-0.5">
                          Sub Kegiatan: {item.subKegiatan}
                        </div>
                      )}
                    </td>
                    <td className="border border-black px-2 py-2 text-center align-middle font-bold">
                      {item.mekanisme}
                    </td>
                    <td className="border border-black px-2 py-2 text-right align-middle font-semibold">
                      {formatAngka(item.jumlah)}
                    </td>
                  </tr>
                ))}
                <tr className="font-bold bg-slate-50/80">
                  <td colSpan={4} className="border border-black px-2.5 py-2 text-right uppercase">
                    Jumlah Total Usulan Pencairan
                  </td>
                  <td className="border border-black px-2 py-2 text-right">
                    Rp {formatAngka(total)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border border-black px-2.5 py-1.5 italic font-bold">
                    Terbilang : {terbilangRupiah(total)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Closing Paragraphs */}
            <p className="text-justify mb-2 indent-8">
              Sebagai bahan pertimbangan dan kelengkapan administrasi, terlampir kami sampaikan
              dokumen pendukung pertanggungjawaban (SPJ).
            </p>
            <p className="text-justify mb-6 indent-8">
              Demikian nota dinas ini kami sampaikan. Atas perhatian dan persetujuan Bapak/Ibu, kami
              ucapkan terima kasih.
            </p>

            {/* Bottom Section: 2-Column Paraf Verifikasi Box (Pojok Kiri Bawah) + PPTK Signature (Kanan) */}
            <div className="flex items-end justify-between gap-6 mt-6">
              {/* Pojok Kiri Bawah: 2 Kotak Kolom Paraf Verifikasi */}
              <div className="w-[74mm]">
                <table className="w-full border-collapse border border-black text-[8.5pt] leading-tight">
                  <thead>
                    <tr className="bg-slate-100/80">
                      <th
                        colSpan={2}
                        className="border border-black px-2 py-1 text-center font-bold uppercase tracking-wide"
                      >
                        Paraf Verifikasi
                      </th>
                    </tr>
                    <tr>
                      <th className="border border-black px-1.5 py-1 text-center font-semibold w-1/2">
                        PPK-SKPD
                      </th>
                      <th className="border border-black px-1.5 py-1 text-center font-semibold w-1/2">
                        Bendahara Pengeluaran
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-black h-[44px] align-bottom text-center pb-1 text-[7.5pt] text-slate-500">
                        &nbsp;
                      </td>
                      <td className="border border-black h-[44px] align-bottom text-center pb-1 text-[7.5pt] text-slate-500">
                        &nbsp;
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Kanan Bawah: Tanda Tangan PPTK */}
              <div className="w-[78mm] text-left leading-snug">
                <div>{nota.pptkJabatan || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)'}</div>
                <div className="h-[60px]" />
                <div className="font-bold underline uppercase">{nota.pptkNama}</div>
                {nota.pptkPangkat && <div>{nota.pptkPangkat}</div>}
                {nota.pptkNip && nota.pptkNip !== '-' && <div>NIP. {nota.pptkNip}</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
