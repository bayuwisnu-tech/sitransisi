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

  // Match Indonesian Rupiah amounts like "Rp. 3.243.000,00", "Rp3.243.000", "381.000,00", "Rp. 0,00"
  const amountRegex = /(?:Rp\.?\s*)?\d{1,3}(?:\.\d{3})*(?:,\d{2})?(?:\s*%)?$/i;
  for (let i = 0; i < 4; i++) {
    const m = working.match(amountRegex);
    if (!m) break;
    // Only strip if it actually looks like currency (has Rp, decimal comma, or thousand separator)
    const token = m[0];
    if (!/(?:Rp|\.\d{3}|,\d{2}|%)/i.test(token)) break;
    const candidate = parseRupiahValue(token);
    if (candidate > 0 && pagu === 0) pagu = candidate;
    working = cleanSpaces(working.slice(0, m.index));
  }

  working = working.replace(/[\s:]+$/, '').trim();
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
    s.includes('perencanaan') ||
    s.includes('penganggaran') ||
    s.includes('evaluasi kinerja')
  ) {
    return 'sekretariat';
  }
  return fallback;
};

const NOISE_LINE_RE =
  /^(formulir\s+(?:dpa|rka)|dokumen\s+pelaksanaan\s+anggaran|rencana\s+kerja\s+dan\s+anggaran|rincian\s+(?:anggaran\s+)?belanja|satuan\s+kerja\s+perangkat\s+daerah|rinci\s+perhitungan|sipd[\-\s]?ri|halaman\s+\d|kode\s+rekening|uraian|koefisien|satuan|harga|ppn|jumlah\s*:?|rencana\s+penarikan|triwulan|tim\s+anggaran|mengetahui|disahkan|pengguna\s+anggaran|kepala\s+dinas|nip\.|pemerintah(?:an)?\s+kab|kab\.\s*lampung|tahun\s+anggaran|sumber\s+dana|lokasi\s+kegiatan|waktu\s+pelaksanaan|kelompok\s+sasaran|indikator|tolok\s+ukur|target\s+kinerja|total\s+anggaran|grand\s+total|pembahasan|tanggal\s*:|catatan\s*:|data\s+kosong|dst\b)/i;

/**
 * Matches 6-level SIPD-RI leaf Belanja Kode Rekening:
 * - SIPD-RI 2025/2026/2027 (Permendagri 90/Kepmendagri): 5.1.02.01.001.00024 (3 digits + 5 digits)
 * - Older SIPD / Permendagri format:                     5.1.02.04.01.0001   (2 digits + 4 digits)
 * - Optional Sub Kegiatan prefix:                        2.15.01.2.06.09.5.1.02.04.01.0001
 */
const REKENING_LEAF_RE =
  /(?:(\d\s*\.\s*\d{2}\s*\.\s*\d{2}\s*\.\s*\d\s*\.\s*\d{2}\s*\.\s*\d{2,4})\s*\.\s*)?(5\s*\.\s*[1234]\s*\.\s*\d{2}\s*\.\s*\d{2}\s*\.\s*\d{2,3}\s*\.\s*\d{4,5})\b/;

// Matches higher-level SIPD rekening (level 1-5, e.g. 5, 5.1, 5.1.02, 5.1.02.01, 5.1.02.01.001)
const REKENING_PARENT_RE = /^5(?:\s*\.\s*\d{1,3}){0,4}\s+[A-Za-z]/;

// Matches full or partial SIPD-RI Sub Kegiatan code: e.g. "2.15.01.2.01.0001" OR ".01.2.01.0001"
const SUB_KEGIATAN_FULL_OR_PARTIAL_RE =
  /((?:\d\.\d{2})?\.\d{2}\.\d\.\d{2}\.\d{2,4}|\d\.\d{2}\.\d{2}\.\d\.\d{2}\.\d{2,4})/;

/**
 * Reconstruct visual lines from PDF.js text items grouped by Y coordinate.
 */
async function extractLinesFromPdf(file: File): Promise<string[]> {
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buf),
    useSystemFonts: true,
  });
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
 * Core DPA/RKA SIPD-RI line parser (works for PDF extracted lines and pasted text).
 */
