import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import type { BidangId } from '../types';
import { getTanggalLahirFromNip } from './format';

export interface ParsedPegawaiRow {
  nama: string;
  nip: string;
  pangkat: string;
  jabatan: string;
  tanggalLahir: string;
  bidangId: BidangId;
}

function cleanCell(val: unknown): string {
  return String(val ?? '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function extractNip(text: string): string {
  const m = text.match(/(?:NIP\.?\s*:?\s*)?(\d{8}\s?\d{6}\s?\d\s?\d{3}|\d{18})/i);
  if (!m) return '';
  const digits = m[1].replace(/\s+/g, '');
  if (digits.length === 18) {
    return `${digits.slice(0, 8)} ${digits.slice(8, 14)} ${digits.slice(14, 15)} ${digits.slice(15)}`;
  }
  return m[1].trim();
}

function inferBidangFromText(text: string, fallback: BidangId): BidangId {
  const t = text.toLowerCase();
  if (t.includes('lalu lintas') || t.includes('llaj')) return 'lalulintas';
  if (t.includes('angkutan') || t.includes('trayek') || t.includes('terminal')) return 'angkutan';
  if (t.includes('tspk') || t.includes('penguji') || t.includes('keselamatan') || t.includes('sarana')) {
    return 'tspk';
  }
  if (t.includes('sekretariat') || t.includes('perencanaan') || t.includes('keuangan') || t.includes('umum')) {
    return 'sekretariat';
  }
  return fallback;
}

function parseNamaAndNipCombined(raw: string): { nama: string; nip: string } {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  let nip = extractNip(raw);
  const namaLines = lines.filter((l) => {
    const cleaned = l.replace(/^nip\.?\s*:?\s*/i, '').replace(/\s+/g, '');
    return !/^\d{15,20}$/.test(cleaned) && !/^nip\.?\s*:?/i.test(l);
  });
  let nama = (namaLines[0] || lines[0] || '').replace(/NIP\.?\s*:?\s*[\d\s]+/i, '').trim();
  nama = nama.replace(/^\d+[.)]\s*/, '').trim();
  return { nama, nip };
}

