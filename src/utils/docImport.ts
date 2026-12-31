import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { BidangId } from '../types';
import { getTanggalLahirFromNip } from './format';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedPegawaiRow {
  nama: string;
  nip: string;
  pangkat: string;
  jabatan: string;
  tanggalLahir: string;
  bidangId: BidangId;
}

export const PANGKAT_GOLONGAN_GROUPS: { group: string; items: string[] }[] = [
  {
    group: 'PPPK',
    items: [
      'PPPK',
      'PPPK Golongan IX',
      'PPPK Golongan VII',
      'PPPK Golongan V',
      'PPPK Paruh Waktu',
    ],
  },
  {
    group: 'Golongan IV (Pembina)',
    items: [
      'Pembina Utama (IV/e)',
      'Pembina Utama Madya (IV/d)',
      'Pembina Utama Muda (IV/c)',
      'Pembina Tk. I (IV/b)',
      'Pembina (IV/a)',
    ],
  },
  {
    group: 'Golongan III (Penata)',
    items: [
      'Penata Tk. I (III/d)',
      'Penata (III/c)',
      'Penata Muda Tk. I (III/b)',
      'Penata Muda (III/a)',
    ],
  },
  {
    group: 'Golongan II (Pengatur)',
    items: [
      'Pengatur Tk. I (II/d)',
      'Pengatur (II/c)',
      'Pengatur Muda Tk. I (II/b)',
      'Pengatur Muda (II/a)',
    ],
  },
  {
    group: 'Golongan I (Juru)',
    items: [
      'Juru Tk. I (I/d)',
      'Juru (I/c)',
      'Juru Muda Tk. I (I/b)',
      'Juru Muda (I/a)',
    ],
  },
];

export const PANGKAT_GOLONGAN_OPTIONS: string[] = PANGKAT_GOLONGAN_GROUPS.flatMap(
  (g) => g.items
);

export function normalizePangkatOrPppk(raw?: string | null): string {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!s || /^[-–—]+$/.test(s) || /^n\/?a$/i.test(s) || s === '0') {
    return 'PPPK';
  }
  return s.replace(/\bTk\.I\b/g, 'Tk. I');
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
    const rawPangkat = [
      pangkatCell && !/^[-–—]+$/.test(pangkatCell) ? pangkatCell : '',
      golCell && !/^[-–—]+$/.test(golCell) && !pangkatCell.includes(golCell)
        ? `(${golCell.replace(/[()]/g, '')})`
        : '',
    ]
      .filter(Boolean)
      .join(' ')
      .trim();
    const pangkat = normalizePangkatOrPppk(rawPangkat);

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
        pangkat: normalizePangkatOrPppk(current.pangkat),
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

  // Pattern 3: NIP-anchored lines (common in DUK / Daftar Pegawai PDFs without delimiters)
  const PANGKAT_RE =
    /((?:Pembina\s+Utama(?:\s+(?:Madya|Muda))?|Pembina\s+Tk\.?\s*I|Pembina|Penata\s+Tk\.?\s*I|Penata\s+Muda\s+Tk\.?\s*I|Penata\s+Muda|Penata|Pengatur\s+Tk\.?\s*I|Pengatur\s+Muda\s+Tk\.?\s*I|Pengatur\s+Muda|Pengatur|Juru\s+Tk\.?\s*I|Juru\s+Muda\s+Tk\.?\s*I|Juru\s+Muda|Juru|PPPK(?:\s+Paruh\s+Waktu)?)(?:\s*\(?\s*(?:I{1,3}V?\/[a-e]|Gol\.?\s*[IVX]+|\d+)\s*\)?)?|\([IV]{1,3}\/[a-e]\)|\b(?:IV|III|II|I)\/[a-e]\b)/i;

  const nipAnchored: ParsedPegawaiRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nip = extractNip(line);
    if (!nip) continue;
    // Skip signature NIP lines (e.g. "NIP. 1976..." right under "Kepala Dinas" or "Bendahara")
    const prevLine = i > 0 ? lines[i - 1] : '';
    if (/^(kepala\s+dinas|sekretaris\s+daerah|asisten|bupati|bendahara|mengetahui|disahkan)/i.test(prevLine)) {
      continue;
    }

    const strippedNip = line
      .replace(/(?:NIP\.?\s*:?\s*)?(\d{8}\s?\d{6}\s?\d\s?\d{3}|\d{18})/i, ' |NIP| ')
      .trim();
    const parts = strippedNip.split('|NIP|').map((s) => s.trim());
    let beforeNip = (parts[0] || '').replace(/^\d+[.)]?\s*/, '').trim();
    let afterNip = (parts[1] || '').trim();

    // If NIP was on its own line below the name, pull name from previous line
    if ((!beforeNip || /^nip\.?$/i.test(beforeNip)) && prevLine && !extractNip(prevLine)) {
      const candidatePrev = prevLine.replace(/^\d+[.)]?\s*/, '').trim();
      if (candidatePrev.length >= 3 && !/^(no\b|nama\b|daftar\b|pemerintah\b|dinas\b)/i.test(candidatePrev)) {
        beforeNip = candidatePrev;
      }
    }

    if (!beforeNip || beforeNip.length < 2) continue;

    // Extract pangkat from afterNip (or next line if afterNip is empty)
    let detailStr = afterNip;
    if (!detailStr && i + 1 < lines.length && !extractNip(lines[i + 1])) {
      detailStr = lines[i + 1];
    }

    let pangkat = 'PPPK';
    let jabatan = detailStr;
    const pMatch = detailStr.match(PANGKAT_RE);
    if (pMatch) {
      pangkat = normalizePangkatOrPppk(pMatch[0]);
      jabatan = cleanCell(detailStr.replace(pMatch[0], ' ').replace(/^[\s\-–•,;/]+|[\s\-–•,;/]+$/g, ''));
    }
    if (!jabatan) jabatan = 'Pelaksana';

    nipAnchored.push({
      nama: beforeNip.replace(/[\s,;\-]+$/, '').trim(),
      nip,
      pangkat,
      jabatan,
      tanggalLahir: getTanggalLahirFromNip(nip) || '-',
      bidangId: inferBidangFromText(jabatan, defaultBidang),
    });
  }

  if (nipAnchored.length > 0) return nipAnchored;

  return [];
}