export function parseDpaFromLines(
  rawLines: string[],
  defaultBidangId: BidangId | 'all' = 'all'
): ParsedDpaRow[] {
  const lines = rawLines.map(cleanSpaces).filter(Boolean);
  const results: ParsedDpaRow[] = [];

  let bidangUrusanCode = ''; // e.g. "2.15" from "Bidang Urusan : 2.15 URUSAN PEMERINTAHAN BIDANG PERHUBUNGAN"
  let currentSubKegiatan = '';
  let currentKodeSubKegiatan = '';
  let currentBidang: BidangId | 'all' = defaultBidangId;

  interface ActiveItem {
    kodeRekening: string;
    jenisBelanja: string;
    minusNotes: string[]; // [ - ] Sub Rincian / Keterangan spesifik
    hashNotes: string[];  // [ # ] Kelompok Belanja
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
    const uniqueMinus = Array.from(
      new Set(active.minusNotes.map((n) => cleanSpaces(n)).filter(Boolean))
    );
    const uniqueHash = Array.from(
      new Set(active.hashNotes.map((n) => cleanSpaces(n)).filter(Boolean))
    );

    // Prioritize [ - ] (exact SIPD-RI sub-rincian), fallback to [ # ], then jenisBelanja
    let uraian = jenis;
    if (uniqueMinus.length > 0) {
      uraian = uniqueMinus.slice(0, 4).join(', ');
    } else if (uniqueHash.length > 0) {
      uraian = uniqueHash.slice(0, 3).join(', ');
    }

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

    // 0. Capture Bidang Urusan code (e.g. "Bidang Urusan : 2.15 URUSAN PEMERINTAHAN...")
    const bidangUrusanM = line.match(/^Bidang\s+Urusan\s*[:\-]?\s*(\d\.\d{2})\b/i);
    if (bidangUrusanM) {
      bidangUrusanCode = bidangUrusanM[1];
      continue;
    }

    // 1. Detect Sub Kegiatan context (including SIPD-RI ".01.2.01.0001 ...")
    const subKegMatch = line.match(/^Sub\s*Kegiatan\s*[:\-]\s*(.*)$/i);
    if (subKegMatch) {
      let rest = cleanSpaces(subKegMatch[1]);
      if (!rest && i + 1 < lines.length) {
        rest = cleanSpaces(lines[i + 1]);
      }
      const codeM = rest.match(SUB_KEGIATAN_FULL_OR_PARTIAL_RE);
      if (codeM) {
        let code = normalizeKodeRekening(codeM[1]);
        if (code.startsWith('.') && bidangUrusanCode) {
          code = `${bidangUrusanCode}${code}`;
        }
        currentKodeSubKegiatan = code;
        const label = cleanSpaces(
          rest.slice((codeM.index || 0) + codeM[0].length).replace(/^[:\-\s]+/, '')
        );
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

    // Catch standalone Sub Kegiatan line like "2.15.01.2.06.09 Penyelenggaraan ..."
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

    // 2. Detect 6-level Belanja Rekening (leaf account: 5.1.02.01.001.00024 or 5.1.02.04.01.0001)
    const leafMatch = line.match(REKENING_LEAF_RE);
    if (leafMatch) {
      flushActive();

      const inlineSubCode = leafMatch[1] ? normalizeKodeRekening(leafMatch[1]) : '';
      const rawRek = normalizeKodeRekening(leafMatch[2]);
      // Keep exact Kode Rekening as printed in the SIPD-RI table (if inline prefix existed, keep it; otherwise pure 5.x...)
      const fullKode = inlineSubCode ? `${inlineSubCode}.${rawRek}` : rawRek;

      const afterCode = cleanSpaces(
        line.slice((leafMatch.index || 0) + leafMatch[0].length).replace(/^[:\-\s]+/, '')
      );
      const { text: jenisText, pagu } = stripTrailingAmounts(afterCode);

      active = {
        kodeRekening: fullKode,
        jenisBelanja: jenisText,
        minusNotes: [],
        hashNotes: [],
        subKegiatan: currentSubKegiatan,
        kodeSubKegiatan: inlineSubCode || currentKodeSubKegiatan,
        pagu,
        bidangId: currentBidang,
        // If pagu was already on this line, title is complete!
        awaitingTitleContinuation: pagu === 0,
      };
      continue;
    }

    // 3. Detect SIPD-RI `[ - ]` (Sub Rincian) and `[ # ]` (Kelompok) lines under active rekening
    if (active) {
      const minusMatch = line.match(/^\[\s*\-\s*\]\s*(.+)$/);
      if (minusMatch) {
        active.awaitingTitleContinuation = false;
        const { text: noteText, pagu: notePagu } = stripTrailingAmounts(minusMatch[1]);
        if (noteText && !/^sumber\s+dana/i.test(noteText)) {
          active.minusNotes.push(noteText);
        }
        if (active.pagu === 0 && notePagu > 0) {
          active.pagu = notePagu;
        }
        continue;
      }

      const hashMatch = line.match(/^\[\s*#\s*\]\s*(.+)$/);
      if (hashMatch) {
        active.awaitingTitleContinuation = false;
        const rawHash = hashMatch[1].replace(/Sumber\s+Dana\s*:.*$/i, '').trim();
        const { text: noteText, pagu: notePagu } = stripTrailingAmounts(rawHash);
        if (noteText && !/^sumber\s+dana/i.test(noteText)) {
          active.hashNotes.push(noteText);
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
        const looksLikeSpecOrDetail =
          /^(spesifikasi|koefisien|sumber\s+dana|keterangan|volume|\d+\s*(orang|kali|paket|buah|rim|unit|bulan|hari|jam|liter|set|lembar|ls|oh|ok|oj|ob|pack|botol))/i.test(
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

  // Deduplicate by (subKegiatan + kodeRekening) so multiple Kegiatan/Sub Kegiatan with the same rekening stay distinct
  const dedup = new Map<string, ParsedDpaRow>();
  for (const row of results) {
    const subKey = String(row.kodeSubKegiatan || row.subKegiatan || '')
      .toLowerCase()
      .replace(/\s+/g, '');
    const key = `${subKey}::${row.kodeRekening.toLowerCase()}`;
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
 * Parse DPA / RKA SIPD-RI from PDF File.
 */
export async function parseDpaFromPdf(
  file: File,
  defaultBidangId: BidangId | 'all' = 'all'
): Promise<ParsedDpaRow[]> {
  const lines = await extractLinesFromPdf(file);
  return parseDpaFromLines(lines, defaultBidangId);
}

/**
 * Parse DPA / RKA SIPD-RI from pasted text (supports SIPD copy-paste or tab-separated Excel rows).
 */
export function parseDpaFromText(
  text: string,
  defaultBidangId: BidangId | 'all' = 'all'
): ParsedDpaRow[] {
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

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

  return parseDpaFromLines(rawLines, defaultBidangId);
}

/**
 * Parse DPA / RKA SIPD-RI from Excel (.xlsx / .xls / .csv).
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
          (c, i) =>
            i !== jIdx &&
            (c.includes('uraian') || c.includes('rincian') || c.includes('keterangan'))
        );
        subKegCol = row.findIndex((c) => c.includes('sub kegiatan'));
        paguCol = row.findIndex(
          (c) => c.includes('pagu') || c.includes('jumlah') || c.includes('anggaran')
        );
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
        // Skip level 1-5 parent headers
        if (/^5(?:\.\d{1,3}){0,4}$/.test(normalizeKodeRekening(rawKode))) continue;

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
      const sheetLines = matrix
        .map((row) => cleanSpaces((row || []).map(cleanSpaces).filter(Boolean).join(' ')))
        .filter(Boolean);
      results.push(...parseDpaFromLines(sheetLines, defaultBidangId));
    }
  }

  const seen = new Map<string, ParsedDpaRow>();
  for (const r of results) {
    const subKey = String(r.kodeSubKegiatan || r.subKegiatan || '')
      .toLowerCase()
      .replace(/\s+/g, '');
    const key = `${subKey}::${r.kodeRekening.toLowerCase()}`;
    if (!seen.has(key)) seen.set(key, r);
  }
  return Array.from(seen.values());
}

/**
 * Unified file importer for PDF DPA/RKA SIPD-RI, Excel, CSV, and TXT.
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
  throw new Error(
    'Format file belum didukung. Gunakan PDF DPA/RKA SIPD-RI (.pdf), Excel (.xlsx/.xls/.csv), atau .txt'
  );
}

/**
 * Download ready-to-use Excel template matching SIPD-RI format.
 */
export function downloadDpaTemplateXlsx() {
  const rows = [
    {
      'Kode Rekening': '5.1.02.04.001.00001',
      'Jenis Belanja': 'Belanja Perjalanan Dinas Biasa',
      'Uraian Rincian': 'Perjalanan Dinas dalam rangka koordinasi Perencanaan ke Dinas Perhubungan Provinsi Lampung',
      'Sub Kegiatan': 'Penyusunan Dokumen Perencanaan Perangkat Daerah',
      Pagu: 760000,
      Bidang: 'Sekretariat',
    },
    {
      'Kode Rekening': '5.1.02.02.001.00071',
      'Jenis Belanja': 'Belanja Lembur',
      'Uraian Rincian': 'Belanja Lembur',
      'Sub Kegiatan': 'Penyusunan Dokumen Perencanaan Perangkat Daerah',
      Pagu: 5016000,
      Bidang: 'Sekretariat',
    },
    {
      'Kode Rekening': '5.1.02.01.001.00024',
      'Jenis Belanja': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor',
      'Uraian Rincian': 'Belanja Alat Tulis Kantor, Belanja Fotocopy dan Jilid',
      'Sub Kegiatan': 'Penyusunan Dokumen Perencanaan Perangkat Daerah',
      Pagu: 3243000,
      Bidang: 'Sekretariat',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [{ wch: 24 }, { wch: 44 }, { wch: 52 }, { wch: 44 }, { wch: 16 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'DPA_SIPD');
  XLSX.writeFile(wb, 'Template_DPA_SIPD_SIJALAN.xlsx');
}
