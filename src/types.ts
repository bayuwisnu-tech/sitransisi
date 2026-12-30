export type BidangId = 'sekretariat' | 'lalulintas' | 'angkutan' | 'tspk';

export type PenandatanganId = 'bupati' | 'sekda' | 'asisten_ekbang' | 'kadishub';

export type SrikandiStatus = 'tidak_perlu' | 'menunggu_pengajuan' | 'diajukan' | 'selesai_tte';

export type StatusVerifikasi = 'draft' | 'menunggu_srikandi' | 'proses' | 'terverifikasi' | 'revisi';

export type DocType =
  | 'st'
  | 'sppd'
  | 'tanda_terima'
  | 'rincian'
  | 'lampiran'
  | 'laporan'
  | 'foto'
  | 'all';

export interface UserSession {
  id: string;
  username: string;
  nama: string;
  bidangId: BidangId;
  bidangNama: string;
  bidangKode: string;
  role: 'bidang' | 'admin_sekretariat' | 'super_admin';
  color: string;
}

export interface BidangInfo {
  id: BidangId;
  kode: string;
  nama: string;
  singkatan: string;
  deskripsi: string;
  color: string;
  accent: string;
  kodeRekening: string;
  subKegiatan: string;
}

export interface Pegawai {
  id: string;
  nama: string;
  nip: string;
  pangkat: string;
  jabatan: string;
  tanggalLahir?: string;
  bidangId?: BidangId;
}

export interface PejabatPenandatangan {
  id: PenandatanganId;
  jabatanLabel: string;
  jabatanResmi: string;
  atasNama: string;
  nama: string;
  pangkat: string;
  nip: string;
  kopJenis: 'bupati' | 'setda' | 'dishub';
  useSrikandi: boolean;
  keterangan: string;
}

export interface PejabatRingkas {
  nama: string;
  nip: string;
  jabatan: string;
  pangkat?: string;
}

export interface InstansiConfig {
  pemerintah: string;
  kabupaten: string;
  dinas: string;
  alamat: string;
  alamatSetda: string;
  teleponSetda: string;
  telepon: string;
  email: string;
  website: string;
  kotaKedudukan: string;
  kodePos: string;
  srikandiUrl: string;
  logoPemdaUrl?: string;
  logoDishubUrl?: string;
  bendahara: PejabatRingkas;
  ppkKeuangan: PejabatRingkas;
  pptk: Record<BidangId, PejabatRingkas>;
}

export interface PengeluaranRiilItem {
  uraian: string;
  jumlah: number;
}

export interface RincianBiaya {
  uangHarianPerOrang: number;
  jumlahHari: number;
  transportTotal: number;
  penginapanPerMalam: number;
  jumlahMalam: number;
  representasi: number;
  pengeluaranRiil: PengeluaranRiilItem[];
}

export interface LaporanPesertaGroup {
  kategori: string;
  daftar: string[];
}

export interface LaporanPoinPembahasan {
  judul: string;
  uraian: string;
}

export interface LaporanBagianTambahan {
  judul: string;
  isi: string;
}

export interface LaporanHasil {
  agenda?: string;
  pendahuluan: string;
  instansiPenyelenggara?: string;
  waktuSesi?: string[];
  tempatRapat?: string;
  lokasiTinjauan?: string;
  pimpinanRapat?: string;
  pesertaHadir?: LaporanPesertaGroup[];
  poinPembahasan?: LaporanPoinPembahasan[];
  bagianTambahan?: LaporanBagianTambahan[];
  hasilKegiatan: string[];
  kesimpulan: string;
  saran: string;
}

export interface FotoKegiatan {
  id: string;
  url: string;
  caption: string;
  lokasi?: string;
  waktu?: string;
}