async function parsePegawaiFromPdf(file: File, defaultBidang: BidangId): Promise<ParsedPegawaiRow[]> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(buf),
    useSystemFonts: true,
  }).promise;

  const visualLines: string[] = [];
  const columnMatrix: string[][] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    type Span = { str: string; x: number; y: number; width: number };
    const spans: Span[] = [];
    for (const item of textContent.items as any[]) {
      const str = typeof item?.str === 'string' ? item.str : '';
      if (!str.trim()) continue;
      const x = Array.isArray(item.transform) ? Number(item.transform[4]) || 0 : 0;
      const y = Array.isArray(item.transform) ? Number(item.transform[5]) || 0 : 0;
      const width = Number(item.width) || str.length * 4.5;
      spans.push({ str, x, y, width });
    }

    spans.sort((a, b) => (Math.abs(b.y - a.y) > 3.5 ? b.y - a.y : a.x - b.x));

    const rows: { y: number; spans: Span[] }[] = [];
    for (const sp of spans) {
      const existing = rows.find((r) => Math.abs(r.y - sp.y) <= 3.5);
      if (existing) existing.spans.push(sp);
      else rows.push({ y: sp.y, spans: [sp] });
    }

    for (const row of rows) {
      row.spans.sort((a, b) => a.x - b.x);
      const lineStr = cleanCell(row.spans.map((s) => s.str).join(' '));
      if (lineStr) visualLines.push(lineStr);

      // Reconstruct visual table cells using horizontal gap > 14pt
      const cells: string[] = [];
      let curCell = '';
      let prevRight = -1;
      for (const sp of row.spans) {
        if (prevRight >= 0 && sp.x - prevRight > 14) {
          if (curCell.trim()) cells.push(curCell.trim());
          curCell = sp.str;
        } else {
          curCell = curCell ? `${curCell} ${sp.str}` : sp.str;
        }
        prevRight = sp.x + sp.width;
      }
      if (curCell.trim()) cells.push(curCell.trim());
      if (cells.length >= 2) columnMatrix.push(cells);
    }
  }

  // 1. Try key-value Surat Tugas / structured text blocks first
  const joinedText = visualLines.join('\n');
  const fromKeyValue = parsePegawaiFromText(joinedText, defaultBidang);
  if (fromKeyValue.length > 0 && visualLines.some((l) => /^N\s*a\s*m\s*a\s*[:\-]/i.test(l))) {
    return deduplicateParsed(fromKeyValue);
  }

  // 2. Try column-reconstructed PDF table (e.g. DUK PDF / Daftar Pegawai PDF)
  if (columnMatrix.length >= 2) {
    const hasHeader = columnMatrix.slice(0, 15).some((row) =>
      row.some((c) => /\bnama\b/i.test(c)) &&
      row.some((c) => /\b(nip|pangkat|gol|jabatan)\b/i.test(c))
    );
    if (hasHeader) {
      const fromTable = parseMatrixRows(columnMatrix, defaultBidang);
      if (fromTable.length > 0) return deduplicateParsed(fromTable);
    }
  }

  // 3. Fallback to NIP-anchored / tabular text parser
  return deduplicateParsed(fromKeyValue);
}

export async function parsePegawaiFromFile(
  file: File,
  defaultBidang: BidangId
): Promise<ParsedPegawaiRow[]> {
  const name = file.name.toLowerCase();

  // PDF (.pdf)
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePegawaiFromPdf(file, defaultBidang);
  }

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
