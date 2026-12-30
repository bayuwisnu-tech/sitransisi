import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as XLSX from 'xlsx';
import type { BidangId, DpaBelanjaItem } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type ParsedDpaRow = Omit<DpaBelanjaItem, 'id'>;

const cleanSpaces = (v: unknown) =>
  String(v ?? '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeKodeRekening = (raw: string) =>
  raw.replace(/\s*\.\s*/g, '.').replace(/\s+/g, '').trim();

const parseRupiahValue = (raw: string): number => {
  if (!raw) return 0;
  // Strip currency prefix and decimals (,00)
  const cleaned = raw
    .replace(/Rp\.?/gi, '')
    .replace(/,\d{1,2}\b/g, '')
    .replace(/[^\d]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};

const stripTrailingAmounts = (text: string): { text: string; pagu: number } => {
  let working = cleanSpaces(text);
  let pagu = 0;

  // Extract Rupiah amount(s) at the end of line (e.g. "Rp12.500.000,00" or "12.500.000,00" or "Rp 12.500.000")
  const amountRegex = /(?:Rp\.?\s*)?\d{1,3}(?:\.\d{3})+(?:,\d{2})?(?:\s*%?)?$/i;
  // Sometimes DPA has multiple numeric columns at the end (Sebelum, Sesudah, Bertambah/Berkurang)
  for (let i = 0; i < 4; i++) {
    const m = working.match(amountRegex);
    if (!m) break;
    const candidate = parseRupiahValue(m[0]);
    if (candidate > 0 && pagu === 0) pagu = candidate;
    working = cleanSpaces(working.slice(0, m.index));
  }

  // Remove stray trailing "Rp" or punctuation
  working = working.replace(/[\s\-:]+$/, '').trim();
  return { text: working, pagu };
};

const detectBidangFromText = (text: string, fallback: BidangId | 'all'): BidangId | 'all' => {
  const s = text.toLowerCase();
  if (s.includes('lalu lintas') || s.includes('rekayasa') || s.includes('perlengkapan jalan')) {
    return 'lalulintas';
  }
  if (s.includes('angkutan') || s.includes('trayek') || s.includes('uji kir') || s.includes('pengujian')) {
    return 'angkutan';
  }
  if (s.includes('terminal') || s.includes('sarana') || s.includes('prasarana') || s.includes('tspk') || s.includes('parkir')) {
    return 'tspk';
  }
  if (
    s.includes('sekretariat') ||
    s.includes('administrasi umum') ||
    s.includes('keuangan') ||
    s.includes('kepegawaian') ||
    s.includes('perencanaan')
  ) {
    return 'sekretariat';
  }
  return fallback;
};

const NOISE_LINE_RE =
  /^(formulir\s+dpa|dokumen\s+pelaksanaan\s+anggaran|rincian\s+belanja|halaman\s+\d|kode\s+rekening|uraian|koefisien|satuan|harga|ppn|jumlah|rencana\s+penarikan|triwulan|tim\s+anggaran|mengetahui|disahkan|pengguna\s+anggaran|kepala\s+dinas|nip\.|pemerintah\s+kabupaten|tahun\s+anggaran|sumber\s+dana|lokasi\s+kegiatan|waktu\s+pelaksanaan|kelompok\s+sasaran|indikator|tolok\s+ukur|target\s+kinerja|total\s+anggaran|jumlah\s+anggaran\s+sub\s+kegiatan|grand\s+total)/i;

// Matches 6-level SIPD belanja rekening: e.g. 5.1.02.04.01.0001 or 5.2.02.05.01.0005 (with optional Sub Kegiatan prefix)
const REKENING_LEAF_RE =
  /(?:(\d\s*\.\s*\d{2}\s*\.\s*\d{2}\s*\.\s*\d\s*\.\s*\d{2}\s*\.\s*\d{2,4})\s*\.\s*)?(5\s*\.\s*[1234]\s*\.\s*\d{2}\s*\.\s*\d{2}\s*\.\s*\d{2}\s*\.\s*\d{4})\b/;

// Matches higher-level SIPD rekening (level 1-5) so we know a continuation ended
const REKENING_PARENT_RE = /^5(?:\s*\.\s*\d{1,2}){0,4}\s+[A-Za-z]/;

// Matches Sub Kegiatan code like 2.15.01.2.06.09 or 2.15.02.2.01.0001
const SUB_KEGIATAN_CODE_RE =
  /\b(\d\.\d{2}\.\d{2}\.\d\.\d{2}\.\d{2,4})\b/;

/**
 * Reconstruct visual lines from PDF.js text items grouped by Y coordinate.
 */
async function extractLinesFromPdf(file: File): Promise<string[]> {
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  const pdf = await loadingTask.promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    type Span = { str: string; x: number; y: number };
    const spans: Span[] = [];

    for (const item of textContent.items as any[]) {
      const str = typeof item?.str === 'string' ? item.str : '';
      if (!str.trim()) continue;
      const x = Array.isArray(item.transform) ? Number(item.transform[4]) || 0 : 0;
      const y = Array.isArray(item.transform) ? Number(item.transform[5]) || 0 : 0;
      spans.push({ str, x, y });
    }

    // Sort top-to-bottom (higher Y first in PDF space), then left-to-right
    spans.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    const rows: { y: number; spans: Span[] }[] = [];
    for (const sp of spans) {
      const existing = rows.find((r) => Math.abs(r.y - sp.y) <= 3.5);
      if (existing) {
        existing.spans.push(sp);
      } else {
        rows.push({ y: sp.y, spans: [sp] });
      }
    }

    for (const row of rows) {
      row.spans.sort((a, b) => a.x - b.x);
      const lineText = cleanSpaces(row.spans.map((s) => s.str).join(' '));
      if (lineText) allLines.push(lineText);
    }
  }

  return allLines;
}

/**
 * Core DPA SIPD line parser (works for PDF extracted lines and pasted text).
 */
export function parseDpaFromLines(
  rawLines: string[],
  defaultBidangId: BidangId | 'all' = 'all'
): ParsedDpaRow[] {
  const lines = rawLines.map(cleanSpaces).filter(Boolean);
  const results: ParsedDpaRow[] = [];

  let currentSubKegiatan = '';
  let currentKodeSubKegiatan = '';
  let currentBidang: BidangId | 'all' = defaultBidangId;

  interface ActiveItem {
    kodeRekening: string;
    jenisBelanja: string;
    kelompokNotes: string[];
    subKegiatan: string;
    kodeSubKegiatan: string;
    pagu: number;
    bidangId: BidangId | 'all';
    awaitingTitleContinuation: boolean;
  }

  let active: ActiveItem | null = null;

  const flushActive = () => {
    if (!active) return;
    const jenis = cleanSpaces(active.jenisBelanja) || `Belanja ${active.kodeRekening}`;
    const uniqueNotes = Array.from(
      new Set(active.kelompokNotes.map((n) => cleanSpaces(n)).filter(Boolean))
    );
    const uraian =
      uniqueNotes.length > 0
        ? uniqueNotes.slice(0, 3).join('; ')
        : jenis;

    results.push({
      kodeRekening: active.kodeRekening,
      jenisBelanja: jenis,
      uraianRincian: uraian,
      subKegiatan: active.subKegiatan,
      kodeSubKegiatan: active.kodeSubKegiatan,
      pagu: active.pagu,
      bidangId: active.bidangId,
    });
    active = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Detect Sub Kegiatan context
    const subKegMatch = line.match(/^Sub\s*Kegiatan\s*[:\-]?\s*(.*)$/i);
    if (subKegMatch) {
      let rest = cleanSpaces(subKegMatch[1]);
      if (!rest && i + 1 < lines.length) {
        rest = cleanSpaces(lines[i + 1]);
      }
      const codeM = rest.match(SUB_KEGIATAN_CODE_RE);
      if (codeM) {
        currentKodeSubKegiatan = normalizeKodeRekening(codeM[1]);
        const label = cleanSpaces(rest.slice((codeM.index || 0) + codeM[0].length).replace(/^[:\-\s]+/, ''));
        if (label) currentSubKegiatan = label;
      } else if (rest) {
        currentSubKegiatan = rest;
      }
      currentBidang =
        defaultBidangId === 'all'
          ? detectBidangFromText(currentSubKegiatan, 'all')
          : defaultBidangId;
      continue;
    }

    // Also catch standalone Sub Kegiatan line like "2.15.01.2.06.09 Penyelenggaraan ..."
    if (!REKENING_LEAF_RE.test(line)) {
      const standaloneSub = line.match(/^(\d\.\d{2}\.\d{2}\.\d\.\d{2}\.\d{2,4})\s+([A-Za-z].{8,})$/);
      if (standaloneSub && !/^5\./.test(standaloneSub[1])) {
        currentKodeSubKegiatan = normalizeKodeRekening(standaloneSub[1]);
        const { text: cleanedSub } = stripTrailingAmounts(standaloneSub[2]);
        if (cleanedSub.length > 6) {
          currentSubKegiatan = cleanedSub;
          currentBidang =
            defaultBidangId === 'all'
              ? detectBidangFromText(currentSubKegiatan, 'all')
              : defaultBidangId;
        }
        continue;
      }
    }

    // 2. Detect 6-level Belanja Rekening (leaf account)
    const leafMatch = line.match(REKENING_LEAF_RE);
    if (leafMatch) {
      flushActive();

      const inlineSubCode = leafMatch[1] ? normalizeKodeRekening(leafMatch[1]) : '';
      const rawRek = normalizeKodeRekening(leafMatch[2]);
      const prefixSub = inlineSubCode || currentKodeSubKegiatan;
      const fullKode = prefixSub ? `${prefixSub}.${rawRek}` : rawRek;

      const afterCode = cleanSpaces(
        line.slice((leafMatch.index || 0) + leafMatch[0].length).replace(/^[:\-\s]+/, '')
      );
      const { text: jenisText, pagu } = stripTrailingAmounts(afterCode);

      active = {
        kodeRekening: fullKode,
        jenisBelanja: jenisText,
        kelompokNotes: [],
        subKegiatan: currentSubKegiatan,
        kodeSubKegiatan: prefixSub,
        pagu,
        bidangId: currentBidang,
        awaitingTitleContinuation: true,
      };
      continue;
    }

    // 3. Detect SIPD Kelompok `[ # ]` or Keterangan `[ - ]` lines under active rekening
    if (active) {
      const kelompokMatch = line.match(/^\[\s*[#\-]\s*\]\s*(.+)$/);
      if (kelompokMatch) {
        active.awaitingTitleContinuation = false;
        const { text: noteText, pagu: notePagu } = stripTrailingAmounts(kelompokMatch[1]);
        if (noteText && !/^sumber\s+dana/i.test(noteText)) {
          active.kelompokNotes.push(noteText);
        }
        if (active.pagu === 0 && notePagu > 0) {
          active.pagu = notePagu;
        }
        continue;
      }

      // Stop continuation on parent rekening headers or page/table noise
      if (REKENING_PARENT_RE.test(line) || NOISE_LINE_RE.test(line)) {
        active.awaitingTitleContinuation = false;
        continue;
      }

      // If previous leaf rekening wrapped its title onto the next line
      if (active.awaitingTitleContinuation) {
        // Ignore pure numbers, specifications, or coefficient lines (e.g. "Spesifikasi :", "12 Orang / Hari")
        const looksLikeSpecOrDetail =
          /^(spesifikasi|koefisien|sumber\s+dana|keterangan|volume|\d+\s*(orang|kali|paket|buah|rim|unit|bulan|hari|jam|liter|set|lembar|ls|oh|ok|oj|ob))/i.test(
            line
          ) || /^[\d.,\sRp%\/\-]+$/i.test(line);

        if (looksLikeSpecOrDetail) {
          active.awaitingTitleContinuation = false;
        } else if (line.length <= 120) {
          const { text: contText, pagu: contPagu } = stripTrailingAmounts(line);
          if (contText) {
            active.jenisBelanja = cleanSpaces(`${active.jenisBelanja} ${contText}`);
          }
          if (active.pagu === 0 && contPagu > 0) {
            active.pagu = contPagu;
          }
          if (contPagu > 0) {
            active.awaitingTitleContinuation = false;
          }
        } else {
          active.awaitingTitleContinuation = false;
        }
      }
    }
  }

  flushActive();

  // Deduplicate by kodeRekening (keep richest uraian & highest pagu)
  const dedup = new Map<string, ParsedDpaRow>();
  for (const row of results) {
    const key = row.kodeRekening.toLowerCase();
    const prev = dedup.get(key);
    if (!prev) {
      dedup.set(key, row);
    } else {
      const mergedUraian =
        row.uraianRincian.length > prev.uraianRincian.length
          ? row.uraianRincian
          : prev.uraianRincian;
      dedup.set(key, {
        ...prev,
        jenisBelanja:
          row.jenisBelanja.length > prev.jenisBelanja.length
            ? row.jenisBelanja
            : prev.jenisBelanja,
        uraianRincian: mergedUraian,
        subKegiatan: prev.subKegiatan || row.subKegiatan,
        kodeSubKegiatan: prev.kodeSubKegiatan || row.kodeSubKegiatan,
        pagu: Math.max(prev.pagu || 0, row.pagu || 0),
      });
    }
  }

  return Array.from(dedup.values());
}

/**
 * Parse DPA SIPD from PDF File.
 */
export async function parseDpaFromPdf(
  file: File,
  defaultBidangId: BidangId | 'all' = 'all'
): Promise<ParsedDpaRow[]> {
  const lines = await extractLinesFromPdf(file);
  return parseDpaFromLines(lines, defaultBidangId);
}

/**
 * Parse DPA SIPD from pasted text (supports SIPD copy-paste or tab-separated Excel rows).
 */
export function parseDpaFromText(
  text: string,
  defaultBidangId: BidangId | 'all' = 'all'
): ParsedDpaRow[] {
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // First try tab-separated format: Kode Rekening \t Jenis Belanja \t Uraian \t Sub Kegiatan \t Pagu
  const tsvRows: ParsedDpaRow[] = [];
  for (const line of rawLines) {
    const cols = line.split('\t').map(cleanSpaces);
    if (cols.length >= 2 && REKENING_LEAF_RE.test(cols[0])) {
      const kode = normalizeKodeRekening(cols[0]);
      const jenis = cols[1] || '';
      const uraian = cols[2] || jenis;
      const subKeg = cols[3] || '';
      const pagu = cols[4] ? parseRupiahValue(cols[4]) : 0;
      if (kode && jenis) {
        tsvRows.push({
          kodeRekening: kode,
          jenisBelanja: jenis,
          uraianRincian: uraian,
          subKegiatan: subKeg,
          pagu,
          bidangId: defaultBidangId,
        });
      }
    }
  }
  if (tsvRows.length > 0) return tsvRows;

  // Otherwise run the full SIPD DPA line parser
  return parseDpaFromLines(rawLines, defaultBidangId);
}

/**
 * Parse DPA SIPD from Excel (.xlsx / .xls / .csv).
 */
export async function parseDpaFromExcel(
  file: File,
  defaultBidangId: BidangId | 'all' = 'all'
): Promise<ParsedDpaRow[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const results: ParsedDpaRow[] = [];

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
    if (!matrix.length) continue;

    // Try structured header detection first
    let headerIdx = -1;
    let kodeCol = -1;
    let jenisCol = -1;
    let uraianCol = -1;
    let subKegCol = -1;
    let paguCol = -1;
    let bidangCol = -1;

    for (let r = 0; r < Math.min(matrix.length, 25); r++) {
      const row = (matrix[r] || []).map((c) => cleanSpaces(c).toLowerCase());
      const kIdx = row.findIndex((c) => c.includes('kode') && c.includes('rekening'));
      const jIdx = row.findIndex(
        (c) =>
          c.includes('jenis belanja') ||
          c === 'belanja' ||
          c.includes('nama rekening') ||
          c === 'uraian'
      );
      if (kIdx >= 0 && jIdx >= 0) {
        headerIdx = r;
        kodeCol = kIdx;
        jenisCol = jIdx;
        uraianCol = row.findIndex(
          (c, i) => i !== jIdx && (c.includes('uraian') || c.includes('rincian') || c.includes('keterangan'))
        );
        subKegCol = row.findIndex((c) => c.includes('sub kegiatan'));
        paguCol = row.findIndex((c) => c.includes('pagu') || c.includes('jumlah') || c.includes('anggaran'));
        bidangCol = row.findIndex((c) => c.includes('bidang'));
        break;
      }
    }

    if (headerIdx >= 0) {
      for (let r = headerIdx + 1; r < matrix.length; r++) {
        const row = matrix[r] || [];
        const rawKode = cleanSpaces(row[kodeCol]);
        const jenis = cleanSpaces(row[jenisCol]);
        if (!rawKode || !jenis) continue;
        // Skip parent headers if only 5 or 5.1 unless it's a leaf 6-level rekening
        if (/^5(?:\.\d{1,2}){0,4}$/.test(normalizeKodeRekening(rawKode))) continue;

        const uraian = uraianCol >= 0 ? cleanSpaces(row[uraianCol]) || jenis : jenis;
        const subKegiatan = subKegCol >= 0 ? cleanSpaces(row[subKegCol]) : '';
        const pagu = paguCol >= 0 ? parseRupiahValue(String(row[paguCol] ?? '')) : 0;
        const rawBidang = bidangCol >= 0 ? cleanSpaces(row[bidangCol]) : '';

        results.push({
          kodeRekening: normalizeKodeRekening(rawKode),
          jenisBelanja: jenis,
          uraianRincian: uraian,
          subKegiatan,
          pagu,
          bidangId: rawBidang
            ? detectBidangFromText(rawBidang, defaultBidangId)
            : detectBidangFromText(subKegiatan, defaultBidangId),
        });
      }
    } else {
      // Fallback: join each row as line and pass through SIPD parser
      const sheetLines = matrix
        .map((row) => cleanSpaces((row || []).map(cleanSpaces).filter(Boolean).join(' ')))
        .filter(Boolean);
      results.push(...parseDpaFromLines(sheetLines, defaultBidangId));
    }
  }

  // Deduplicate by kodeRekening
  const seen = new Map<string, ParsedDpaRow>();
  for (const r of results) {
    const key = r.kodeRekening.toLowerCase();
    if (!seen.has(key)) seen.set(key, r);
  }
  return Array.from(seen.values());
}

/**
 * Unified file importer for PDF DPA SIPD, Excel, CSV, and TXT.
 */
export async function parseDpaFromFile(
  file: File,
  defaultBidangId: BidangId | 'all' = 'all'
): Promise<ParsedDpaRow[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return parseDpaFromPdf(file, defaultBidangId);
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    return parseDpaFromExcel(file, defaultBidangId);
  }
  if (lower.endsWith('.txt')) {
    const txt = await file.text();
    return parseDpaFromText(txt, defaultBidangId);
  }
  throw new Error('Format file belum didukung. Gunakan PDF DPA SIPD (.pdf), Excel (.xlsx/.xls/.csv), atau .txt');
}

/**
 * Download ready-to-use Excel template for DPA SIPD Belanja master data.
 */
export function downloadDpaTemplateXlsx() {
  const rows = [
    {
      'Kode Rekening': '2.15.01.2.06.09.5.1.02.04.01.0001',
      'Jenis Belanja': 'Belanja Perjalanan Dinas Biasa (SPPD)',
      'Uraian Rincian': 'Belanja Perjalanan Dinas Biasa / Luar Daerah (SPPD)',
      'Sub Kegiatan': 'Penyelenggaraan Rapat Koordinasi dan Konsultasi SKPD',
      Pagu: 120000000,
      Bidang: 'Semua Bidang',
    },
    {
      'Kode Rekening': '2.15.01.2.06.09.5.1.02.02.01.0071',
      'Jenis Belanja': 'Belanja Lembur',
      'Uraian Rincian': 'Belanja Uang Lembur dan Uang Makan Lembur ASN',
      'Sub Kegiatan': 'Administrasi Umum Perangkat Daerah',
      Pagu: 45000000,
      Bidang: 'Semua Bidang',
    },
    {
      'Kode Rekening': '2.15.01.2.06.09.5.1.02.01.01.0024',
      'Jenis Belanja': 'Belanja Alat Tulis Kantor (ATK)',
      'Uraian Rincian': 'Belanja Alat/Bahan untuk Kegiatan Kantor - Alat Tulis Kantor',
      'Sub Kegiatan': 'Penyediaan Peralatan dan Perlengkapan Kantor',
      Pagu: 25000000,
      Bidang: 'Semua Bidang',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [{ wch: 36 }, { wch: 34 }, { wch: 46 }, { wch: 40 }, { wch: 16 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'DPA_SIPD');
  XLSX.writeFile(wb, 'Template_DPA_SIPD_SIJALAN.xlsx');
}
