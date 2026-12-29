import type { RincianBiaya, SpjRecord } from '../types';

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

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
