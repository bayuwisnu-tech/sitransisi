import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'sitransisi-data')
  : path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SIGNING_SECRET =
  process.env.SESSION_SECRET || 'sitransisi-dishub-transparansi-administrasi-secret-2026';

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function signToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const BIDANG_LIST = [
  {
    id: 'lalulintas',
    kode: 'LL',
    nama: 'Bidang Lalu Lintas',
    singkatan: 'Lalu Lintas',
    deskripsi: 'Manajemen & rekayasa lalu lintas, APILL, perlengkapan jalan, dan pengawasan lalu lintas.',
    color: '#FFD147',
    accent: '#E0A800',
    kodeRekening: '5.1.02.04.01.0001',
    subKegiatan: 'Penyelenggaraan Manajemen dan Rekayasa Lalu Lintas',
  },
  {
    id: 'angkutan',
    kode: 'ANG',
    nama: 'Bidang Angkutan',
    singkatan: 'Angkutan',
    deskripsi: 'Pengelolaan angkutan jalan, terminal, perizinan trayek, dan angkutan umum.',
    color: '#7378DF',
    accent: '#5459C2',
    kodeRekening: '5.1.02.04.01.0002',
    subKegiatan: 'Pengendalian dan Pengawasan Ketersediaan Angkutan Umum',
  },
  {
    id: 'tspk',
    kode: 'TSPK',
    nama: 'Bidang TSPK',
    singkatan: 'TSPK',
    deskripsi: 'Teknik Sarana, Prasarana & Keselamatan (pengujian kendaraan bermotor & keselamatan jalan).',
    color: '#3AB879',
    accent: '#23945C',
    kodeRekening: '5.1.02.04.01.0003',
    subKegiatan: 'Pengujian Berkala Kendaraan Bermotor & Keselamatan Jalan',
  },
  {
    id: 'sekretariat',
    kode: 'SEK',
    nama: 'Sekretariat',
    singkatan: 'Sekretariat',
    deskripsi: 'Koordinasi umum, kepegawaian, keuangan, perencanaan, dan verifikasi SPJ seluruh bidang.',
    color: '#1E5AA8',
    accent: '#15417D',
    kodeRekening: '5.1.02.04.01.0004',
    subKegiatan: 'Administrasi Umum Perangkat Daerah & Penatausahaan Keuangan',
  },
];