function parseMatrixRows(rows: unknown[][], defaultBidang: BidangId): ParsedPegawaiRow[] {
  if (!rows || rows.length === 0) return [];

  // Find best header row in first 15 rows
  let headerIdx = -1;
  let colMap = { nama: -1, nip: -1, pangkat: -1, gol: -1, jabatan: -1, tglLahir: -1, bidang: -1 };

  for (let r = 0; r < Math.min(15, rows.length); r++) {
    const row = rows[r] || [];
    const cells = row.map((c) => cleanCell(c).toLowerCase());
    const namaCol = cells.findIndex(
      (c) => c === 'nama' || c.includes('nama pegawai') || c.includes('nama/nip') || c.includes('nama lengkap')
    );
    if (namaCol !== -1) {
      headerIdx = r;
      colMap = {
        nama: namaCol,
        nip: cells.findIndex((c, i) => i !== namaCol && (c === 'nip' || c.includes('nip'))),
        pangkat: cells.findIndex((c) => c.includes('pangkat')),
        gol: cells.findIndex((c) => c === 'gol' || c === 'golongan' || c === 'gol/ruang'),
        jabatan: cells.findIndex((c) => c.includes('jabatan')),
        tglLahir: cells.findIndex((c) => c.includes('lahir') || c.includes('ttl')),
        bidang: cells.findIndex((c) => c.includes('bidang') || c.includes('unit')),
      };
      break;
    }
  }

  // Fallback if no explicit header found: assume [Nama, NIP, Pangkat, Jabatan] or [No, Nama, NIP, Pangkat, Jabatan]
  const startRow = headerIdx === -1 ? 0 : headerIdx + 1;
  if (headerIdx === -1) {
    const first = (rows[0] || []).map((c) => cleanCell(c));
    const startsWithNumber = /^\d+[.)]?$/.test(first[0] || '');
    const off = startsWithNumber ? 1 : 0;
    colMap = {
      nama: off,
      nip: off + 1,
      pangkat: off + 2,
      gol: -1,
      jabatan: off + 3,
      tglLahir: off + 4,
      bidang: -1,
    };
  }

  const results: ParsedPegawaiRow[] = [];
  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r] || [];
    const rawNamaCell = cleanCell(row[colMap.nama]);
    if (!rawNamaCell) continue;

    // Skip footer/signature/total rows
    const low = rawNamaCell.toLowerCase();
    if (
      low.startsWith('jumlah') ||
      low.startsWith('total') ||
      low.startsWith('kepala dinas') ||
      low.startsWith('bendahara') ||
      low.startsWith('kalianda') ||
      low.startsWith('nip.') ||
      /^\d{15,20}$/.test(rawNamaCell.replace(/\s+/g, ''))
    ) {
      // If previous row exists and this row is stacked NIP (like in Tanda Terima Excel!), attach NIP to previous row!
      if (results.length > 0 && (low.startsWith('nip') || /^\d{15,20}$/.test(rawNamaCell.replace(/\s+/g, '')))) {
        const prev = results[results.length - 1];
        const foundNip = extractNip(rawNamaCell);
        if (foundNip && prev.nip === '-') prev.nip = foundNip;
        const pangkatNext = colMap.pangkat >= 0 ? cleanCell(row[colMap.pangkat]) : '';
        if (pangkatNext && !prev.pangkat.includes(pangkatNext)) {
          prev.pangkat = `${prev.pangkat} ${pangkatNext}`.trim();
        }
      }
      continue;
    }

    const combined = parseNamaAndNipCombined(rawNamaCell);
    if (!combined.nama || combined.nama.length < 2) continue;

    const nipCell = colMap.nip >= 0 ? cleanCell(row[colMap.nip]) : '';
    const nip = extractNip(nipCell) || combined.nip || (nipCell && nipCell !== '-' ? nipCell : '-');

    const pangkatCell = colMap.pangkat >= 0 ? cleanCell(row[colMap.pangkat]) : '';
    const golCell = colMap.gol >= 0 ? cleanCell(row[colMap.gol]) : '';
    let pangkat = [pangkatCell, golCell && !pangkatCell.includes(golCell) ? `(${golCell.replace(/[()]/g, '')})` : '']
      .filter(Boolean)
      .join(' ')
      .trim();
    if (!pangkat) pangkat = '-';

    const jabatan = (colMap.jabatan >= 0 ? cleanCell(row[colMap.jabatan]) : '') || 'Pelaksana';
    const rawTglLahir = colMap.tglLahir >= 0 ? cleanCell(row[colMap.tglLahir]) : '';
    const tanggalLahir = getTanggalLahirFromNip(nip) || rawTglLahir || '-';
    const bidangCell = colMap.bidang >= 0 ? cleanCell(row[colMap.bidang]) : '';
    const bidangId = inferBidangFromText(`${bidangCell} ${jabatan}`, defaultBidang);

    results.push({
      nama: combined.nama,
      nip,
      pangkat,
      jabatan,
      tanggalLahir,
      bidangId,
    });
  }

  return results;
}

