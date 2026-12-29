import type {
  LemburHariItem,
  LemburPegawaiItem,
  LemburRecord,
  NotaDinasRecord,
  Pegawai,
  RincianBiaya,
  SpjRecord,
} from '../types';

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = [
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

function parseDateLocal(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function getNamaHari(dateStr: string): string {
  const d = parseDateLocal(dateStr);
  if (!d) return '-';
  return HARI_ID[d.getDay()];
}

export function formatTanggalID(dateStr: string): string {
  const d = parseDateLocal(dateStr);
  if (!d) return '-';
  return `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatHariTanggalID(dateStr: string): string {
  const d = parseDateLocal(dateStr);
  if (!d) return '-';
  return `${HARI_ID[d.getDay()]}, ${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatRentangHari(tglBerangkat: string, tglKembali: string): string {
  if (!tglBerangkat) return '-';
  if (!tglKembali || tglBerangkat === tglKembali) {
    return getNamaHari(tglBerangkat);
  }
  return `${getNamaHari(tglBerangkat)} s.d. ${getNamaHari(tglKembali)}`;
}

export function formatRentangTanggal(tglBerangkat: string, tglKembali: string): string {
  if (!tglBerangkat) return '-';
  if (!tglKembali || tglBerangkat === tglKembali) {
    return formatTanggalID(tglBerangkat);
  }
  return `${formatTanggalID(tglBerangkat)} s.d. ${formatTanggalID(tglKembali)}`;
}

export function hitungLamaHari(tglBerangkat: string, tglKembali: string): number {
  const start = parseDateLocal(tglBerangkat);
  const end = parseDateLocal(tglKembali || tglBerangkat);
  if (!start || !end) return 1;
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function formatRupiah(nominal: number): string {
  const val = Math.round(Number(nominal) || 0);
  return 'Rp ' + val.toLocaleString('id-ID');
}

export function formatAngka(nominal: number): string {
  const val = Math.round(Number(nominal) || 0);
  return val.toLocaleString('id-ID');
}

function terbilangCore(n: number): string {
  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];
  if (n < 12) return satuan[n];
  if (n < 20) return `${terbilangCore(n - 10)} Belas`;
  if (n < 100) return `${terbilangCore(Math.floor(n / 10))} Puluh ${terbilangCore(n % 10)}`.trim();
  if (n < 200) return `Seratus ${terbilangCore(n - 100)}`.trim();
  if (n < 1000) return `${terbilangCore(Math.floor(n / 100))} Ratus ${terbilangCore(n % 100)}`.trim();
  if (n < 2000) return `Seribu ${terbilangCore(n - 1000)}`.trim();
  if (n < 1_000_000)
    return `${terbilangCore(Math.floor(n / 1000))} Ribu ${terbilangCore(n % 1000)}`.trim();
  if (n < 1_000_000_000)
    return `${terbilangCore(Math.floor(n / 1_000_000))} Juta ${terbilangCore(n % 1_000_000)}`.trim();
  if (n < 1_000_000_000_000)
    return `${terbilangCore(Math.floor(n / 1_000_000_000))} Miliar ${terbilangCore(n % 1_000_000_000)}`.trim();
  return String(n);
}

export function terbilangAngka(nominal: number): string {
  const val = Math.max(0, Math.round(Number(nominal) || 0));
  if (val === 0) return 'Nol';
  return terbilangCore(val).replace(/\s+/g, ' ').trim();
}

export function terbilangRupiah(nominal: number): string {
  const val = Math.max(0, Math.round(Number(nominal) || 0));
  if (val === 0) return 'Nol Rupiah';
  return `${terbilangCore(val).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export interface TotalBiayaBreakdown {
  jumlahPegawai: number;
  jumlahHari: number;
  totalUangHarian: number;
  totalTransport: number;
  totalPenginapan: number;
  totalRepresentasi: number;
  grandTotal: number;
  totalPengeluaranRiil: number;
}

export function hitungTotalBiaya(spj: Pick<SpjRecord, 'pegawai' | 'rincianBiaya' | 'tanggalBerangkat' | 'tanggalKembali'>): TotalBiayaBreakdown {
  const jumlahPegawai = Math.max(1, spj.pegawai?.length || 1);
  const rb: RincianBiaya = spj.rincianBiaya || {
    uangHarianPerOrang: 0,
    jumlahHari: hitungLamaHari(spj.tanggalBerangkat, spj.tanggalKembali),
    transportTotal: 0,
    penginapanPerMalam: 0,
    jumlahMalam: 0,
    representasi: 0,
    pengeluaranRiil: [],
  };
  const jumlahHari = Math.max(1, Number(rb.jumlahHari) || hitungLamaHari(spj.tanggalBerangkat, spj.tanggalKembali));
  const totalUangHarian = (Number(rb.uangHarianPerOrang) || 0) * jumlahHari * jumlahPegawai;
  const totalTransport = Number(rb.transportTotal) || 0;
  const totalPenginapan = (Number(rb.penginapanPerMalam) || 0) * (Number(rb.jumlahMalam) || 0) * jumlahPegawai;
  const totalRepresentasi = (Number(rb.representasi) || 0) * jumlahHari;
  const grandTotal = totalUangHarian + totalTransport + totalPenginapan + totalRepresentasi;
  const totalPengeluaranRiil = (rb.pengeluaranRiil || []).reduce(
    (sum, item) => sum + (Number(item.jumlah) || 0),
    0
  );
  return {
    jumlahPegawai,
    jumlahHari,
    totalUangHarian,
    totalTransport,
    totalPenginapan,
    totalRepresentasi,
    grandTotal,
    totalPengeluaranRiil,
  };
}

export function getTanggalLahirFromNip(nipRaw?: string): string {
  const digits = String(nipRaw || '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  const year = Number(digits.slice(0, 4));
  const month = Number(digits.slice(4, 6));
  const day = Number(digits.slice(6, 8));
  if (year < 1930 || year > 2020 || month < 1 || month > 12 || day < 1 || day > 31) {
    return '';
  }
  const dd = String(day).padStart(2, '0');
  return `${dd} ${BULAN_ID[month - 1]} ${year}`;
}

export function resolveTanggalLahir(pegawai: Pick<Pegawai, 'nip' | 'tanggalLahir'>): string {
  const fromNip = getTanggalLahirFromNip(pegawai.nip);
  if (fromNip) return fromNip;
  const manual = String(pegawai.tanggalLahir || '').trim();
  if (manual && manual !== '-') return manual;
  return '-';
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Skor tingkat jabatan struktural/fungsional ASN (lebih tinggi = pejabat lebih tinggi).
 * Pejabat struktural selalu diprioritaskan di atas fungsional & pelaksana.
 */
export function getJabatanScore(jabatanRaw?: string): number {
  const j = String(jabatanRaw || '').toLowerCase().trim();
  if (!j || j === '-') return 10;

  // Pejabat Struktural Tertinggi -> Terendah
  if (/\bkepala\s+dinas\b|\bkadis\b/.test(j)) return 100;
  if (/\bsekretaris\s+dinas\b|\bsekdis\b|\bsekretaris\b/.test(j) && !j.includes('staf')) return 90;
  if (/\bkepala\s+bidang\b|\bkabid\b/.test(j)) return 80;
  if (/\bkepala\s+upt|\bkaupt/.test(j)) return 70;
  if (/\bkasubag\b|\bkepala\s+sub\b|\bkasi\b|\bkepala\s+seksi\b|\bkasubbid\b/.test(j)) return 60;

  // Jabatan Fungsional Tertinggi -> Terendah
  if (/\bahli\s+utama\b/.test(j)) return 52;
  if (/\bahli\s+madya\b/.test(j)) return 48;
  if (/\bahli\s+muda\b|\bpenyelia\b/.test(j)) return 44;
  if (/\bahli\s+pertama\b|\bmahir\b|\bterampil\b/.test(j)) return 38;
  if (/\banalis\b|\bpenguji\b|\bpengawas\b|\bpranata\b|\bpengelola\b|\bpenelaah\b/.test(j)) return 34;

  // Pelaksana / Staf
  if (/\bpelaksana\b|\bstaf\b|\bpengadministrasi\b|\bpetugas\b|\boperator\b/.test(j)) return 20;

  return 25;
}

/**
 * Skor golongan kepangkatan ASN Indonesia (IV/e = 17 tertinggi s.d. I/a = 1 terendah).
 */
export function getGolonganScore(pangkatRaw?: string): number {
  const p = String(pangkatRaw || '').toLowerCase().trim();
  if (!p || p === '-') return 0;

  // 1. Cek kode golongan eksplisit misal (IV/a), III/d, II/c, I/b
  const golMatch = p.match(/\b(iv|iii|ii|i)\s*\/\s*([a-e])\b/i);
  if (golMatch) {
    const romanMap: Record<string, number> = { iv: 12, iii: 8, ii: 4, i: 0 };
    const letterMap: Record<string, number> = { a: 1, b: 2, c: 3, d: 4, e: 5 };
    const base = romanMap[golMatch[1].toLowerCase()] ?? 0;
    const sub = letterMap[golMatch[2].toLowerCase()] ?? 0;
    return base + sub; // IV/e = 17, IV/a = 13, III/d = 12, III/a = 9, II/a = 5, I/a = 1
  }

  // 2. Fallback cek nama pangkat PNS jika kode golongan tidak ditulis
  if (p.includes('pembina utama madya')) return 16;
  if (p.includes('pembina utama muda')) return 15;
  if (p.includes('pembina utama')) return 17;
  if (p.includes('pembina tk')) return 14;
  if (p.includes('pembina')) return 13;
  if (p.includes('penata tk')) return 12;
  if (p.includes('penata muda tk')) return 10;
  if (p.includes('penata muda')) return 9;
  if (p.includes('penata')) return 11;
  if (p.includes('pengatur tk')) return 8;
  if (p.includes('pengatur muda tk')) return 6;
  if (p.includes('pengatur muda')) return 5;
  if (p.includes('pengatur')) return 7;
  if (p.includes('juru tk')) return 4;
  if (p.includes('juru muda tk')) return 2;
  if (p.includes('juru muda')) return 1;
  if (p.includes('juru')) return 3;

  // 3. Fallback Golongan PPPK (misal: Golongan IX, Golongan VII)
  const pppkMatch = p.match(/golongan\s+(xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/i);
  if (pppkMatch) {
    const pppkMap: Record<string, number> = {
      xvii: 17, xvi: 16, xv: 15, xiv: 14, xiii: 13, xii: 12, xi: 11, x: 10,
      ix: 9, viii: 8, vii: 7, vi: 6, v: 5, iv: 4, iii: 3, ii: 2, i: 1,
    };
    return pppkMap[pppkMatch[1].toLowerCase()] ?? 0;
  }

  return 0;
}

/**
 * Mengurutkan pegawai otomatis dari:
 * 1. Pejabat Struktural / Jabatan Tertinggi ke Terendah
 * 2. Golongan Kepangkatan Tertinggi (IV/e) ke Terendah (I/a)
 * 3. Senioritas NIP (lebih senior didahulukan)
 * 4. Alfabet Nama
 */
export function sortPegawaiByHierarchy<T extends Pick<Pegawai, 'nama' | 'nip' | 'pangkat' | 'jabatan'>>(
  list: T[]
): T[] {
  return [...list].sort((a, b) => {
    const jabDiff = getJabatanScore(b.jabatan) - getJabatanScore(a.jabatan);
    if (jabDiff !== 0) return jabDiff;

    const golDiff = getGolonganScore(b.pangkat) - getGolonganScore(a.pangkat);
    if (golDiff !== 0) return golDiff;

    // Senioritas berdasarkan NIP (angka lebih kecil = lahir / angkatan lebih senior)
    const nipA = String(a.nip || '').replace(/\D/g, '');
    const nipB = String(b.nip || '').replace(/\D/g, '');
    if (nipA.length >= 8 && nipB.length >= 8 && nipA !== nipB) {
      return nipA.localeCompare(nipB);
    }
    if (nipA.length >= 8 && nipB.length < 8) return -1;
    if (nipB.length >= 8 && nipA.length < 8) return 1;

    return a.nama.localeCompare(b.nama, 'id');
  });
}

export function getKategoriGolonganLembur(
  pangkatRaw?: string,
  jabatanRaw?: string
): {
  label: 'Golongan IV' | 'Golongan III' | 'Golongan II / PPPK';
  tarifDasar: number;
  pphPersen: number;
} {
  const p = String(pangkatRaw || '').toLowerCase().trim();
  const j = String(jabatanRaw || '').toLowerCase().trim();
  const hasPnsSlash = /\b(iv|iii|ii|i)\s*\/\s*[a-e]\b/i.test(p);

  // PPPK eksplisit (dari pangkat maupun jabatan, atau Golongan Romawi PPPK seperti Gol. IX / Golongan VII / IX)
  const isPppk =
    /\bpppk\b|\bp3k\b/.test(p) ||
    /\bpppk\b|\bp3k\b/.test(j) ||
    (!hasPnsSlash &&
      (/\b(golongan|gol\.?)\s*(xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/i.test(p) ||
        /^(xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v)$/i.test(p)));

  if (isPppk) {
    return { label: 'Golongan II / PPPK', tarifDasar: 17000, pphPersen: 0 };
  }

  const score = getGolonganScore(pangkatRaw);
  if (score >= 13) return { label: 'Golongan IV', tarifDasar: 25000, pphPersen: 15 };
  if (score >= 9) return { label: 'Golongan III', tarifDasar: 20000, pphPersen: 5 };
  return { label: 'Golongan II / PPPK', tarifDasar: 17000, pphPersen: 0 };
}

export function getDefaultTarifLemburByPangkat(
  pangkatRaw?: string,
  multiplier: 1 | 2 = 1,
  jabatanRaw?: string
): {
  kategoriLabel: string;
  tarifDasar: number;
  tarifPerJam: number;
  uangMakanPerHari: number;
  pphPersen: number;
} {
  const kat = getKategoriGolonganLembur(pangkatRaw, jabatanRaw);
  return {
    kategoriLabel: kat.label,
    tarifDasar: kat.tarifDasar,
    tarifPerJam: kat.tarifDasar * multiplier,
    uangMakanPerHari: 35000,
    pphPersen: kat.pphPersen,
  };
}

export interface AnalisisJadwalLembur {
  totalHari: number;
  adaHariLibur: boolean;
  semuaHariLibur: boolean;
  adaJumat: boolean;
  maxTotalJam: number;
  maxJamHariPertama: number;
  jenisLabel: string;
  batasJamLabel: string;
}

/**
 * Aturan resmi batas jam lembur:
 * - Hari Dinas (Senin–Kamis): maks. 3 jam/hari
 * - Hari Jumat: maks. 2 jam/hari
 * - Weekend (Sabtu/Minggu) atau Tanggal Merah: maks. 8 jam/hari (tarif default 2x, bisa 1x hari biasa)
 */
export function analisisJadwalLembur(
  tanggalMulai: string,
  tanggalSelesai: string,
  isTanggalMerah = false
): AnalisisJadwalLembur {
  const start = parseDateLocal(tanggalMulai);
  const end = parseDateLocal(tanggalSelesai || tanggalMulai);
  if (!start || !end) {
    const maxSingle = isTanggalMerah ? 8 : 3;
    return {
      totalHari: 1,
      adaHariLibur: isTanggalMerah,
      semuaHariLibur: isTanggalMerah,
      adaJumat: false,
      maxTotalJam: maxSingle,
      maxJamHariPertama: maxSingle,
      jenisLabel: isTanggalMerah ? 'Tanggal Merah / Hari Libur' : 'Hari Dinas (Senin–Kamis)',
      batasJamLabel: `Maks. ${maxSingle} jam/hari`,
    };
  }

  const endSafe = end < start ? start : end;
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let totalHari = 0;
  let maxTotalJam = 0;
  let maxJamHariPertama = 3;
  let countLibur = 0;
  let countJumat = 0;
  let countSeninKamis = 0;

  while (cur <= endSafe && totalHari < 62) {
    const dow = cur.getDay(); // 0=Min, 5=Jum, 6=Sab
    const isWeekend = dow === 0 || dow === 6;
    const isLibur = isTanggalMerah || isWeekend;
    let maxDay = 3;
    if (isLibur) {
      maxDay = 8;
      countLibur++;
    } else if (dow === 5) {
      maxDay = 2;
      countJumat++;
    } else {
      maxDay = 3;
      countSeninKamis++;
    }
    if (totalHari === 0) maxJamHariPertama = maxDay;
    maxTotalJam += maxDay;
    totalHari++;
    cur.setDate(cur.getDate() + 1);
  }

  const adaHariLibur = countLibur > 0;
  const semuaHariLibur = countLibur === totalHari;
  const adaJumat = countJumat > 0;

  let jenisLabel = 'Hari Dinas (Senin–Kamis)';
  let batasJamLabel = 'Maks. 3 jam/hari';
  if (totalHari === 1) {
    if (isTanggalMerah) {
      jenisLabel = 'Tanggal Merah / Hari Libur';
      batasJamLabel = 'Maks. 8 jam';
    } else if (semuaHariLibur) {
      jenisLabel = 'Weekend (Sabtu / Minggu)';
      batasJamLabel = 'Maks. 8 jam';
    } else if (adaJumat) {
      jenisLabel = 'Hari Jumat';
      batasJamLabel = 'Maks. 2 jam';
    } else {
      jenisLabel = 'Hari Dinas (Senin–Kamis)';
      batasJamLabel = 'Maks. 3 jam';
    }
  } else {
    const parts: string[] = [];
    if (countSeninKamis > 0) parts.push(`${countSeninKamis} hr dinas (maks 3j)`);
    if (countJumat > 0) parts.push(`${countJumat} Jumat (maks 2j)`);
    if (countLibur > 0) parts.push(`${countLibur} hr libur/weekend (maks 8j)`);
    jenisLabel = isTanggalMerah ? 'Tanggal Merah / Multi-Hari' : parts.join(' + ');
    batasJamLabel = `Maks. total ${maxTotalJam} jam (${totalHari} hari)`;
  }

  return {
    totalHari,
    adaHariLibur,
    semuaHariLibur,
    adaJumat,
    maxTotalJam,
    maxJamHariPertama,
    jenisLabel,
    batasJamLabel,
  };
}

export function hitungDurasiJam(jamMulai?: string, jamSelesai?: string): number {
  const parse = (val?: string) => {
    const m = String(val || '').match(/(\d{1,2})[:.](\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const s = parse(jamMulai);
  const e = parse(jamSelesai);
  if (s === null || e === null) return 3;
  const diff = e >= s ? e - s : 24 * 60 - s + e;
  return Math.max(1, Math.round((diff / 60) * 10) / 10);
}

export function extractShortGolongan(pangkatRaw?: string): string {
  const p = String(pangkatRaw || '').trim();
  if (!p || p === '-') return '-';
  const parenMatch = p.match(/\b(IV|III|II|I)\s*\/\s*([a-e])\b/i);
  if (parenMatch) {
    return `${parenMatch[1].toUpperCase()}/${parenMatch[2].toLowerCase()}`;
  }
  if (/\bpppk\b|\bp3k\b/i.test(p)) return 'PPPK';
  const pppkGol = p.match(/golongan\s+(xvii|xvi|xv|xiv|xiii|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/i);
  if (pppkGol) return `Gol. ${pppkGol[1].toUpperCase()}`;
  return p;
}

export function getMaxJamForDate(dateISO: string, isLibur: boolean): number {
  if (isLibur) return 8;
  const d = parseDateLocal(dateISO);
  if (!d) return 3;
  const dow = d.getDay();
  if (dow === 0 || dow === 6) return 8;
  if (dow === 5) return 2;
  return 3;
}

export function buildDefaultLemburHari(dateISO: string, forceLibur?: boolean): LemburHariItem {
  const d = parseDateLocal(dateISO);
  const dow = d ? d.getDay() : 1;
  const isWeekend = dow === 0 || dow === 6;
  const isLibur = forceLibur !== undefined ? forceLibur : isWeekend;
  if (isLibur) {
    return {
      tanggal: dateISO,
      jamMulai: '08.00',
      jamSelesai: '12.00',
      jumlahJam: 4,
      isLibur: true,
      pakaiTarifBiasa: false,
    };
  }
  if (dow === 5) {
    return {
      tanggal: dateISO,
      jamMulai: '16.00',
      jamSelesai: '18.00',
      jumlahJam: 2,
      isLibur: false,
      pakaiTarifBiasa: false,
    };
  }
  return {
    tanggal: dateISO,
    jamMulai: '16.00',
    jamSelesai: '19.00',
    jumlahJam: 3,
    isLibur: false,
    pakaiTarifBiasa: false,
  };
}

export function resolveJadwalHarian(
  lembur: Pick<
    LemburRecord,
    'jadwalHarian' | 'tanggalMulai' | 'tanggalSelesai' | 'jamMulai' | 'jamSelesai' | 'jamPerHari' | 'tanggalMerah' | 'pakaiTarifLibur2x'
  >
): LemburHariItem[] {
  if (Array.isArray(lembur.jadwalHarian) && lembur.jadwalHarian.length > 0) {
    return [...lembur.jadwalHarian].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }
  const start = parseDateLocal(lembur.tanggalMulai);
  const end = parseDateLocal(lembur.tanggalSelesai || lembur.tanggalMulai);
  if (!start || !end) return [];
  const endSafe = end < start ? start : end;
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const out: LemburHariItem[] = [];
  let guard = 0;
  while (cur <= endSafe && guard < 31) {
    const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    const isWeekend = cur.getDay() === 0 || cur.getDay() === 6;
    const isLibur = Boolean(lembur.tanggalMerah) || isWeekend;
    const maxJ = getMaxJamForDate(iso, isLibur);
    out.push({
      tanggal: iso,
      jamMulai: lembur.jamMulai || (isLibur ? '08.00' : '16.00'),
      jamSelesai: lembur.jamSelesai || (isLibur ? '12.00' : '19.00'),
      jumlahJam: Math.min(maxJ, Math.max(1, Number(lembur.jamPerHari) || maxJ)),
      isLibur,
      pakaiTarifBiasa: isLibur && lembur.pakaiTarifLibur2x === false,
    });
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return out;
}

export interface LemburPegawaiCalc {
  pegawai: LemburPegawaiItem;
  kategoriLabel: string;
  jamBiasa: number;
  tarifBiasa: number;
  uangBiasa: number;
  jamLibur: number;
  tarifLibur: number;
  uangLibur: number;
  totalJam: number;
  uangLembur: number;
  uangMakan: number;
  jumlahKotor: number;
  pphPersen: number;
  potonganPph: number;
  jumlahDiterima: number;
}

export interface TotalLemburBreakdown {
  jadwalHarian: LemburHariItem[];
  perPegawai: LemburPegawaiCalc[];
  totalUangBiasa: number;
  totalUangLibur: number;
  totalUangLembur: number;
  totalUangMakan: number;
  totalKotor: number;
  totalPph: number;
  totalBersih: number;
}

export function hitungBiayaLembur(
  lembur: Pick<
    LemburRecord,
    'pegawai' | 'pakaiPph' | 'jadwalHarian' | 'tanggalMulai' | 'tanggalSelesai' | 'jamMulai' | 'jamSelesai' | 'jamPerHari' | 'tanggalMerah' | 'pakaiTarifLibur2x'
  >
): TotalLemburBreakdown {
  const jadwalHarian = resolveJadwalHarian(lembur);

  const perPegawai: LemburPegawaiCalc[] = (lembur.pegawai || []).map((p) => {
    const kat = getKategoriGolonganLembur(p.pangkat, p.jabatan);
    const tarifBiasa =
      jadwalHarian.length > 0
        ? kat.tarifDasar
        : Number(p.tarifPerJam) || kat.tarifDasar;
    const tarifLibur = tarifBiasa * 2;

    let jamBiasa = 0;
    let jamLibur = 0;

    if (jadwalHarian.length > 0) {
      for (const h of jadwalHarian) {
        const j =
          p.jamPerTanggal && p.jamPerTanggal[h.tanggal] !== undefined
            ? Number(p.jamPerTanggal[h.tanggal]) || 0
            : Number(h.jumlahJam) || 0;
        if (h.isLibur && !h.pakaiTarifBiasa) {
          jamLibur += j;
        } else {
          jamBiasa += j;
        }
      }
    } else {
      jamBiasa = Number(p.jumlahJam) || 0;
    }

    const totalJam = Math.round((jamBiasa + jamLibur) * 10) / 10;
    const uangBiasa = Math.round(jamBiasa * tarifBiasa);
    const uangLibur = Math.round(jamLibur * tarifLibur);
    const uangLembur = uangBiasa + uangLibur;
    const uangMakan = Math.round(Number(p.uangMakan) || 0);
    const jumlahKotor = uangLembur + uangMakan;
    // Aturan resmi PPh 21 Lembur: Gol IV = 15%, Gol III = 5%, Gol II & PPPK = 0% (tanpa potongan)
    const pphPersen = lembur.pakaiPph !== false ? kat.pphPersen : 0;
    const potonganPph = Math.round((jumlahKotor * pphPersen) / 100);
    const jumlahDiterima = Math.max(0, jumlahKotor - potonganPph);

    return {
      pegawai: p,
      kategoriLabel: kat.label,
      jamBiasa,
      tarifBiasa,
      uangBiasa,
      jamLibur,
      tarifLibur,
      uangLibur,
      totalJam,
      uangLembur,
      uangMakan,
      jumlahKotor,
      pphPersen,
      potonganPph,
      jumlahDiterima,
    };
  });

  const totalUangBiasa = perPegawai.reduce((s, x) => s + x.uangBiasa, 0);
  const totalUangLibur = perPegawai.reduce((s, x) => s + x.uangLibur, 0);
  const totalUangLembur = perPegawai.reduce((s, x) => s + x.uangLembur, 0);
  const totalUangMakan = perPegawai.reduce((s, x) => s + x.uangMakan, 0);
  const totalKotor = perPegawai.reduce((s, x) => s + x.jumlahKotor, 0);
  const totalPph = perPegawai.reduce((s, x) => s + x.potonganPph, 0);
  const totalBersih = perPegawai.reduce((s, x) => s + x.jumlahDiterima, 0);

  return {
    jadwalHarian,
    perPegawai,
    totalUangBiasa,
    totalUangLibur,
    totalUangLembur,
    totalUangMakan,
    totalKotor,
    totalPph,
    totalBersih,
  };
}

export function hitungTotalNotaDinas(nota: Pick<NotaDinasRecord, 'rincianBelanja'>): number {
  return (nota.rincianBelanja || []).reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0);
}