function createInitialDb() {
  const secret = SIGNING_SECRET;
  const defaultPass = hashPassword('dishub123');

  return {
    secret,
    instansi: {
      pemerintah: 'PEMERINTAH KABUPATEN',
      kabupaten: 'KABUPATEN NUSANTARA',
      dinas: 'DINAS PERHUBUNGAN',
      alamat: 'Jl. Perhubungan Raya No. 01, Kompleks Perkantoran Pemda',
      telepon: '(021) 555-0192',
      email: 'dishub@kabupaten.go.id',
      website: 'dishub.kabupaten.go.id',
      kotaKedudukan: 'Kota Nusantara',
      kodePos: '12345',
      srikandiUrl: 'https://srikandi.arsip.go.id',
      bendahara: {
        nama: 'Rina Marlina, S.E.',
        nip: '19860412 201001 2 014',
        jabatan: 'Bendahara Pengeluaran',
      },
      pptk: {
        lalulintas: { nama: 'Drs. Hendra Wijaya', nip: '19780520 200501 1 008', jabatan: 'PPTK Bidang Lalu Lintas' },
        angkutan: { nama: 'Ir. Agus Santoso, M.T.', nip: '19761114 200312 1 005', jabatan: 'PPTK Bidang Angkutan' },
        tspk: { nama: 'Bambang Suryadi, S.T.', nip: '19800208 200604 1 011', jabatan: 'PPTK Bidang TSPK' },
        sekretariat: { nama: 'Dra. Siti Rahmawati, M.Si.', nip: '19750903 200003 2 006', jabatan: 'PPTK Sekretariat' },
      },
    },
    pejabatPenandatangan: [
      {
        id: 'bupati',
        jabatanLabel: 'Bupati',
        jabatanResmi: 'BUPATI NUSANTARA',
        atasNama: '',
        nama: 'H. Ahmad Fauzi, S.H., M.H.',
        pangkat: '',
        nip: '',
        kopJenis: 'bupati',
        useSrikandi: true,
        keterangan: 'Wajib diurus & ditandatangani secara elektronik melalui Aplikasi SRIKANDI.',
      },
      {
        id: 'sekda',
        jabatanLabel: 'Sekretaris Daerah',
        jabatanResmi: 'SEKRETARIS DAERAH',
        atasNama: 'a.n. BUPATI NUSANTARA',
        nama: 'Dr. H. Supriyanto, M.Si.',
        pangkat: 'Pembina Utama Madya (IV/d)',
        nip: '19690315 199403 1 007',
        kopJenis: 'setda',
        useSrikandi: false,
        keterangan: 'Penandatanganan melalui Sekretariat Daerah atas nama Bupati.',
      },
      {
        id: 'asisten_ekbang',
        jabatanLabel: 'Asisten Bidang Ekonomi dan Pembangunan',
        jabatanResmi: 'ASISTEN BIDANG EKONOMI DAN PEMBANGUNAN',
        atasNama: 'a.n. SEKRETARIS DAERAH',
        nama: 'Ir. Budi Hartono, M.M.',
        pangkat: 'Pembina Utama Muda (IV/c)',
        nip: '19710821 199703 1 004',
        kopJenis: 'setda',
        useSrikandi: false,
        keterangan: 'Penandatanganan oleh Asisten II Bidang Ekonomi dan Pembangunan.',
      },
      {
        id: 'kadishub',
        jabatanLabel: 'Kepala Dinas Perhubungan',
        jabatanResmi: 'KEPALA DINAS PERHUBUNGAN',
        atasNama: '',
        nama: 'Drs. Dedi Kurniawan, M.Si.',
        pangkat: 'Pembina Utama Muda (IV/c)',
        nip: '19720410 199803 1 009',
        kopJenis: 'dishub',
        useSrikandi: false,
        keterangan: 'Penandatanganan internal Kepala Dinas Perhubungan.',
      },
    ],
    users: [
      {
        id: 'u-ll',
        username: 'lalulintas',
        passwordHash: defaultPass,
        nama: 'Admin Bidang Lalu Lintas',
        bidangId: 'lalulintas',
        role: 'bidang',
      },
      {
        id: 'u-ang',
        username: 'angkutan',
        passwordHash: defaultPass,
        nama: 'Admin Bidang Angkutan',
        bidangId: 'angkutan',
        role: 'bidang',
      },
      {
        id: 'u-tspk',
        username: 'tspk',
        passwordHash: defaultPass,
        nama: 'Admin Bidang TSPK',
        bidangId: 'tspk',
        role: 'bidang',
      },
      {
        id: 'u-sek',
        username: 'sekretariat',
        passwordHash: defaultPass,
        nama: 'Admin Sekretariat (Koordinator)',
        bidangId: 'sekretariat',
        role: 'admin_sekretariat',
      },
    ],
    pegawai: [
      {
        id: 'peg-1',
        nama: 'Andi Pratama, S.Si.T.',
        nip: '19880715 201101 1 006',
        pangkat: 'Penata (III/c)',
        jabatan: 'Analis Lalu Lintas',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-2',
        nama: 'Dewi Lestari, A.Md.LLAJ.',
        nip: '19920322 201503 2 009',
        pangkat: 'Penata Muda Tk. I (III/b)',
        jabatan: 'Pengawas Manajemen Lalu Lintas',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-3',
        nama: 'Rizky Ramadhan, S.Tr.Tra.',
        nip: '19951104 201903 1 004',
        pangkat: 'Penata Muda (III/a)',
        jabatan: 'Staf Teknis Bidang Lalu Lintas',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-4',
        nama: 'Fajar Nugroho, S.E.',
        nip: '19870918 201001 1 012',
        pangkat: 'Penata Tk. I (III/d)',
        jabatan: 'Analis Angkutan Darat',
        bidangId: 'angkutan',
      },
      {
        id: 'peg-5',
        nama: 'Nadia Putri, S.H.',
        nip: '19930610 201801 2 007',
        pangkat: 'Penata Muda Tk. I (III/b)',
        jabatan: 'Pengelola Perizinan Trayek',
        bidangId: 'angkutan',
      },
      {
        id: 'peg-6',
        nama: 'Wahyu Hidayat, A.Md.PKB.',
        nip: '19890425 201402 1 003',
        pangkat: 'Penata (III/c)',
        jabatan: 'Penguji Kendaraan Bermotor Penyelia',
        bidangId: 'tspk',
      },
      {
        id: 'peg-7',
        nama: 'Surya Darma, S.T.',
        nip: '19910811 201503 1 005',
        pangkat: 'Penata Muda Tk. I (III/b)',
        jabatan: 'Pengawas Keselamatan Transportasi',
        bidangId: 'tspk',
      },
      {
        id: 'peg-8',
        nama: 'Fitri Handayani, S.Sos.',
        nip: '19851202 200902 2 008',
        pangkat: 'Penata Tk. I (III/d)',
        jabatan: 'Analis Perencanaan & Keuangan',
        bidangId: 'sekretariat',
      },
      {
        id: 'peg-9',
        nama: 'Muhammad Iqbal, S.Kom.',
        nip: '19940219 201903 1 006',
        pangkat: 'Penata Muda (III/a)',
        jabatan: 'Pranata Komputer / Operator SPJ',
        bidangId: 'sekretariat',
      },
    ],
    spjList: [
      {
        id: 'spj-sample-1',
        bidangId: 'lalulintas',
        nomorST: '094/001/ST-LL/DISHUB/XII/2026',
        nomorSPPD: '094/001/SPPD-LL/DISHUB/XII/2026',
        tanggalSurat: '2026-12-28',
        penandatanganId: 'kadishub',
        srikandiStatus: 'tidak_perlu',
        srikandiNomor: '',
        pegawai: [
          {
            id: 'peg-1',
            nama: 'Andi Pratama, S.Si.T.',
            nip: '19880715 201101 1 006',
            pangkat: 'Penata (III/c)',
            jabatan: 'Analis Lalu Lintas',
          },
          {
            id: 'peg-2',
            nama: 'Dewi Lestari, A.Md.LLAJ.',
            nip: '19920322 201503 2 009',
            pangkat: 'Penata Muda Tk. I (III/b)',
            jabatan: 'Pengawas Manajemen Lalu Lintas',
          },
        ],
        tanggalBerangkat: '2026-12-29',
        tanggalKembali: '2026-12-29',
        jamPelaksanaan: '08.30 WIB s.d. Selesai',
        peruntukan: 'Monitoring dan Evaluasi Simpang APILL serta Pemasangan Rambu Peringatan di Koridor Utara',
        tempatBerangkat: 'Kantor Dinas Perhubungan',
        tempatTujuan: 'Kecamatan Utara & Simpang Pasar Induk',
        alatAngkut: 'Kendaraan Dinas Roda 4',
        dasarSurat: 'DPA Dinas Perhubungan Tahun Anggaran 2026 Bidang Lalu Lintas',
        kodeRekening: '5.1.02.04.01.0001',
        rincianBiaya: {
          uangHarianPerOrang: 150000,
          jumlahHari: 1,
          transportTotal: 150000,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [
            { uraian: 'Biaya BBM Kendaraan Dinas (PP)', jumlah: 150000 },
          ],
        },
        laporanHasil: {
          pendahuluan: 'Berdasarkan Surat Tugas Kepala Dinas Perhubungan, telah dilaksanakan kegiatan monitoring dan evaluasi simpang APILL serta pemasangan rambu peringatan.',
          hasilKegiatan: [
            'Kondisi lampu APILL pada 3 titik simpang utama beroperasi normal dengan siklus 90 detik.',
            'Ditemukan 2 unit rambu larangan parkir yang pudar dan telah didata untuk penggantian.',
            'Koordinasi dengan petugas kecamatan setempat berjalan lancar terkait rekayasa lalu lintas akhir tahun.',
          ],
          kesimpulan: 'Secara umum arus lalu lintas di Koridor Utara terkendali. Diperlukan pemeliharaan berkala pada rambu yang mengalami kerusakan ringan.',
          saran: 'Segera menjadwalkan penggantian 2 unit rambu pada minggu pertama bulan berikutnya.',
        },
        fotoKegiatan: [],
        statusVerifikasi: 'terverifikasi',
        catatanVerifikasi: 'Berkas lengkap, siap diarsipkan.',
        createdBy: 'Admin Bidang Lalu Lintas',
        createdAt: '2026-12-28T09:15:00.000Z',
        updatedAt: '2026-12-28T10:30:00.000Z',
      },
      {
        id: 'spj-sample-2',
        bidangId: 'angkutan',
        nomorST: '094/001/ST-ANG/SRIKANDI/XII/2026',
        nomorSPPD: '094/001/SPPD-ANG/DISHUB/XII/2026',
        tanggalSurat: '2026-12-29',
        penandatanganId: 'bupati',
        srikandiStatus: 'menunggu_pengajuan',
        srikandiNomor: '',
        pegawai: [
          {
            id: 'peg-4',
            nama: 'Fajar Nugroho, S.E.',
            nip: '19870918 201001 1 012',
            pangkat: 'Penata Tk. I (III/d)',
            jabatan: 'Analis Angkutan Darat',
          },
        ],
        tanggalBerangkat: '2026-12-30',
        tanggalKembali: '2026-12-31',
        jamPelaksanaan: '09.00 WIB s.d. Selesai',
        peruntukan: 'Rapat Koordinasi Penyelenggaraan Angkutan Antar Kota Dalam Provinsi (AKDP) di Dinas Perhubungan Provinsi',
        tempatBerangkat: 'Kantor Dinas Perhubungan',
        tempatTujuan: 'Dinas Perhubungan Provinsi (Ibu Kota Provinsi)',
        alatAngkut: 'Kendaraan Dinas Roda 4',
        dasarSurat: 'Undangan Kepala Dinas Perhubungan Provinsi perihal Rakor AKDP Tahun 2026',
        kodeRekening: '5.1.02.04.01.0002',
        rincianBiaya: {
          uangHarianPerOrang: 370000,
          jumlahHari: 2,
          transportTotal: 350000,
          penginapanPerMalam: 550000,
          jumlahMalam: 1,
          representasi: 0,
          pengeluaranRiil: [
            { uraian: 'BBM & Tol Perjalanan Dinas PP', jumlah: 350000 },
          ],
        },
        laporanHasil: {
          pendahuluan: 'Pelaksanaan koordinasi penyelenggaraan AKDP bersama Dinas Perhubungan Provinsi.',
          hasilKegiatan: [
            'Sinkronisasi data izin trayek AKDP lintas kabupaten/kota.',
            'Kesepakatan peningkatan standar pelayanan minimal (SPM) di terminal tipe B dan C.',
          ],
          kesimpulan: 'Diperlukan pemutakhiran data armada angkutan umum secara triwulanan.',
          saran: 'Melakukan sosialisasi kepada pengusaha PO angkutan di wilayah kabupaten.',
        },
        fotoKegiatan: [],
        statusVerifikasi: 'menunggu_srikandi',
        catatanVerifikasi: 'Penandatangan Bupati — mohon segera ajukan draft Surat Tugas di Aplikasi SRIKANDI.',
        createdBy: 'Admin Bidang Angkutan',
        createdAt: '2026-12-29T08:00:00.000Z',
        updatedAt: '2026-12-29T08:00:00.000Z',
      },
      {
        id: 'spj-sample-3',
        bidangId: 'tspk',
        nomorST: '094/001/ST-TSPK/DISHUB/XII/2026',
        nomorSPPD: '094/001/SPPD-TSPK/DISHUB/XII/2026',
        tanggalSurat: '2026-12-29',
        penandatanganId: 'asisten_ekbang',
        srikandiStatus: 'tidak_perlu',
        srikandiNomor: '',
        pegawai: [
          {
            id: 'peg-6',
            nama: 'Wahyu Hidayat, A.Md.PKB.',
            nip: '19890425 201402 1 003',
            pangkat: 'Penata (III/c)',
            jabatan: 'Penguji Kendaraan Bermotor Penyelia',
          },
          {
            id: 'peg-7',
            nama: 'Surya Darma, S.T.',
            nip: '19910811 201503 1 005',
            pangkat: 'Penata Muda Tk. I (III/b)',
            jabatan: 'Pengawas Keselamatan Transportasi',
          },
        ],
        tanggalBerangkat: '2026-12-30',
        tanggalKembali: '2026-12-30',
        jamPelaksanaan: '08.00 WIB s.d. 15.00 WIB',
        peruntukan: 'Inspeksi Keselamatan (Ramp Check) Angkutan Penumpang & Barang Menjelang Libur Tahun Baru',
        tempatBerangkat: 'Kantor Dinas Perhubungan',
        tempatTujuan: 'Terminal Induk & Pos Uji Kendaraan Bermotor',
        alatAngkut: 'Kendaraan Operasional Pengujian',
        dasarSurat: 'Program Kerja Bidang TSPK Dinas Perhubungan Tahun 2026',
        kodeRekening: '5.1.02.04.01.0003',
        rincianBiaya: {
          uangHarianPerOrang: 150000,
          jumlahHari: 1,
          transportTotal: 100000,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [
            { uraian: 'BBM Kendaraan Operasional Ramp Check', jumlah: 100000 },
          ],
        },
        laporanHasil: {
          pendahuluan: 'Kegiatan Ramp Check gabungan dalam rangka memastikan kelaikan jalan armada angkutan.',
          hasilKegiatan: [
            'Sebanyak 24 kendaraan angkutan umum telah diperiksa unsur administrasi dan teknis.',
            '22 kendaraan dinyatakan laik jalan dan ditempeli stiker inspeksi keselamatan.',
            '2 kendaraan diberikan teguran tertulis untuk segera memperbaiki sistem lampu utama dan rem tangan.',
          ],
          kesimpulan: 'Tingkat kepatuhan kelaikan teknis armada mencapai 91,6%.',
          saran: 'Melakukan pengecekan ulang terhadap 2 armada yang mendapat teguran sebelum beroperasi kembali.',
        },
        fotoKegiatan: [],
        statusVerifikasi: 'proses',
        catatanVerifikasi: '',
        createdBy: 'Admin Bidang TSPK',
        createdAt: '2026-12-29T09:10:00.000Z',
        updatedAt: '2026-12-29T09:10:00.000Z',
      },
    ],
  };
}