export function parsePegawaiFromText(rawText: string, defaultBidang: BidangId): ParsedPegawaiRow[] {
  const text = rawText.replace(/\r/g, '\n');
  const results: ParsedPegawaiRow[] = [];

  // Pattern 1: Structured Surat Tugas / DUK Key-Value blocks:
  // Nama : ... \n Pangkat/Golongan : ... \n NIP : ... \n Jabatan : ...
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let current: Partial<ParsedPegawaiRow> | null = null;
  const flush = () => {
    if (current?.nama && current.nama.length >= 2) {
      results.push({
        nama: current.nama,
        nip: current.nip || '-',
        pangkat: current.pangkat || '-',
        jabatan: current.jabatan || 'Pelaksana',
        tanggalLahir: getTanggalLahirFromNip(current.nip) || current.tanggalLahir || '-',
        bidangId: inferBidangFromText(current.jabatan || '', defaultBidang),
      });
    }
    current = null;
  };

  for (const line of lines) {
    const namaMatch = line.match(/^(?:\d+[.)]\s*)?N\s*a\s*m\s*a(?:\s+Pegawai)?\s*[:\-]\s*(.+)$/i);
    if (namaMatch) {
      flush();
      const parsed = parseNamaAndNipCombined(namaMatch[1]);
      current = { nama: parsed.nama, nip: parsed.nip || '-' };
      continue;
    }
    if (current) {
      const nipMatch = line.match(/^NIP\.?\s*[:\-]?\s*(.+)$/i);
      if (nipMatch) {
        current.nip = extractNip(nipMatch[1]) || nipMatch[1].trim();
        continue;
      }
      const pangkatMatch = line.match(/^Pangkat(?:\s*\/\s*Gol(?:ongan)?)?\s*[:\-]\s*(.+)$/i);
      if (pangkatMatch) {
        current.pangkat = pangkatMatch[1].trim();
        continue;
      }
      const jabMatch = line.match(/^Jabatan\s*[:\-]\s*(.+)$/i);
      if (jabMatch) {
        current.jabatan = jabMatch[1].trim();
        continue;
      }
      const tglMatch = line.match(/^Tanggal\s*Lahir\s*[:\-]\s*(.+)$/i);
      if (tglMatch) {
        current.tanggalLahir = tglMatch[1].trim();
        continue;
      }
    }
  }
  flush();

  if (results.length > 0) return results;

  // Pattern 2: Tab-separated or Semicolon/Pipe/Comma tabular lines
  const tabularRows = lines
    .map((line) => {
      if (line.includes('\t')) return line.split('\t');
      if (line.includes('|')) return line.split('|').filter((x) => x.trim() !== '');
      if (line.includes(';')) return line.split(';');
      if (line.split(',').length >= 3) return line.split(',');
      return [line];
    })
    .filter((r) => r.length >= 2);

  if (tabularRows.length > 0) {
    return parseMatrixRows(tabularRows, defaultBidang);
  }

  return [];
}

export async function parsePegawaiFromFile(
  file: File,
  defaultBidang: BidangId
): Promise<ParsedPegawaiRow[]> {
  const name = file.name.toLowerCase();

  // Excel or CSV (.xlsx, .xls, .csv)
  if (name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv')) {
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, { type: 'array' });
    const allRows: ParsedPegawaiRow[] = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      allRows.push(...parseMatrixRows(matrix, defaultBidang));
    }
    return deduplicateParsed(allRows);
  }

  // Word Document (.docx)
  if (name.endsWith('.docx')) {
    const buf = await file.arrayBuffer();
    // Try HTML tables first
    const htmlRes = await mammoth.convertToHtml({ arrayBuffer: buf });
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlRes.value, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    const fromTables: ParsedPegawaiRow[] = [];
    for (const tbl of tables) {
      const matrix = Array.from(tbl.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((td) => td.textContent?.trim() || '')
      );
      fromTables.push(...parseMatrixRows(matrix, defaultBidang));
    }
    if (fromTables.length > 0) return deduplicateParsed(fromTables);

    // Fallback to raw text key-value extraction (e.g., Surat Tugas .docx!)
    const rawRes = await mammoth.extractRawText({ arrayBuffer: buf });
    return deduplicateParsed(parsePegawaiFromText(rawRes.value, defaultBidang));
  }

  // Plain text / fallback
  const text = await file.text();
  return deduplicateParsed(parsePegawaiFromText(text, defaultBidang));
}

function deduplicateParsed(rows: ParsedPegawaiRow[]): ParsedPegawaiRow[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = r.nama.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function downloadPegawaiTemplateXlsx() {
  const sample = [
    ['No', 'Nama', 'NIP', 'Pangkat/Golongan', 'Jabatan', 'Tanggal Lahir', 'Bidang'],
    [
      1,
      'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
      '19971111 202102 1 001',
      'Penata Muda Tk. I (III/b)',
      'Kasubag Perencanaan dan Keuangan',
      '11 November 1997',
      'Sekretariat',
    ],
    [
      2,
      'AGUS KURNIAWAN, S.T',
      '19780809 200901 1 003',
      'Pembina (IV/a)',
      'Kepala Bidang Lalu Lintas',
      '09 Agustus 1978',
      'Bidang Lalu Lintas',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Pegawai');
  XLSX.writeFile(wb, 'Template_Pegawai_SITRANSISI.xlsx');
}