export interface SpjRecord {
  id: string;
  bidangId: BidangId;
  nomorST: string;
  nomorSPPD: string;
  tanggalSurat: string;
  penandatanganId: PenandatanganId;
  srikandiStatus: SrikandiStatus;
  srikandiNomor: string;
  pegawai: Pegawai[];
  tanggalBerangkat: string;
  tanggalKembali: string;
  jamPelaksanaan: string;
  peruntukan: string;
  tempatBerangkat: string;
  tempatTujuan: string;
  alatAngkut: string;
  tingkatBiaya?: string;
  dasarSurat: string;
  dasarSuratList?: string[];
  keteranganST?: string[];
  kodeRekening: string;
  rincianBiaya: RincianBiaya;
  laporanHasil: LaporanHasil;
  fotoKegiatan: FotoKegiatan[];
  statusVerifikasi: StatusVerifikasi;
  catatanVerifikasi: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusyScheduleEntry {
  pegawaiNama: string;
  pegawaiNip: string;
  spjId: string;
  bidangId: BidangId;
  bidangNama: string;
  tanggalBerangkat: string;
  tanggalKembali: string;
  peruntukan: string;
  tempatTujuan: string;
}

export interface LemburBusyEntry {
  pegawaiNama: string;
  pegawaiNip: string;
  lemburId: string;
  bidangId: BidangId;
  bidangNama: string;
  tanggal: string; // YYYY-MM-DD
  jumlahJam: number;
  isLibur: boolean;
  peruntukan: string;
  blockedBySppdLuarDaerah?: boolean;
  sppdTujuan?: string;
}

export type LemburDocType = 'spt' | 'absen' | 'tanda_terima' | 'foto' | 'all';

export interface LemburHariItem {
  tanggal: string; // YYYY-MM-DD
  jamMulai: string;
  jamSelesai: string;
  jumlahJam: number;
  isLibur: boolean; // true for Sabtu/Minggu/Tanggal Merah (tampil merah di tabel)
  pakaiTarifBiasa?: boolean; // opsional: hari libur tapi memakai tarif 1x hari biasa
}

export interface LemburPegawaiItem extends Pegawai {
  jumlahJam: number;
  tarifPerJam: number;
  uangMakan: number;
  pphPersen: number;
  /** Opsional override jam per tanggal: { 'YYYY-MM-DD': jam } */
  jamPerTanggal?: Record<string, number>;
}

export interface LemburRecord {
  id: string;
  bidangId: BidangId;
  nomorSPT: string;
  tanggalSurat: string;
  penandatanganId: PenandatanganId;
  srikandiStatus: SrikandiStatus;
  srikandiNomor: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  jamMulai: string;
  jamSelesai: string;
  jumlahHari: number;
  jamPerHari: number;
  /** Jadwal per hari yang dipilih (untuk generate Daftar Hadir per hari & kolom Tanggal Tanda Terima) */
  jadwalHarian?: LemburHariItem[];
  penanggungJawabJabatan?: string;
  penanggungJawabNama?: string;
  penanggungJawabNip?: string;
  peruntukan: string;
  lokasi: string;
  dasarSuratList: string[];
  keteranganSPT: string[];
  kodeRekening: string;
  subKegiatan: string;
  tanggalMerah?: boolean;
  pakaiTarifLibur2x?: boolean;
  pakaiUangMakan?: boolean;
  uangMakanDefault?: number;
  pakaiPph: boolean;
  pegawai: LemburPegawaiItem[];
  fotoLembur: FotoKegiatan[];
  statusVerifikasi: StatusVerifikasi;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type MekanismePencairan = 'UP' | 'GU' | 'TU' | 'LS';

export interface NotaDinasItem {
  id: string;
  kodeRekening: string;
  jenisBelanja: string;
  uraian: string;
  subKegiatan?: string;
  mekanisme: MekanismePencairan;
  jumlah: number;
}

export interface NotaDinasRecord {
  id: string;
  bidangId: BidangId;
  nomorNota: string;
  kodeKlasifikasi: string;
  nomorUrut: string;
  kodeOpd: string;
  tanggalNota: string;
  bulanPencairan: number; // 1..12
  tahunAnggaran: number;
  sifat: string;
  lampiran: string;
  hal: string;
  ythTujuan: string;
  dariPengirim: string;
  tembusan: string[];
  namaSubKegiatan: string;
  subKegiatanList?: string[];
  mekanismeDefault: MekanismePencairan;
  rincianBelanja: NotaDinasItem[];
  pptkNama: string;
  pptkNip: string;
  pptkPangkat: string;
  pptkJabatan: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DpaBelanjaItem {
  id: string;
  kodeRekening: string;
  jenisBelanja: string;
  uraianRincian: string;
  subKegiatan?: string;
  kodeSubKegiatan?: string;
  pagu?: number;
  bidangId?: BidangId | 'all';
}

export interface UserAccountItem {
  id: string;
  nama: string;
  bidangId: BidangId;
  role: 'bidang' | 'admin_sekretariat' | 'super_admin';
  username: string;
  password: string;
  status: 'Aktif' | 'Nonaktif';
  updatedAt?: string;
}

export interface CloudStatus {
  connected: boolean;
  source: 'env' | 'client' | 'db' | 'none';
  scriptUrl: string;
  hasToken: boolean;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  folderName?: string;
  folderUrl?: string;
  lastSyncedAt?: string;
  lastSyncError?: string;
}

export interface MasterData {
  bidangList: BidangInfo[];
  instansi: InstansiConfig;
  pejabatPenandatangan: PejabatPenandatangan[];
  pegawai: Pegawai[];
  dpaBelanja: DpaBelanjaItem[];
  dasarSuratPerBidang: Record<BidangId, string[]>;
  allPegawaiCount: number;
}