function loadDb() {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function saveDb(db) {
  ensureDirs();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.reject(new Error('Format JSON tidak valid'));
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const MAX_SIZE = 25 * 1024 * 1024; // 25 MB for photo uploads
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_SIZE) {
        reject(new Error('Payload terlalu besar (maks 25MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  });
  return cookies;
}

function getSessionUser(req, db) {
  const auth = req.headers.authorization || '';
  let token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies.sitrans_token || '';
  }
      const payload = verifyToken(token, SIGNING_SECRET);
  if (!payload) return null;
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user) return null;
  const bidang = BIDANG_LIST.find((b) => b.id === user.bidangId) || BIDANG_LIST[0];
  return {
    id: user.id,
    username: user.username,
    nama: user.nama,
    bidangId: user.bidangId,
    bidangNama: bidang.nama,
    bidangKode: bidang.kode,
    role: user.role,
    color: bidang.color,
  };
}

function romanMonth(dateStr) {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const d = dateStr ? new Date(dateStr) : new Date();
  const m = isNaN(d.getTime()) ? new Date().getMonth() : d.getMonth();
  return romans[m] || 'I';
}

function generateNomor(db, bidangId, tanggalSurat, isBupati) {
  const bidang = BIDANG_LIST.find((b) => b.id === bidangId) || BIDANG_LIST[0];
  const count = db.spjList.filter((s) => s.bidangId === bidangId).length + 1;
  const seq = String(count).padStart(3, '0');
  const d = tanggalSurat ? new Date(tanggalSurat) : new Date();
  const year = isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const bln = romanMonth(tanggalSurat);
  const stTag = isBupati ? 'SRIKANDI' : 'DISHUB';
  return {
    nomorST: `094/${seq}/ST-${bidang.kode}/${stTag}/${bln}/${year}`,
    nomorSPPD: `094/${seq}/SPPD-${bidang.kode}/DISHUB/${bln}/${year}`,
  };
}

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  // Serve uploaded photos
  if (pathname.startsWith('/api/uploads/') && method === 'GET') {
    const safeName = path.basename(pathname.replace('/api/uploads/', ''));
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return true;
    }
    const ext = path.extname(safeName).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.gif'
            ? 'image/gif'
            : 'image/jpeg';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' });
    fs.createReadStream(filePath).pipe(res);
    return true;
  }

  if (!pathname.startsWith('/api/')) {
    return false;
  }

  const db = loadDb();

  // Public auth endpoints
  if (pathname === '/api/auth/login' && method === 'POST') {
    try {
      const body = await readBody(req);
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = db.users.find((u) => u.username.toLowerCase() === username);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        sendJson(res, 401, { error: 'Username atau password salah. Silakan coba lagi.' });
        return true;
      }
      const bidang = BIDANG_LIST.find((b) => b.id === user.bidangId) || BIDANG_LIST[0];
      const token = signToken(
        { userId: user.id, bidangId: user.bidangId, role: user.role, exp: Date.now() + 7 * 24 * 3600 * 1000 },
        SIGNING_SECRET
      );
      const sessionUser = {
        id: user.id,
        username: user.username,
        nama: user.nama,
        bidangId: user.bidangId,
        bidangNama: bidang.nama,
        bidangKode: bidang.kode,
        role: user.role,
        color: bidang.color,
      };
      sendJson(
        res,
        200,
        { user: sessionUser, token },
        {
          'Set-Cookie': `sitrans_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`,
        }
      );
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'sitrans_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' }
    );
    return true;
  }

  if (pathname === '/api/auth/bidang-info' && method === 'GET') {
    sendJson(res, 200, { bidangList: BIDANG_LIST });
    return true;
  }

  // Protected routes require login
  const sessionUser = getSessionUser(req, db);
  if (!sessionUser) {
    sendJson(res, 401, { error: 'Sesi belum aktif. Silakan login terlebih dahulu.' });
    return true;
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    sendJson(res, 200, { user: sessionUser });
    return true;
  }

  // Master data
  if (pathname === '/api/master' && method === 'GET') {
    const isAdmin = sessionUser.role === 'admin_sekretariat';
    const pegawai = isAdmin
      ? db.pegawai
      : db.pegawai.filter((p) => p.bidangId === sessionUser.bidangId);
    sendJson(res, 200, {
      bidangList: BIDANG_LIST,
      instansi: db.instansi,
      pejabatPenandatangan: db.pejabatPenandatangan,
      pegawai,
      allPegawaiCount: db.pegawai.length,
    });
    return true;
  }

  if (pathname === '/api/master/pegawai' && method === 'POST') {
    try {
      const body = await readBody(req);
      const nama = String(body.nama || '').trim();
      if (!nama) {
        sendJson(res, 400, { error: 'Nama pegawai wajib diisi.' });
        return true;
      }
      const targetBidang =
        sessionUser.role === 'admin_sekretariat' && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const item = {
        id: `peg-${crypto.randomUUID().slice(0, 8)}`,
        nama,
        nip: String(body.nip || '-').trim() || '-',
        pangkat: String(body.pangkat || '-').trim() || '-',
        jabatan: String(body.jabatan || 'Staf Pelaksana').trim() || 'Staf Pelaksana',
        bidangId: targetBidang,
      };
      db.pegawai.push(item);
      saveDb(db);
      sendJson(res, 201, { pegawai: item });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/master/pegawai/') && method === 'DELETE') {
    const id = pathname.replace('/api/master/pegawai/', '');
    const idx = db.pegawai.findIndex((p) => p.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Pegawai tidak ditemukan.' });
      return true;
    }
    if (sessionUser.role !== 'admin_sekretariat' && db.pegawai[idx].bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Anda hanya dapat menghapus pegawai bidang Anda sendiri.' });
      return true;
    }
    db.pegawai.splice(idx, 1);
    saveDb(db);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/master/instansi' && method === 'PUT') {
    if (sessionUser.role !== 'admin_sekretariat') {
      sendJson(res, 403, { error: 'Hanya Sekretariat yang dapat mengubah pengaturan instansi & kop surat.' });
      return true;
    }
    try {
      const body = await readBody(req);
      db.instansi = { ...db.instansi, ...body };
      saveDb(db);
      sendJson(res, 200, { instansi: db.instansi });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/master/pejabat' && method === 'PUT') {
    if (sessionUser.role !== 'admin_sekretariat') {
      sendJson(res, 403, { error: 'Hanya Sekretariat yang dapat mengubah data pejabat penandatangan.' });
      return true;
    }
    try {
      const body = await readBody(req);
      if (Array.isArray(body.pejabatPenandatangan)) {
        db.pejabatPenandatangan = body.pejabatPenandatangan;
        saveDb(db);
      }
      sendJson(res, 200, { pejabatPenandatangan: db.pejabatPenandatangan });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  // Upload photo for Foto Kegiatan SPPD
  if (pathname === '/api/uploads' && method === 'POST') {
    try {
      const body = await readBody(req);
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
      if (!match) {
        sendJson(res, 400, { error: 'Format gambar tidak valid. Gunakan JPG, PNG, atau WEBP.' });
        return true;
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const filename = `kegiatan-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      if (IS_VERCEL) {
        // On serverless Vercel, return the compressed data URL directly so photos persist reliably
        sendJson(res, 201, { url: dataUrl, filename });
        return true;
      }
      const buffer = Buffer.from(match[2], 'base64');
      ensureDirs();
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      sendJson(res, 201, { url: `/api/uploads/${filename}`, filename });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  // SPJ CRUD with strict Bidang RBAC
  if (pathname === '/api/spj' && method === 'GET') {
    const isAdmin = sessionUser.role === 'admin_sekretariat';
    const filterBidang = urlObj.searchParams.get('bidangId');
    let list = db.spjList;
    if (!isAdmin) {
      list = list.filter((s) => s.bidangId === sessionUser.bidangId);
    } else if (filterBidang && filterBidang !== 'all') {
      list = list.filter((s) => s.bidangId === filterBidang);
    }
    // Sort newest first
    list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    sendJson(res, 200, { spjList: list });
    return true;
  }

  if (pathname === '/api/spj' && method === 'POST') {
    try {
      const body = await readBody(req);
      const targetBidang =
        sessionUser.role === 'admin_sekretariat' && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const bidangObj = BIDANG_LIST.find((b) => b.id === targetBidang) || BIDANG_LIST[0];
      const isBupati = body.penandatanganId === 'bupati';
      const tanggalSurat = body.tanggalSurat || new Date().toISOString().slice(0, 10);
      const autoNo = generateNomor(db, targetBidang, tanggalSurat, isBupati);

      if (!Array.isArray(body.pegawai) || body.pegawai.length === 0) {
        sendJson(res, 400, { error: 'Minimal 1 nama pegawai harus dimasukkan.' });
        return true;
      }
      if (!String(body.peruntukan || '').trim()) {
        sendJson(res, 400, { error: 'Peruntukan / maksud perjalanan dinas wajib diisi.' });
        return true;
      }

      const now = new Date().toISOString();
      const newSpj = {
        id: `spj-${crypto.randomUUID().slice(0, 8)}`,
        bidangId: targetBidang,
        nomorST: String(body.nomorST || '').trim() || autoNo.nomorST,
        nomorSPPD: String(body.nomorSPPD || '').trim() || autoNo.nomorSPPD,
        tanggalSurat,
        penandatanganId: body.penandatanganId || 'kadishub',
        srikandiStatus: isBupati ? body.srikandiStatus || 'menunggu_pengajuan' : 'tidak_perlu',
        srikandiNomor: isBupati ? String(body.srikandiNomor || '').trim() : '',
        pegawai: body.pegawai,
        tanggalBerangkat: body.tanggalBerangkat || tanggalSurat,
        tanggalKembali: body.tanggalKembali || body.tanggalBerangkat || tanggalSurat,
        jamPelaksanaan: String(body.jamPelaksanaan || '08.00 WIB s.d. Selesai').trim(),
        peruntukan: String(body.peruntukan || '').trim(),
        tempatBerangkat: String(body.tempatBerangkat || 'Kantor Dinas Perhubungan').trim(),
        tempatTujuan: String(body.tempatTujuan || 'Sesuai Lokasi Kegiatan').trim(),
        alatAngkut: String(body.alatAngkut || 'Kendaraan Dinas Roda 4').trim(),
        dasarSurat:
          String(body.dasarSurat || '').trim() ||
          `DPA Dinas Perhubungan Tahun Anggaran ${new Date().getFullYear()} ${bidangObj.nama}`,
        kodeRekening: String(body.kodeRekening || bidangObj.kodeRekening).trim(),
        rincianBiaya: body.rincianBiaya || {
          uangHarianPerOrang: 150000,
          jumlahHari: 1,
          transportTotal: 100000,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [{ uraian: 'Transport Lokal / BBM PP', jumlah: 100000 }],
        },
        laporanHasil: body.laporanHasil || {
          pendahuluan: `Berdasarkan Surat Tugas untuk melaksanakan ${String(body.peruntukan || '').trim()}, telah dilaksanakan perjalanan dinas dengan hasil sebagai berikut.`,
          hasilKegiatan: [
            `Pelaksanaan kegiatan "${String(body.peruntukan || '').trim()}" berjalan dengan baik dan lancar.`,
            'Koordinasi dengan pihak terkait di lokasi tujuan telah dilaksanakan sesuai jadwal.',
          ],
          kesimpulan: 'Seluruh rangkaian kegiatan perjalanan dinas telah terlaksana sesuai maksud dan tujuan penugasan.',
          saran: 'Hasil kegiatan agar ditindaklanjuti sesuai kewenangan bidang terkait.',
        },
        fotoKegiatan: Array.isArray(body.fotoKegiatan) ? body.fotoKegiatan : [],
        statusVerifikasi: isBupati ? 'menunggu_srikandi' : 'proses',
        catatanVerifikasi: isBupati
          ? 'Penandatangan Bupati — wajib mengurus Surat Tugas melalui Aplikasi SRIKANDI.'
          : '',
        createdBy: sessionUser.nama,
        createdAt: now,
        updatedAt: now,
      };

      db.spjList.unshift(newSpj);
      saveDb(db);
      sendJson(res, 201, { spj: newSpj });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/spj/') && method === 'PUT') {
    const id = pathname.replace('/api/spj/', '');
    const idx = db.spjList.findIndex((s) => s.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data SPJ tidak ditemukan.' });
      return true;
    }
    const existing = db.spjList[idx];
    const isAdmin = sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak. Anda hanya dapat mengubah SPJ bidang Anda sendiri.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const isBupati = (body.penandatanganId ?? existing.penandatanganId) === 'bupati';
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        bidangId: existing.bidangId,
        srikandiStatus: isBupati ? body.srikandiStatus || existing.srikandiStatus || 'menunggu_pengajuan' : 'tidak_perlu',
        updatedAt: new Date().toISOString(),
      };
      // Non-admin cannot self-approve terverifikasi
      if (!isAdmin && body.statusVerifikasi === 'terverifikasi') {
        updated.statusVerifikasi = existing.statusVerifikasi;
      }
      db.spjList[idx] = updated;
      saveDb(db);
      sendJson(res, 200, { spj: updated });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/spj/') && method === 'DELETE') {
    const id = pathname.replace('/api/spj/', '');
    const idx = db.spjList.findIndex((s) => s.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data SPJ tidak ditemukan.' });
      return true;
    }
    const existing = db.spjList[idx];
    const isAdmin = sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak. Anda hanya dapat menghapus SPJ bidang Anda sendiri.' });
      return true;
    }
    db.spjList.splice(idx, 1);
    saveDb(db);
    sendJson(res, 200, { ok: true });
    return true;
  }

  sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
  return true;
}
