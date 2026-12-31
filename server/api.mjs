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
    id: 'sekretariat',
    kode: 'SEK',
    nama: 'Sekretariat',
    singkatan: 'Sekretariat',
    deskripsi: 'Perencanaan, keuangan, umum, kepegawaian, dan verifikasi SPJ seluruh bidang.',
    color: '#1E5AA8',
    accent: '#15417D',
    kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
    subKegiatan: 'Administrasi Umum Perangkat Daerah & Penatausahaan Keuangan',
  },
  {
    id: 'lalulintas',
    kode: 'LL',
    nama: 'Bidang Lalu Lintas',
    singkatan: 'Lalu Lintas',
    deskripsi: 'Pengamanan, pengaturan & rekayasa lalu lintas, APILL, dan perlengkapan jalan.',
    color: '#FFD147',
    accent: '#E0A800',
    kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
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
    kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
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
    kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
    subKegiatan: 'Pengujian Berkala Kendaraan Bermotor & Keselamatan Jalan',
  },
];

const DEFAULT_DASAR_SURAT = [
  'Undang-Undang No. 22 Tahun 2009 tentang Lalu Lintas dan Angkutan Jalan;',
  'Peraturan Daerah Kabupaten Lampung Selatan Nomor 7 Tahun 2016 tentang Pembentukan dan Susunan Perangkat Daerah Kabupaten Lampung Selatan sebagaimana telah diubah dengan Peraturan Daerah Kabupaten Lampung Selatan Nomor 10 Tahun 2020;',
];

function createInitialDb() {
  const secret = SIGNING_SECRET;
  const defaultPass = hashPassword('dishub123');

  return {
    secret,
    dasarSuratPerBidang: {
      lalulintas: [...DEFAULT_DASAR_SURAT],
      angkutan: [...DEFAULT_DASAR_SURAT],
      tspk: [...DEFAULT_DASAR_SURAT],
      sekretariat: [...DEFAULT_DASAR_SURAT],
    },
    instansi: {
      pemerintah: 'PEMERINTAH KABUPATEN LAMPUNG SELATAN',
      kabupaten: 'KABUPATEN LAMPUNG SELATAN',
      dinas: 'DINAS PERHUBUNGAN',
      alamat: 'Jl. Raden Inten II – Kalianda',
      alamatSetda: 'Jalan Zainal Abidin Pagaralam No. 1 Kalianda Lampung Selatan 35513',
      teleponSetda: 'Telp (0727) 322070, 322068, 322069, 322300 Fax (0727) 32234',
      telepon: '(0727) 322070',
      email: 'dishub@lampungselatankab.go.id',
      website: 'lampungselatankab.go.id',
      kotaKedudukan: 'Kalianda',
      kodePos: '35513',
      srikandiUrl: 'https://srikandi.arsip.go.id',
      bendahara: {
        nama: 'GEDE MADE MARDITA, MSP, A.Md',
        nip: '19860501 201503 1 001',
        jabatan: 'Bendahara Pengeluaran',
      },
      ppkKeuangan: {
        nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
        nip: '19971111 202102 1 001',
        jabatan: 'Pejabat Penatausahaan Keuangan',
        pangkat: 'Penata Muda Tk. I (III/b)',
      },
      pptk: {
        sekretariat: { nama: 'Sekretaris Dinas Perhubungan', nip: '-', jabatan: 'Sekretaris' },
        lalulintas: { nama: 'AGUS KURNIAWAN, S.T', nip: '19780809 200901 1 003', jabatan: 'Kepala Bidang Lalu Lintas' },
        angkutan: { nama: 'Kepala Bidang Angkutan', nip: '-', jabatan: 'PPTK Bidang Angkutan' },
        tspk: { nama: 'Kepala Bidang TSPK', nip: '-', jabatan: 'PPTK Bidang TSPK' },
      },
    },
    pejabatPenandatangan: [
      {
        id: 'bupati',
        jabatanLabel: 'Bupati',
        jabatanResmi: 'BUPATI LAMPUNG SELATAN',
        atasNama: '',
        nama: 'Bupati Lampung Selatan',
        pangkat: '',
        nip: '',
        kopJenis: 'bupati',
        useSrikandi: true,
        keterangan: 'Wajib diurus & ditandatangani secara elektronik melalui Aplikasi SRIKANDI.',
      },
      {
        id: 'sekda',
        jabatanLabel: 'Sekretaris Daerah',
        jabatanResmi: 'Sekretaris Daerah Kabupaten Lampung Selatan',
        atasNama: 'a.n. Bupati Lampung Selatan',
        nama: 'Sekretaris Daerah Kabupaten Lampung Selatan',
        pangkat: 'Pembina Utama Madya (IV/d)',
        nip: '-',
        kopJenis: 'setda',
        useSrikandi: false,
        keterangan: 'Penandatanganan melalui Sekretariat Daerah Kabupaten Lampung Selatan.',
      },
      {
        id: 'asisten_ekbang',
        jabatanLabel: 'Asisten Bidang Ekonomi dan Pembangunan',
        jabatanResmi: 'Asisten Perekonomian dan Pembangunan\nSekretariat Daerah Kabupaten Lampung Selatan',
        atasNama: '',
        nama: 'Dr. Tri Umaryani, S.P., M.Si.',
        pangkat: 'Pembina Utama Muda (IV/c)',
        nip: '19751229 199902 2 001',
        kopJenis: 'setda',
        useSrikandi: false,
        keterangan: 'Asisten Perekonomian dan Pembangunan Setdakab Lampung Selatan.',
      },
      {
        id: 'kadishub',
        jabatanLabel: 'Kepala Dinas Perhubungan',
        jabatanResmi: 'KEPALA DINAS PERHUBUNGAN\nKABUPATEN LAMPUNG SELATAN',
        atasNama: '',
        nama: 'DJUANDA, S.H., M.M.',
        pangkat: 'Pembina (IV/a)',
        nip: '19760514 200902 1 001',
        kopJenis: 'dishub',
        useSrikandi: false,
        keterangan: 'Kepala Dinas Perhubungan / PPK Kabupaten Lampung Selatan.',
      },
    ],
    users: [
      {
        id: 'u-super',
        username: 'admin',
        password: 'admin123',
        passwordHash: hashPassword('admin123'),
        nama: 'Admin Utama SI-JALAN',
        bidangId: 'sekretariat',
        role: 'super_admin',
        status: 'Aktif',
      },
      {
        id: 'u-sek',
        username: 'sekretariat',
        password: 'dishub123',
        passwordHash: defaultPass,
        nama: 'Sekretariat',
        bidangId: 'sekretariat',
        role: 'admin_sekretariat',
        status: 'Aktif',
      },
      {
        id: 'u-ll',
        username: 'lalulintas',
        password: 'dishub123',
        passwordHash: defaultPass,
        nama: 'Bidang Lalu Lintas',
        bidangId: 'lalulintas',
        role: 'bidang',
        status: 'Aktif',
      },
      {
        id: 'u-ang',
        username: 'angkutan',
        password: 'dishub123',
        passwordHash: defaultPass,
        nama: 'Bidang Angkutan',
        bidangId: 'angkutan',
        role: 'bidang',
        status: 'Aktif',
      },
      {
        id: 'u-tspk',
        username: 'tspk',
        password: 'dishub123',
        passwordHash: defaultPass,
        nama: 'Bidang TSPK',
        bidangId: 'tspk',
        role: 'bidang',
        status: 'Aktif',
      },
    ],
    pegawai: [
      {
        id: 'peg-sek-1',
        nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
        nip: '19971111 202102 1 001',
        pangkat: 'Penata Muda Tk. I (III/b)',
        jabatan: 'Kasubag Perencanaan dan Keuangan',
        tanggalLahir: '11 November 1997',
        bidangId: 'sekretariat',
      },
      {
        id: 'peg-sek-2',
        nama: 'RAYDIMAS DARMADILLAH, S.T',
        nip: '20000726 202203 1 004',
        pangkat: 'Penata Muda (III/a)',
        jabatan: 'Pelaksana',
        tanggalLahir: '26 Juli 2000',
        bidangId: 'sekretariat',
      },
      {
        id: 'peg-ll-1',
        nama: 'AGUS KURNIAWAN, S.T',
        nip: '19780809 200901 1 003',
        pangkat: 'Pembina (IV/a)',
        jabatan: 'Kepala Bidang Lalu Lintas',
        tanggalLahir: '09 Agustus 1978',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-2',
        nama: 'SEPTRIAN GIRIARDI, S.A.P',
        nip: '19830904 200501 1 003',
        pangkat: 'Penata Tk.I (III/d)',
        jabatan: 'Analis Kebijakan Ahli Muda',
        tanggalLahir: '04 September 1983',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-3',
        nama: 'ISMANUDIN, SE., MM',
        nip: '-',
        pangkat: 'Penata (III/c)',
        jabatan: 'Pelaksana',
        tanggalLahir: '04 September 1983',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-4',
        nama: 'M. ALHAFIZH WIRAJAYA, S.T',
        nip: '-',
        pangkat: 'Penata Muda (III/a)',
        jabatan: 'Pelaksana',
        tanggalLahir: '25 Maret 2000',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-5',
        nama: 'BAYU ISMOYO SETO, A.Md.Tra',
        nip: '-',
        pangkat: 'Pengatur (II/c)',
        jabatan: 'Pelaksana',
        tanggalLahir: '11 Mei 2001',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-6',
        nama: 'NURUL FAJRI',
        nip: '-',
        pangkat: 'Penata Muda Tk.I (III/b)',
        jabatan: 'Pelaksana',
        tanggalLahir: '-',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ll-7',
        nama: 'M. RIDHO FARIS PAMBUDI, A.Md.Tra',
        nip: '-',
        pangkat: 'Pengatur (II/c)',
        jabatan: 'Pelaksana',
        tanggalLahir: '05 September 2000',
        bidangId: 'lalulintas',
      },
      {
        id: 'peg-ang-1',
        nama: 'Fajar Nugroho, S.E.',
        nip: '19870918 201001 1 012',
        pangkat: 'Penata Tk. I (III/d)',
        jabatan: 'Analis Angkutan Darat',
        tanggalLahir: '18 September 1987',
        bidangId: 'angkutan',
      },
      {
        id: 'peg-tspk-1',
        nama: 'Wahyu Hidayat, A.Md.PKB.',
        nip: '19890425 201402 1 003',
        pangkat: 'Penata (III/c)',
        jabatan: 'Penguji Kendaraan Bermotor Penyelia',
        tanggalLahir: '25 April 1989',
        bidangId: 'tspk',
      },
    ],
    spjList: [
      {
        id: 'spj-sample-sek-1',
        bidangId: 'sekretariat',
        nomorST: '00.1.2.3/          /IV.14/2026',
        nomorSPPD: '00.1.2.3/          /IV.14/2026',
        tanggalSurat: '2026-10-19',
        penandatanganId: 'asisten_ekbang',
        srikandiStatus: 'tidak_perlu',
        srikandiNomor: '',
        pegawai: [
          {
            id: 'peg-sek-1',
            nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
            nip: '19971111 202102 1 001',
            pangkat: 'Penata Muda Tk. I (III/b)',
            jabatan: 'Kasubag Perencanaan dan Keuangan',
            tanggalLahir: '11 November 1997',
          },
          {
            id: 'peg-sek-2',
            nama: 'RAYDIMAS DARMADILLAH, S.T',
            nip: '20000726 202203 1 004',
            pangkat: 'Penata Muda (III/a)',
            jabatan: 'Pelaksana',
            tanggalLahir: '26 Juli 2000',
          },
        ],
        tanggalBerangkat: '2026-10-20',
        tanggalKembali: '2026-10-20',
        jamPelaksanaan: '08.30 WIB s/d Selesai',
        peruntukan: 'Rapat koordinasi terbaru terkait persiapan pembangunan PSEL (Pengolahan Sampah Menjadi Energi Listrik) Lampung Raya',
        tempatBerangkat: 'Kalianda',
        tempatTujuan: 'Dinas Lingkungan Hidup Prov. Lampung (Bandar Lampung)',
        alatAngkut: 'Kendaraan Dinas Roda 4',
        tingkatBiaya: 'Tingkat A',
        dasarSurat: DEFAULT_DASAR_SURAT.join('\n'),
        dasarSuratList: [...DEFAULT_DASAR_SURAT],
        keteranganST: [
          'Berpakaian Dinas Lengkap;',
          'Berkoordinasi dengan instansi terkait;',
          'Melaksanakan tugas dengan penuh rasa tanggung jawab;',
          'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
        ],
        kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
        rincianBiaya: {
          uangHarianPerOrang: 380000,
          jumlahHari: 1,
          transportTotal: 0,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [],
        },
        laporanHasil: {
          agenda: 'Persiapan Pembangunan Fasilitas Pengolahan Sampah Menjadi Energi Listrik (PSEL) Lampung Raya',
          instansiPenyelenggara: 'Dinas Lingkungan Hidup',
          waktuSesi: [
            '09.00 – 12.00 WIB (Sesi Rapat Koordinasi)',
            '13.30 – 16.30 WIB (Sesi Tinjauan Lapangan)',
          ],
          tempatRapat: 'Ruang Rapat Utama Dinas Lingkungan Hidup',
          lokasiTinjauan: 'Calon Tapak Pembangunan PSEL & Akses Koridor TPA Regional Lampung Raya',
          pimpinanRapat: 'Kepala Dinas Lingkungan Hidup Prov Lampung',
          pesertaHadir: [
            {
              kategori: 'Unsur Pemerintah Daerah:',
              daftar: [
                'Dinas Lingkungan Hidup (Kepala Dinas, Bidang Pengelolaan Sampah & Limbah B3, Bidang Tata Lingkungan).',
                'Badan Perencanaan Pembangunan Daerah (Bappeda).',
                'Dinas Pekerjaan Umum dan Penataan Ruang (PUPR).',
                'Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu (DPMPTSP).',
                'Badan Pengelola Keuangan dan Aset Daerah (BPKAD).',
                'Bagian Hukum & Kerjasama Sekretariat Daerah.',
              ],
            },
            {
              kategori: 'Mitra Kerja & Pemangku Kepentingan Terkait:',
              daftar: [
                'Perwakilan PT PLN (Persero) Unit Induk Distribusi / Transmisi.',
                'Tim Ahli / Konsultan Kelayakan (Feasibility Study) & AMDAL PSEL.',
                'Pemerintah Daerah Kab. Lampung Selatan (Dishub, Dinas PUPR, DLH).',
                'Camat Jati Agung.',
              ],
            },
          ],
          poinPembahasan: [
            {
              judul: 'Kepastian Pasokan Bahan Baku dan Komitmen Antardaerah',
              uraian:
                'Total estimasi volume timbulan sampah wilayah aglomerasi Lampung Raya mencapai target minimal keekonomian operasional insinerator/gasifikasi (minimal 1.000–1.200 ton/hari).\n\nDiperlukan pembaruan Perjanjian Kerja Sama (PKS) antarkabupaten/kota penyangga terkait kuota harian sampah, titik timbang, serta kesepakatan skema kompensasi jasa pengolahan (tipping fee).',
            },
            {
              judul: 'Kesiapan Legalitas, Tata Ruang, dan Lingkungan',
              uraian:
                'Kesesuaian Kegiatan Pemanfaatan Ruang (KKPR) untuk calon tapak fasilitas pengolahan limbah energi terbarukan telah sesuai dengan revisi RTRW.\n\nPenyusunan dokumen Analisis Mengenai Dampak Lingkungan (AMDAL) terintegrasi serta Kajian Lingkungan Hidup Strategis (KLHS) memasuki tahap penyempurnaan kerangka acuan (Scoping), khususnya mitigasi emisi gas buang (dioksin/furan) dan penanganan lindi (leachate).',
            },
            {
              judul: 'Skema Pendanaan dan Kemitraan (KPBU / Swasta)',
              uraian:
                'Penegasan struktur proyek mengacu pada skema Kerjasama Pemerintah dan Badan Usaha (KPBU) dengan penjaminan pemerintah.\n\nVerifikasi klausul Power Purchase Agreement (PPA) / Perjanjian Jual Beli Listrik (PJBL) bersama PT PLN dengan batas tarif listrik sesuai regulasi percepatan pengolahan sampah berbasis energi terbarukan.',
            },
          ],
          bagianTambahan: [
            {
              judul: 'Catatan Hasil Tinjauan Lapangan (Site Visit)',
              isi: 'Sesi tinjauan lapangan difokuskan pada pengecekan fisik calon lahan proyek, akses logistik armada truk sampah, serta titik interkoneksi jaringan listrik.\n\nDaya Dukung dan Batas Tapak: Lahan yang disiapkan memiliki luas efektif yang memadai untuk area proses termal, fasilitas pemilahan (pre-treatment), fly ash & bottom ash (FABA) storage, instalasi pengolahan air lindi (IPAL), dan sabuk hijau (green belt / buffer zone). Kondisi batas lahan aman dari sempadan sungai aktif dan tidak berada di kawasan resapan kritis.\n\nAksesibilitas dan Rekayasa Lalu Lintas: Jalan poros penghubung dari jalur lintas utama menuju lokasi memerlukan pelebaran badan jalan minimal 2 meter pada titik belok tertentu dan penguatan struktur perkerasan guna menahan beban muatan sumbu terberat (MST) dari armada truk compactor.\n\nTitik Evakuasi Daya (Grid PLN): Jarak bentang calon gardu PSEL menuju Saluran Udara Tegangan Tinggi/Menengah (SUTT/SUTM) terdekat relatif efisien (kurang dari 5 km), sehingga menekan biaya transmisi interkoneksi jaringan listrik ke gardu induk PLN.\n\nInteraksi Sosial dan Buffer Permukiman: Terdapat radius pengaman alami lebih dari 500 meter ke permukiman penduduk terdekat. Disarankan penguatan zona penyangga vegetasi rimbun untuk mengantisipasi potensi dispersi bau dan kebisingan selama masa konstruksi maupun operasional.',
            },
          ],
          pendahuluan: 'Pelaksanaan rapat koordinasi persiapan pembangunan fasilitas Pengolahan Sampah Menjadi Energi Listrik (PSEL) Lampung Raya.',
          hasilKegiatan: [
            'Kepastian pasokan bahan baku dan komitmen antardaerah terkait target minimal keekonomian operasional (1.000–1.200 ton/hari).',
            'Kesiapan legalitas, tata ruang (KKPR sesuai revisi RTRW), dan penyempurnaan AMDAL serta KLHS terintegrasi.',
            'Skema pendanaan dan kemitraan mengacu pada skema KPBU serta verifikasi klausul PPA bersama PT PLN.',
          ],
          kesimpulan: 'Koordinasi dan tinjauan lapangan berjalan lancar; perlu pelebaran jalan poros minimal 2 meter pada titik belok tertentu untuk armada compactor.',
          saran: 'Menindaklanjuti dukungan rekayasa lalu lintas serta koordinasi berkelanjutan bersama Bappeda, DLH, dan Dinas PUPR.',
        },
        fotoKegiatan: [],
        statusVerifikasi: 'terverifikasi',
        catatanVerifikasi: 'Berkas sesuai format resmi Pemkab Lampung Selatan.',
        createdBy: 'Admin Sekretariat (Koordinator)',
        createdAt: '2026-10-19T08:00:00.000Z',
        updatedAt: '2026-10-20T15:00:00.000Z',
      },
      {
        id: 'spj-sample-ll-1',
        bidangId: 'lalulintas',
        nomorST: '00.1.2.3/          /IV.14/2026',
        nomorSPPD: '00.1.2.3/          /IV.14/2026',
        tanggalSurat: '2026-09-22',
        penandatanganId: 'kadishub',
        srikandiStatus: 'tidak_perlu',
        srikandiNomor: '',
        pegawai: [
          {
            id: 'peg-ll-1',
            nama: 'AGUS KURNIAWAN, S.T',
            nip: '19780809 200901 1 003',
            pangkat: 'Pembina (IV/a)',
            jabatan: 'Kepala Bidang Lalu Lintas',
            tanggalLahir: '09 Agustus 1978',
          },
          {
            id: 'peg-ll-3',
            nama: 'ISMANUDIN, SE., MM',
            nip: '-',
            pangkat: 'Penata (III/c)',
            jabatan: 'Pelaksana',
            tanggalLahir: '04 September 1983',
          },
          {
            id: 'peg-ll-4',
            nama: 'M. ALHAFIZH WIRAJAYA, S.T',
            nip: '-',
            pangkat: 'Penata Muda (III/a)',
            jabatan: 'Pelaksana',
            tanggalLahir: '25 Maret 2000',
          },
          {
            id: 'peg-ll-5',
            nama: 'BAYU ISMOYO SETO, A.Md.Tra',
            nip: '-',
            pangkat: 'Pengatur (II/c)',
            jabatan: 'Pelaksana',
            tanggalLahir: '11 Mei 2001',
          },
        ],
        tanggalBerangkat: '2026-09-22',
        tanggalKembali: '2026-09-22',
        jamPelaksanaan: '08.00 WIB s/d Selesai',
        peruntukan: 'Melaksanakan Pengamanan dan Pengaturan Lalu Lintas pada Kegiatan Bupati Menghadiri Acara Penutupan Maulid Arba’in Kecamatan Natar yang ke-V Tahun 1448 H/2026 M',
        tempatBerangkat: 'Kalianda',
        tempatTujuan: 'Kec. Natar',
        alatAngkut: 'BE 1249 DZ',
        tingkatBiaya: 'Tingkat A',
        dasarSurat: DEFAULT_DASAR_SURAT.join('\n'),
        dasarSuratList: [...DEFAULT_DASAR_SURAT],
        keteranganST: [
          'Berpakaian Dinas Lengkap;',
          'Berkoordinasi dengan instansi terkait;',
          'Melaksanakan tugas dengan penuh rasa tanggung jawab;',
          'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
        ],
        kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
        rincianBiaya: {
          uangHarianPerOrang: 150000,
          jumlahHari: 1,
          transportTotal: 0,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [],
        },
        laporanHasil: {
          instansiPenyelenggara: 'Pemerintah Kabupaten Lampung Selatan',
          pimpinanRapat: 'Kepala Bidang Lalu Lintas',
          pendahuluan: 'Pelaksanaan pengamanan dan pengaturan lalu lintas pada kegiatan Bupati menghadiri Acara Penutupan Maulid Arba’in di Kecamatan Natar.',
          hasilKegiatan: [
            'Pengaturan arus lalu lintas di sekitar lokasi acara Ponpes Darul Ma’arif Desa Banjar Negeri berjalan aman dan lancar.',
            'Koordinasi pengawalan dan kantong parkir kendaraan tamu undangan terlaksana dengan tertib.',
          ],
          kesimpulan: 'Seluruh rangkaian pengamanan lalu lintas berjalan aman, tertib, dan terkendali.',
          saran: 'Tetap menjaga koordinasi lintas sektor bersama Polsek dan Satpol PP setempat.',
        },
        fotoKegiatan: [],
        statusVerifikasi: 'terverifikasi',
        catatanVerifikasi: 'Lengkap.',
        createdBy: 'Admin Bidang Lalu Lintas',
        createdAt: '2026-09-22T07:00:00.000Z',
        updatedAt: '2026-09-22T18:00:00.000Z',
      },
    ],
    lemburList: [
      {
        id: 'lmb-sample-sek-1',
        bidangId: 'sekretariat',
        nomorSPT: '00.1.2.3/          /IV.14/2026',
        tanggalSurat: '2026-12-28',
        penandatanganId: 'kadishub',
        srikandiStatus: 'tidak_perlu',
        srikandiNomor: '',
        tanggalMulai: '2026-12-28',
        tanggalSelesai: '2026-12-28',
        jamMulai: '16.00',
        jamSelesai: '19.00',
        jumlahHari: 1,
        jamPerHari: 3,
        jadwalHarian: [
          {
            tanggal: '2026-12-28',
            jamMulai: '16.00',
            jamSelesai: '19.00',
            jumlahJam: 3,
            isLibur: false,
            pakaiTarifBiasa: false,
          },
        ],
        penanggungJawabJabatan: 'Sekretaris',
        penanggungJawabNama: 'Sekretaris Dinas Perhubungan',
        penanggungJawabNip: '-',
        peruntukan: 'Penyelesaian Laporan Keuangan Akhir Tahun & Rekapitulasi SPJ Semester II Tahun Anggaran 2026',
        lokasi: 'Kantor Dinas Perhubungan Kab. Lampung Selatan',
        dasarSuratList: [...DEFAULT_DASAR_SURAT],
        keteranganSPT: [
          'Berpakaian Dinas Lengkap;',
          'Melaksanakan tugas lembur dengan penuh rasa tanggung jawab;',
          'Mengisi daftar hadir kerja lembur dan melampirkan dokumentasi kegiatan;',
          'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
        ],
        kodeRekening: '2.15.01.2.06.09.5.1.02.02.01.0071',
        subKegiatan: 'Koordinasi dan Penyusunan Laporan Keuangan Akhir Tahun SKPD',
        tanggalMerah: false,
        pakaiTarifLibur2x: true,
        pakaiUangMakan: false,
        uangMakanDefault: 35000,
        pakaiPph: true,
        pegawai: [
          {
            id: 'peg-sek-1',
            nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
            nip: '19971111 202102 1 001',
            pangkat: 'Penata Muda Tk. I (III/b)',
            jabatan: 'Kasubag Perencanaan dan Keuangan',
            tanggalLahir: '11 November 1997',
            bidangId: 'sekretariat',
            jumlahJam: 3,
            tarifPerJam: 20000,
            uangMakan: 0,
            pphPersen: 5,
          },
          {
            id: 'peg-sek-2',
            nama: 'RAYDIMAS DARMADILLAH, S.T',
            nip: '20000726 202203 1 004',
            pangkat: 'Penata Muda (III/a)',
            jabatan: 'Pelaksana',
            tanggalLahir: '26 Juli 2000',
            bidangId: 'sekretariat',
            jumlahJam: 3,
            tarifPerJam: 20000,
            uangMakan: 0,
            pphPersen: 5,
          },
        ],
        fotoLembur: [],
        statusVerifikasi: 'terverifikasi',
        createdBy: 'Admin Sekretariat (Koordinator)',
        createdAt: '2026-12-28T09:00:00.000Z',
        updatedAt: '2026-12-28T19:30:00.000Z',
      },
    ],
    notaDinasList: [
      {
        id: 'nd-sample-sek-1',
        bidangId: 'sekretariat',
        nomorNota: '900/          /IV.14/2026',
        kodeKlasifikasi: '900',
        nomorUrut: '          ',
        kodeOpd: 'IV.14',
        tanggalNota: '2026-12-30',
        bulanPencairan: 12,
        tahunAnggaran: 2026,
        sifat: 'Penting',
        lampiran: '1 (satu) berkas',
        hal: 'Usulan Pencairan Dana Belanja Perjalanan Dinas (SPPD) dan Belanja Lembur',
        ythTujuan: 'Pengguna Anggaran / Kuasa Pengguna Anggaran (PA/KPA) Dinas Perhubungan Kab. Lampung Selatan',
        dariPengirim: 'Pejabat Pelaksana Teknis Kegiatan (PPTK) Sub Kegiatan Koordinasi dan Penyusunan Laporan Keuangan Akhir Tahun SKPD — Sekretariat',
        tembusan: [
          'Pejabat Penatausahaan Keuangan (PPK-SKPD)',
          'Bendahara Pengeluaran',
        ],
        namaSubKegiatan: 'Koordinasi dan Penyusunan Laporan Keuangan Akhir Tahun SKPD',
        mekanismeDefault: 'GU',
        rincianBelanja: [
          {
            id: 'item-1',
            kodeRekening: '2.15.01.2.06.09.5.1.02.04.01.0001',
            jenisBelanja: 'Belanja Perjalanan Dinas (SPPD)',
            uraian: 'Perjalanan Dinas Dalam/Luar Daerah Bulan Desember 2026',
            mekanisme: 'GU',
            jumlah: 760000,
          },
          {
            id: 'item-2',
            kodeRekening: '2.15.01.2.06.09.5.1.02.02.01.0071',
            jenisBelanja: 'Belanja Lembur',
            uraian: 'Uang Lembur dan Uang Makan Lembur Bulan Desember 2026',
            mekanisme: 'GU',
            jumlah: 254000,
          },
        ],
        pptkNama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
        pptkNip: '19971111 202102 1 001',
        pptkPangkat: 'Penata Muda Tk. I (III/b)',
        pptkJabatan: 'Pejabat Pelaksana Teknis Kegiatan (PPTK)',
        createdBy: 'Admin Sekretariat (Koordinator)',
        createdAt: '2026-12-30T08:00:00.000Z',
        updatedAt: '2026-12-30T08:00:00.000Z',
      },
    ],
  };
}

const DEFAULT_DPA_BELANJA = [
  {
    id: 'dpa-def-1',
    kodeRekening: '5.1.02.04.01.0001',
    jenisBelanja: 'Belanja Perjalanan Dinas Biasa',
    uraianRincian: 'Belanja Perjalanan Dinas Biasa (Luar Daerah / Provinsi)',
    subKegiatan: 'Penyelenggaraan Administrasi & Operasional Perangkat Daerah',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-2',
    kodeRekening: '5.1.02.04.01.0003',
    jenisBelanja: 'Belanja Perjalanan Dinas Dalam Kota',
    uraianRincian: 'Belanja Perjalanan Dinas Dalam Daerah (Kecamatan Kab. Lampung Selatan)',
    subKegiatan: 'Penyelenggaraan Administrasi & Operasional Perangkat Daerah',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-3',
    kodeRekening: '5.1.02.02.01.0071',
    jenisBelanja: 'Belanja Lembur',
    uraianRincian: 'Belanja Uang Lembur dan Uang Makan Lembur PNS/PPPK',
    subKegiatan: 'Penyelenggaraan Administrasi & Operasional Perangkat Daerah',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-4',
    kodeRekening: '5.1.02.01.01.0024',
    jenisBelanja: 'Belanja Alat/Bahan untuk Kegiatan Kantor - Alat Tulis Kantor',
    uraianRincian: 'Belanja Alat Tulis Kantor (ATK) & Keperluan Administrasi',
    subKegiatan: 'Penyediaan Peralatan dan Perlengkapan Kantor',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-5',
    kodeRekening: '5.1.02.01.01.0052',
    jenisBelanja: 'Belanja Makanan dan Minuman Rapat',
    uraianRincian: 'Belanja Makanan dan Minuman Rapat Koordinasi / Kegiatan',
    subKegiatan: 'Penyelenggaraan Rapat Koordinasi dan Konsultasi SKPD',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-6',
    kodeRekening: '5.1.02.01.01.0004',
    jenisBelanja: 'Belanja Bahan - Bahan Bakar dan Pelumas',
    uraianRincian: 'Belanja Bahan Bakar Minyak (BBM) & Pelumas Kendaraan Dinas Operasional',
    subKegiatan: 'Penyediaan Jasa Pemeliharaan dan Perizinan Kendaraan Dinas',
    bidangId: 'all',
  },
  {
    id: 'dpa-def-7',
    kodeRekening: '5.1.02.01.01.0026',
    jenisBelanja: 'Belanja Alat/Bahan untuk Kegiatan Kantor - Bahan Cetak',
    uraianRincian: 'Belanja Penggandaan, Penjilidan & Bahan Cetak Dokumen',
    subKegiatan: 'Penyediaan Bahan Logistik Kantor',
    bidangId: 'all',
  },
];

function loadDb() {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!parsed.users?.some((u) => u.role === 'super_admin')) {
      parsed.users = [
        {
          id: 'u-super',
          username: 'admin',
          password: 'admin123',
          passwordHash: hashPassword('admin123'),
          nama: 'Admin Utama SI-JALAN',
          bidangId: 'sekretariat',
          role: 'super_admin',
          status: 'Aktif',
        },
        ...(parsed.users || []),
      ];
    }
    parsed.users = (parsed.users || []).map((u) => ({
      ...u,
      password: u.password || (u.role === 'super_admin' ? 'admin123' : 'dishub123'),
      status: u.status || 'Aktif',
    }));
    if (!parsed.dasarSuratPerBidang) {
      parsed.dasarSuratPerBidang = {
        lalulintas: [...DEFAULT_DASAR_SURAT],
        angkutan: [...DEFAULT_DASAR_SURAT],
        tspk: [...DEFAULT_DASAR_SURAT],
        sekretariat: [...DEFAULT_DASAR_SURAT],
      };
    }
    if (!parsed.instansi.ppkKeuangan) {
      parsed.instansi.ppkKeuangan = {
        nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M',
        nip: '19971111 202102 1 001',
        jabatan: 'Pejabat Penatausahaan Keuangan',
        pangkat: 'Penata Muda Tk. I (III/b)',
      };
    }
    if (
      parsed.instansi?.pptk?.sekretariat?.jabatan === 'Kasubag Perencanaan dan Keuangan'
    ) {
      parsed.instansi.pptk.sekretariat = {
        ...parsed.instansi.pptk.sekretariat,
        jabatan: 'Sekretaris',
        ...(parsed.instansi.pptk.sekretariat.nama === 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M'
          ? { nama: 'Sekretaris Dinas Perhubungan', nip: '-' }
          : {}),
      };
    }
    if (!Array.isArray(parsed.lemburList)) {
      parsed.lemburList = createInitialDb().lemburList;
    }
    if (!Array.isArray(parsed.notaDinasList)) {
      parsed.notaDinasList = createInitialDb().notaDinasList;
    }
    if (!Array.isArray(parsed.dpaBelanja) || parsed.dpaBelanja.length === 0) {
      parsed.dpaBelanja = [...DEFAULT_DPA_BELANJA];
    }
    return parsed;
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

// ==================== GOOGLE SHEETS & GOOGLE DRIVE CLOUD BRIDGE ====================
let lastGoogleHydrateMs = 0;
let cloudMetaCache = {
  spreadsheetName: '',
  spreadsheetUrl: '',
  folderName: '',
  folderUrl: '',
  lastSyncedAt: '',
  lastSyncError: '',
};

function getCloudConfig(req, db) {
  const envUrl = String(process.env.GOOGLE_APPS_SCRIPT_URL || '').trim();
  const envToken = String(process.env.GOOGLE_APPS_SCRIPT_TOKEN || 'SIJALAN-DISHUB-LAMSEL-2026').trim();
  if (envUrl) {
    return { scriptUrl: envUrl, secretToken: envToken, source: 'env' };
  }
  const hdrUrl = String(req?.headers?.['x-cloud-script-url'] || '').trim();
  const hdrToken = String(req?.headers?.['x-cloud-script-token'] || 'SIJALAN-DISHUB-LAMSEL-2026').trim();
  if (hdrUrl) {
    return { scriptUrl: hdrUrl, secretToken: hdrToken, source: 'client' };
  }
  const dbUrl = String(db?.cloudConfig?.scriptUrl || '').trim();
  const dbToken = String(db?.cloudConfig?.secretToken || 'SIJALAN-DISHUB-LAMSEL-2026').trim();
  if (dbUrl) {
    return { scriptUrl: dbUrl, secretToken: dbToken, source: 'db' };
  }
  return { scriptUrl: '', secretToken: '', source: 'none' };
}

async function callGoogleAppsScript(cfg, action, extraPayload = {}) {
  if (!cfg || !cfg.scriptUrl) {
    throw new Error('Google Apps Script URL belum dikonfigurasi.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const resp = await fetch(cfg.scriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        token: cfg.secretToken || 'SIJALAN-DISHUB-LAMSEL-2026',
        action,
        ...extraPayload,
      }),
      signal: controller.signal,
    });
    const text = await resp.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        'Respons Google Apps Script bukan JSON. Pastikan Deploy Web App diatur "Who has access: Anyone".'
      );
    }
    if (!data.ok) {
      throw new Error(data.error || 'Google Apps Script mengembalikan error.');
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function normalizePangkatServer(raw) {
  const s = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!s || /^[-–—]+$/.test(s) || /^n\/?a$/i.test(s) || s === '0') {
    return 'PPPK';
  }
  return s.replace(/\bTk\.I\b/g, 'Tk. I');
}

let hydrateInFlight = null;

async function ensureHydratedFromGoogle(req, db, force = false) {
  const cfg = getCloudConfig(req, db);
  if (!cfg.scriptUrl) return false;
  const now = Date.now();
  if (!force && now - lastGoogleHydrateMs < 300000) return false;
  if (!force && hydrateInFlight) {
    return hydrateInFlight;
  }
  const run = (async () => {
    try {
      const res = await callGoogleAppsScript(cfg, 'load_all');
      const g = res.db || {};
      if (Array.isArray(g.spjList) && g.spjList.length > 0) db.spjList = g.spjList;
      if (Array.isArray(g.lemburList) && g.lemburList.length > 0) db.lemburList = g.lemburList;
      if (Array.isArray(g.notaDinasList) && g.notaDinasList.length > 0) db.notaDinasList = g.notaDinasList;
      if (Array.isArray(g.pegawai) && g.pegawai.length > 0) {
        db.pegawai = g.pegawai.map((p) => ({
          ...p,
          pangkat: normalizePangkatServer(p.pangkat),
        }));
      }
      if (Array.isArray(g.dpaBelanja) && g.dpaBelanja.length > 0) db.dpaBelanja = g.dpaBelanja;
      if (Array.isArray(g.users) && g.users.length > 0) {
        db.users = g.users.map((u) => {
          const cleanPass = String(u.password || '').trim();
          const existingLocal = (db.users || []).find((x) => x.id === u.id || x.username === u.username);
          return {
            id: String(u.id || existingLocal?.id || `u-${crypto.randomUUID().slice(0, 6)}`),
            nama: String(u.nama || existingLocal?.nama || u.username).trim(),
            bidangId: u.bidangId || existingLocal?.bidangId || 'sekretariat',
            role: u.role || existingLocal?.role || 'bidang',
            username: String(u.username || '').trim(),
            password: cleanPass || existingLocal?.password || (u.role === 'super_admin' ? 'admin123' : 'dishub123'),
            passwordHash: cleanPass
              ? hashPassword(cleanPass)
              : existingLocal?.passwordHash || hashPassword(u.role === 'super_admin' ? 'admin123' : 'dishub123'),
            status: String(u.status || 'Aktif').trim() || 'Aktif',
            updatedAt: u.updatedAt || existingLocal?.updatedAt || '',
          };
        });
      }
      if (g.instansi && typeof g.instansi === 'object' && g.instansi.dinas) {
        db.instansi = { ...db.instansi, ...g.instansi };
      }
      if (Array.isArray(g.pejabatPenandatangan) && g.pejabatPenandatangan.length > 0) {
        db.pejabatPenandatangan = g.pejabatPenandatangan;
      }
      if (g.dasarSuratPerBidang && typeof g.dasarSuratPerBidang === 'object') {
        db.dasarSuratPerBidang = { ...db.dasarSuratPerBidang, ...g.dasarSuratPerBidang };
      }
      saveDb(db);
      lastGoogleHydrateMs = Date.now();
      cloudMetaCache.lastSyncError = '';
      return true;
    } catch (err) {
      cloudMetaCache.lastSyncError = String(err?.message || err);
      return false;
    } finally {
      hydrateInFlight = null;
    }
  })();
  hydrateInFlight = run;
  return run;
}

function buildBootstrapPayload(db, sessionUser) {
  const isElevated =
    sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
  const allDpa =
    Array.isArray(db.dpaBelanja) && db.dpaBelanja.length > 0
      ? db.dpaBelanja
      : DEFAULT_DPA_BELANJA;
  const visibleDpa =
    sessionUser.role === 'super_admin'
      ? allDpa
      : allDpa.filter(
          (d) => d.bidangId === sessionUser.bidangId || !d.bidangId || d.bidangId === 'all'
        );
  const pegawai = (db.pegawai || []).map((p) => ({
    ...p,
    pangkat: normalizePangkatServer(p.pangkat),
  }));
  const master = {
    bidangList: BIDANG_LIST,
    instansi: db.instansi,
    pejabatPenandatangan: db.pejabatPenandatangan,
    pegawai,
    dpaBelanja: visibleDpa,
    dasarSuratPerBidang: db.dasarSuratPerBidang,
    allPegawaiCount: pegawai.length,
  };
  const scopeList = (arr) => {
    const raw = Array.isArray(arr) ? arr : [];
    const filtered = isElevated ? raw : raw.filter((x) => x.bidangId === sessionUser.bidangId);
    return [...filtered].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  };
  return {
    master,
    spjList: scopeList(db.spjList),
    lemburList: scopeList(db.lemburList),
    notaDinasList: scopeList(db.notaDinasList),
  };
}

async function syncDbToGoogle(req, db) {
  const cfg = getCloudConfig(req, db);
  if (!cfg.scriptUrl) return;
  try {
    const res = await callGoogleAppsScript(cfg, 'sync_db', {
      db: {
        spjList: db.spjList || [],
        lemburList: db.lemburList || [],
        notaDinasList: db.notaDinasList || [],
        pegawai: db.pegawai || [],
        dpaBelanja: db.dpaBelanja || [],
        users: (db.users || []).map((u) => ({
          id: u.id,
          nama: u.nama,
          bidangId: u.bidangId,
          role: u.role,
          username: u.username,
          password: u.password || (u.role === 'super_admin' ? 'admin123' : 'dishub123'),
          status: u.status || 'Aktif',
          updatedAt: u.updatedAt || new Date().toISOString(),
        })),
        instansi: db.instansi || {},
        pejabatPenandatangan: db.pejabatPenandatangan || [],
        dasarSuratPerBidang: db.dasarSuratPerBidang || {},
      },
    });
    cloudMetaCache.lastSyncedAt = res.syncedAt || new Date().toISOString();
    cloudMetaCache.lastSyncError = '';
    lastGoogleHydrateMs = Date.now();
  } catch (err) {
    cloudMetaCache.lastSyncError = String(err?.message || err);
  }
}

async function persistDb(req, db) {
  saveDb(db);
  await syncDbToGoogle(req, db);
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
    const MAX_SIZE = 25 * 1024 * 1024;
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
  const isSuper = user.role === 'super_admin';
  return {
    id: user.id,
    username: user.username,
    nama: user.nama,
    bidangId: user.bidangId,
    bidangNama: isSuper ? 'Admin Utama' : bidang.nama,
    bidangKode: isSuper ? 'ADM' : bidang.kode,
    role: user.role,
    color: isSuper ? '#4FB6F8' : bidang.color,
  };
}

function getTanggalLahirFromNipServer(nipRaw) {
  const BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const digits = String(nipRaw || '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  const year = Number(digits.slice(0, 4));
  const month = Number(digits.slice(4, 6));
  const day = Number(digits.slice(6, 8));
  if (year < 1930 || year > 2020 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${String(day).padStart(2, '0')} ${BULAN[month - 1]} ${year}`;
}

function generateNomor(tanggalSurat) {
  const d = tanggalSurat ? new Date(tanggalSurat) : new Date();
  const year = isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  return {
    nomorST: `00.1.2.3/          /IV.14/${year}`,
    nomorSPPD: `00.1.2.3/          /IV.14/${year}`,
  };
}

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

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

  if (pathname === '/api/auth/login' && method === 'POST') {
    try {
      const body = await readBody(req);
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');

      await ensureHydratedFromGoogle(req, db, false);
      const findAndCheck = () => {
        const u = (db.users || []).find((x) => x.username.toLowerCase() === username);
        if (!u) return { user: null, ok: false };
        const passOk =
          (u.password && password === String(u.password)) ||
          (u.passwordHash && verifyPassword(password, u.passwordHash));
        return { user: u, ok: Boolean(passOk) };
      };

      let match = findAndCheck();
      // Jika gagal login dan Google Sheets aktif, tarik ulang terbaru (antisipasi password baru diubah di Spreadsheet)
      if (!match.ok && getCloudConfig(req, db).scriptUrl) {
        await ensureHydratedFromGoogle(req, db, true);
        match = findAndCheck();
      }

      if (!match.user || !match.ok) {
        sendJson(res, 401, { error: 'Username atau password salah. Silakan coba lagi.' });
        return true;
      }
      if (String(match.user.status || 'Aktif').toLowerCase() === 'nonaktif') {
        sendJson(res, 403, { error: 'Akun ini sedang dinonaktifkan oleh Admin Utama.' });
        return true;
      }
      const user = match.user;
      const bidang = BIDANG_LIST.find((b) => b.id === user.bidangId) || BIDANG_LIST[0];
      const token = signToken(
        { userId: user.id, bidangId: user.bidangId, role: user.role, exp: Date.now() + 7 * 24 * 3600 * 1000 },
        SIGNING_SECRET
      );
      const isSuper = user.role === 'super_admin';
      const sessionUser = {
        id: user.id,
        username: user.username,
        nama: user.nama,
        bidangId: user.bidangId,
        bidangNama: isSuper ? 'Admin Utama' : bidang.nama,
        bidangKode: isSuper ? 'ADM' : bidang.kode,
        role: user.role,
        color: isSuper ? '#4FB6F8' : bidang.color,
      };
      const bootstrap = buildBootstrapPayload(db, sessionUser);
      sendJson(
        res,
        200,
        { user: sessionUser, token, bootstrap },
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

  const sessionUser = getSessionUser(req, db);
  if (!sessionUser) {
    sendJson(res, 401, { error: 'Sesi belum aktif. Silakan login terlebih dahulu.' });
    return true;
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    sendJson(res, 200, { user: sessionUser });
    return true;
  }

  // Hydrate from Google Sheets automatically on cold start (if configured)
  if (!pathname.startsWith('/api/cloud/')) {
    await ensureHydratedFromGoogle(req, db, false);
  }

  // Combined 1-shot bootstrap endpoint (replaces 4 parallel serverless calls with 1 fast call!)
  if (pathname === '/api/bootstrap' && method === 'GET') {
    sendJson(res, 200, buildBootstrapPayload(db, sessionUser));
    return true;
  }

  // ==================== CLOUD BACKUP (GOOGLE SHEETS & GOOGLE DRIVE) ENDPOINTS ====================
  if (pathname === '/api/cloud/status' && method === 'GET') {
    const cfg = getCloudConfig(req, db);
    const isSuper = sessionUser.role === 'super_admin';
    if (cfg.scriptUrl && !cloudMetaCache.spreadsheetUrl && !db.cloudConfig?.spreadsheetUrl) {
      try {
        const ping = await callGoogleAppsScript(cfg, 'ping');
        cloudMetaCache.spreadsheetName = ping.spreadsheetName || '';
        cloudMetaCache.spreadsheetUrl = ping.spreadsheetUrl || '';
        cloudMetaCache.folderName = ping.folderName || '';
        cloudMetaCache.folderUrl = ping.folderUrl || '';
        cloudMetaCache.lastSyncError = '';
      } catch (err) {
        cloudMetaCache.lastSyncError = String(err?.message || err);
      }
    }
    sendJson(res, 200, {
      connected: Boolean(cfg.scriptUrl),
      source: cfg.source,
      scriptUrl: isSuper ? cfg.scriptUrl : cfg.scriptUrl ? 'Terhubung (dikelola Admin Utama)' : '',
      hasToken: Boolean(cfg.secretToken),
      spreadsheetName: db.cloudConfig?.spreadsheetName || cloudMetaCache.spreadsheetName || '',
      spreadsheetUrl: db.cloudConfig?.spreadsheetUrl || cloudMetaCache.spreadsheetUrl || '',
      folderName: db.cloudConfig?.folderName || cloudMetaCache.folderName || '',
      folderUrl: db.cloudConfig?.folderUrl || cloudMetaCache.folderUrl || '',
      lastSyncedAt: db.cloudConfig?.lastSyncedAt || cloudMetaCache.lastSyncedAt || '',
      lastSyncError: cloudMetaCache.lastSyncError || '',
    });
    return true;
  }

  if (pathname === '/api/cloud/config' && method === 'PUT') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat mengatur koneksi Google Sheets & Drive.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const scriptUrl = String(body.scriptUrl || '').trim();
      const secretToken = String(body.secretToken || 'SIJALAN-DISHUB-LAMSEL-2026').trim();

      if (!scriptUrl) {
        db.cloudConfig = { scriptUrl: '', secretToken: '' };
        saveDb(db);
        sendJson(res, 200, { ok: true, connected: false });
        return true;
      }

      if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(scriptUrl)) {
        sendJson(res, 400, {
          error:
            'URL tidak valid. URL Web App Google Apps Script harus berformat https://script.google.com/macros/s/.../exec',
        });
        return true;
      }

      const ping = await callGoogleAppsScript({ scriptUrl, secretToken }, 'ping');
      db.cloudConfig = {
        scriptUrl,
        secretToken,
        spreadsheetName: ping.spreadsheetName || '',
        spreadsheetUrl: ping.spreadsheetUrl || '',
        folderName: ping.folderName || '',
        folderUrl: ping.folderUrl || '',
        lastSyncedAt: new Date().toISOString(),
      };
      cloudMetaCache = {
        spreadsheetName: ping.spreadsheetName || '',
        spreadsheetUrl: ping.spreadsheetUrl || '',
        folderName: ping.folderName || '',
        folderUrl: ping.folderUrl || '',
        lastSyncedAt: db.cloudConfig.lastSyncedAt,
        lastSyncError: '',
      };
      saveDb(db);
      sendJson(res, 200, { ok: true, connected: true, ping, config: db.cloudConfig });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Gagal menguji koneksi ke Google Apps Script.' });
      return true;
    }
  }

  if (pathname === '/api/cloud/sync' && method === 'POST') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat menjalankan sinkronisasi manual.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const cfg = getCloudConfig(req, db);
      if (!cfg.scriptUrl) {
        sendJson(res, 400, { error: 'URL Google Apps Script belum diatur.' });
        return true;
      }

      const direction = String(body.direction || 'push');
      if (direction === 'test') {
        const ping = await callGoogleAppsScript(cfg, 'ping');
        cloudMetaCache.spreadsheetName = ping.spreadsheetName || '';
        cloudMetaCache.spreadsheetUrl = ping.spreadsheetUrl || '';
        cloudMetaCache.folderName = ping.folderName || '';
        cloudMetaCache.folderUrl = ping.folderUrl || '';
        cloudMetaCache.lastSyncError = '';
        sendJson(res, 200, { ok: true, ping });
        return true;
      }

      if (direction === 'pull') {
        const ok = await ensureHydratedFromGoogle(req, db, true);
        if (!ok) {
          sendJson(res, 400, { error: cloudMetaCache.lastSyncError || 'Gagal menarik data dari Google Sheets.' });
          return true;
        }
        sendJson(res, 200, {
          ok: true,
          direction: 'pull',
          counts: {
            spj: (db.spjList || []).length,
            lembur: (db.lemburList || []).length,
            notaDinas: (db.notaDinasList || []).length,
            pegawai: (db.pegawai || []).length,
            dpaBelanja: (db.dpaBelanja || []).length,
          },
          db: {
            spjList: db.spjList || [],
            lemburList: db.lemburList || [],
            notaDinasList: db.notaDinasList || [],
            pegawai: db.pegawai || [],
            dpaBelanja: db.dpaBelanja || [],
            instansi: db.instansi,
            pejabatPenandatangan: db.pejabatPenandatangan,
            dasarSuratPerBidang: db.dasarSuratPerBidang,
          },
        });
        return true;
      }

      // direction === 'push': merge client browser data first so nothing cached locally is lost
      if (body.clientDb && typeof body.clientDb === 'object') {
        const c = body.clientDb;
        if (Array.isArray(c.spjList) && c.spjList.length > 0) db.spjList = c.spjList;
        if (Array.isArray(c.lemburList) && c.lemburList.length > 0) db.lemburList = c.lemburList;
        if (Array.isArray(c.notaDinasList) && c.notaDinasList.length > 0) db.notaDinasList = c.notaDinasList;
        if (Array.isArray(c.pegawai) && c.pegawai.length > 0) db.pegawai = c.pegawai;
        if (Array.isArray(c.dpaBelanja) && c.dpaBelanja.length > 0) db.dpaBelanja = c.dpaBelanja;
        if (c.instansi && c.instansi.dinas) db.instansi = { ...db.instansi, ...c.instansi };
        if (Array.isArray(c.pejabatPenandatangan) && c.pejabatPenandatangan.length > 0) {
          db.pejabatPenandatangan = c.pejabatPenandatangan;
        }
        if (c.dasarSuratPerBidang) {
          db.dasarSuratPerBidang = { ...db.dasarSuratPerBidang, ...c.dasarSuratPerBidang };
        }
        saveDb(db);
      }

      const syncRes = await callGoogleAppsScript(cfg, 'sync_db', {
        db: {
          spjList: db.spjList || [],
          lemburList: db.lemburList || [],
          notaDinasList: db.notaDinasList || [],
          pegawai: db.pegawai || [],
          dpaBelanja: db.dpaBelanja || [],
          users: (db.users || []).map((u) => ({
            id: u.id,
            nama: u.nama,
            bidangId: u.bidangId,
            role: u.role,
            username: u.username,
            password: u.password || (u.role === 'super_admin' ? 'admin123' : 'dishub123'),
            status: u.status || 'Aktif',
            updatedAt: u.updatedAt || new Date().toISOString(),
          })),
          instansi: db.instansi || {},
          pejabatPenandatangan: db.pejabatPenandatangan || [],
          dasarSuratPerBidang: db.dasarSuratPerBidang || {},
        },
      });
      cloudMetaCache.lastSyncedAt = syncRes.syncedAt || new Date().toISOString();
      cloudMetaCache.lastSyncError = '';
      if (db.cloudConfig) {
        db.cloudConfig.lastSyncedAt = cloudMetaCache.lastSyncedAt;
        saveDb(db);
      }
      sendJson(res, 200, { ok: true, direction: 'push', ...syncRes });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Gagal sinkronisasi ke Google Sheets.' });
      return true;
    }
  }

  // ==================== AKUN PENGGUNA (USERNAME & PASSWORD PER BAGIAN) ====================
  if (pathname === '/api/master/users' && method === 'GET') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat melihat daftar username & password.' });
      return true;
    }
    const cleanUsers = (db.users || []).map((u) => ({
      id: u.id,
      nama: u.nama,
      bidangId: u.bidangId,
      role: u.role,
      username: u.username,
      password: u.password || (u.role === 'super_admin' ? 'admin123' : 'dishub123'),
      status: u.status || 'Aktif',
      updatedAt: u.updatedAt || '',
    }));
    sendJson(res, 200, { users: cleanUsers });
    return true;
  }

  if (pathname === '/api/master/users' && method === 'PUT') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat mengubah username & password.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const list = Array.isArray(body.users) ? body.users : [];
      if (list.length === 0) {
        sendJson(res, 400, { error: 'Daftar akun kosong.' });
        return true;
      }
      const seenUsernames = new Set();
      const now = new Date().toISOString();
      const nextUsers = [];
      for (const raw of list) {
        const username = String(raw.username || '').trim();
        const password = String(raw.password || '').trim();
        if (!username || !password) {
          sendJson(res, 400, { error: 'Username dan password tiap bagian tidak boleh kosong.' });
          return true;
        }
        const low = username.toLowerCase();
        if (seenUsernames.has(low)) {
          sendJson(res, 400, { error: `Username "${username}" duplikat. Gunakan username yang berbeda untuk tiap bagian.` });
          return true;
        }
        seenUsernames.add(low);
        nextUsers.push({
          id: String(raw.id || `u-${crypto.randomUUID().slice(0, 6)}`),
          nama: String(raw.nama || username).trim(),
          bidangId: raw.bidangId || 'sekretariat',
          role: raw.role || 'bidang',
          username,
          password,
          passwordHash: hashPassword(password),
          status: raw.role === 'super_admin' ? 'Aktif' : raw.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
          updatedAt: now,
        });
      }
      if (!nextUsers.some((u) => u.role === 'super_admin')) {
        sendJson(res, 400, { error: 'Minimal harus ada 1 akun Admin Utama.' });
        return true;
      }
      db.users = nextUsers;
      await persistDb(req, db);
      sendJson(res, 200, {
        ok: true,
        users: nextUsers.map(({ passwordHash: _ph, ...rest }) => rest),
      });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  // Upload compressed photo directly to Google Drive (or gracefully return compressed dataUrl if Drive not connected yet)
  if (pathname === '/api/media/upload' && method === 'POST') {
    try {
      const body = await readBody(req);
      const dataUrl = String(body.dataUrl || '');
      if (!dataUrl) {
        sendJson(res, 400, { error: 'Data foto kosong.' });
        return true;
      }
      const cfg = getCloudConfig(req, db);
      if (!cfg.scriptUrl) {
        sendJson(res, 200, {
          ok: true,
          provider: 'local',
          url: dataUrl,
        });
        return true;
      }
      try {
        const up = await callGoogleAppsScript(cfg, 'upload_image', {
          dataUrl,
          fileName: body.fileName || `foto_${Date.now()}.jpg`,
          year: body.year || new Date().getFullYear(),
          bidangNama: body.bidangNama || sessionUser.bidangNama,
          kategori: body.kategori || 'SPPD',
        });
        sendJson(res, 200, {
          ok: true,
          provider: 'google_drive',
          url: up.url,
          driveViewUrl: up.driveViewUrl,
          fileId: up.fileId,
          folderPath: up.folderPath,
        });
        return true;
      } catch (driveErr) {
        // Fallback smoothly to compressed dataUrl while reporting warning
        sendJson(res, 200, {
          ok: true,
          provider: 'local_fallback',
          url: dataUrl,
          warning: String(driveErr?.message || 'Gagal unggah ke Google Drive, disimpan lokal.'),
        });
        return true;
      }
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/master' && method === 'GET') {
    const allDpa =
      Array.isArray(db.dpaBelanja) && db.dpaBelanja.length > 0
        ? db.dpaBelanja
        : DEFAULT_DPA_BELANJA;
    const visibleDpa =
      sessionUser.role === 'super_admin'
        ? allDpa
        : allDpa.filter(
            (d) => d.bidangId === sessionUser.bidangId || !d.bidangId || d.bidangId === 'all'
          );
    // Return all pegawai as General Data so any bidang creating an SPT can search all Dishub personnel
    sendJson(res, 200, {
      bidangList: BIDANG_LIST,
      instansi: db.instansi,
      pejabatPenandatangan: db.pejabatPenandatangan,
      pegawai: (db.pegawai || []).map((p) => ({
        ...p,
        pangkat: normalizePangkatServer(p.pangkat),
      })),
      dpaBelanja: visibleDpa,
      dasarSuratPerBidang: db.dasarSuratPerBidang,
      allPegawaiCount: db.pegawai.length,
    });
    return true;
  }

  // ==================== DPA SIPD MASTER ENDPOINTS (ADMIN UTAMA & PER-BIDANG TERISOLASI) ====================
  const getVisibleDpaForUser = () => {
    const allDpa = Array.isArray(db.dpaBelanja) ? db.dpaBelanja : DEFAULT_DPA_BELANJA;
    if (sessionUser.role === 'super_admin') return allDpa;
    return allDpa.filter(
      (d) => d.bidangId === sessionUser.bidangId || !d.bidangId || d.bidangId === 'all'
    );
  };

  if (pathname === '/api/master/dpa/bulk' && method === 'POST') {
    try {
      const body = await readBody(req);
      const list = Array.isArray(body.items) ? body.items : [];
      if (list.length === 0) {
        sendJson(res, 400, { error: 'Data DPA SIPD kosong.' });
        return true;
      }
      if (!Array.isArray(db.dpaBelanja)) db.dpaBelanja = [...DEFAULT_DPA_BELANJA];

      const isSuperAdminUser = sessionUser.role === 'super_admin';
      const forcedBidang = isSuperAdminUser ? null : sessionUser.bidangId;

      if (body.replaceExisting) {
        if (forcedBidang) {
          // Akun bidang HANYA boleh mengganti DPA milik bidangnya sendiri
          db.dpaBelanja = db.dpaBelanja.filter((x) => x.bidangId !== forcedBidang);
        } else if (body.defaultBidangId && body.defaultBidangId !== 'all') {
          db.dpaBelanja = db.dpaBelanja.filter((x) => x.bidangId !== body.defaultBidangId);
        } else {
          db.dpaBelanja = [];
        }
      }

      let addedCount = 0;
      let updatedCount = 0;
      for (const raw of list) {
        const kodeRekening = String(raw.kodeRekening || '').trim();
        const jenisBelanja = String(raw.jenisBelanja || '').trim();
        if (!kodeRekening && !jenisBelanja) continue;
        const uraianRincian = String(raw.uraianRincian || jenisBelanja).trim();
        const subKegiatan = String(raw.subKegiatan || '').trim();
        const kodeSubKegiatan = String(raw.kodeSubKegiatan || '').trim();
        const pagu = Number(raw.pagu) || 0;
        // Akun bidang dipaksa masuk ke bidangId miliknya sendiri (tidak bisa generate untuk bidang lain)
        const bidangId = forcedBidang || raw.bidangId || body.defaultBidangId || 'all';

        const normSubKey = (kodeSubKegiatan || subKegiatan || '').toLowerCase().replace(/\s+/g, '');
        const existingIdx = db.dpaBelanja.findIndex((x) => {
          const xBidang = x.bidangId || 'all';
          const xSubKey = String(x.kodeSubKegiatan || x.subKegiatan || '')
            .toLowerCase()
            .replace(/\s+/g, '');
          const sameKode =
            kodeRekening &&
            x.kodeRekening.replace(/\s+/g, '') === kodeRekening.replace(/\s+/g, '');
          return xBidang === bidangId && sameKode && xSubKey === normSubKey;
        });
        if (existingIdx > -1) {
          db.dpaBelanja[existingIdx] = {
            ...db.dpaBelanja[existingIdx],
            kodeRekening: kodeRekening || db.dpaBelanja[existingIdx].kodeRekening,
            jenisBelanja: jenisBelanja || db.dpaBelanja[existingIdx].jenisBelanja,
            uraianRincian: uraianRincian || db.dpaBelanja[existingIdx].uraianRincian,
            subKegiatan: subKegiatan || db.dpaBelanja[existingIdx].subKegiatan,
            kodeSubKegiatan: kodeSubKegiatan || db.dpaBelanja[existingIdx].kodeSubKegiatan,
            pagu: pagu || db.dpaBelanja[existingIdx].pagu,
            bidangId,
          };
          updatedCount++;
        } else {
          db.dpaBelanja.push({
            id: `dpa-${crypto.randomUUID().slice(0, 8)}`,
            kodeRekening,
            jenisBelanja: jenisBelanja || uraianRincian,
            uraianRincian,
            subKegiatan,
            kodeSubKegiatan,
            pagu,
            bidangId,
          });
          addedCount++;
        }
      }
      await persistDb(req, db);
      sendJson(res, 201, { addedCount, updatedCount, dpaBelanja: getVisibleDpaForUser() });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/master/dpa' && method === 'POST') {
    try {
      const body = await readBody(req);
      const kodeRekening = String(body.kodeRekening || '').trim();
      const jenisBelanja = String(body.jenisBelanja || '').trim();
      if (!kodeRekening || !jenisBelanja) {
        sendJson(res, 400, { error: 'Kode Rekening dan Jenis Belanja wajib diisi.' });
        return true;
      }
      if (!Array.isArray(db.dpaBelanja)) db.dpaBelanja = [...DEFAULT_DPA_BELANJA];
      const targetBidang =
        sessionUser.role === 'super_admin'
          ? body.bidangId || 'all'
          : sessionUser.bidangId;
      const item = {
        id: `dpa-${crypto.randomUUID().slice(0, 8)}`,
        kodeRekening,
        jenisBelanja,
        uraianRincian: String(body.uraianRincian || jenisBelanja).trim(),
        subKegiatan: String(body.subKegiatan || '').trim(),
        kodeSubKegiatan: String(body.kodeSubKegiatan || '').trim(),
        pagu: Number(body.pagu) || 0,
        bidangId: targetBidang,
      };
      db.dpaBelanja.push(item);
      await persistDb(req, db);
      sendJson(res, 201, { item, dpaBelanja: getVisibleDpaForUser() });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/master/dpa/') && method === 'PUT') {
    const id = pathname.replace('/api/master/dpa/', '');
    if (!Array.isArray(db.dpaBelanja)) db.dpaBelanja = [...DEFAULT_DPA_BELANJA];
    const idx = db.dpaBelanja.findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data DPA tidak ditemukan.' });
      return true;
    }
    const existing = db.dpaBelanja[idx];
    if (sessionUser.role !== 'super_admin' && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, {
        error: `Akses ditolak! Anda hanya dapat mengubah DPA SIPD milik ${sessionUser.bidangNama}.`,
      });
      return true;
    }
    try {
      const body = await readBody(req);
      const nextBidang =
        sessionUser.role === 'super_admin'
          ? body.bidangId ?? existing.bidangId
          : sessionUser.bidangId;
      db.dpaBelanja[idx] = { ...existing, ...body, bidangId: nextBidang, id };
      await persistDb(req, db);
      sendJson(res, 200, { item: db.dpaBelanja[idx], dpaBelanja: getVisibleDpaForUser() });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/master/dpa/') && method === 'DELETE') {
    const id = pathname.replace('/api/master/dpa/', '');
    if (!Array.isArray(db.dpaBelanja)) db.dpaBelanja = [...DEFAULT_DPA_BELANJA];
    const idx = db.dpaBelanja.findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data DPA tidak ditemukan.' });
      return true;
    }
    const existing = db.dpaBelanja[idx];
    if (sessionUser.role !== 'super_admin' && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, {
        error: `Akses ditolak! Anda hanya dapat menghapus DPA SIPD milik ${sessionUser.bidangNama}.`,
      });
      return true;
    }
    db.dpaBelanja.splice(idx, 1);
    await persistDb(req, db);
    sendJson(res, 200, { ok: true, dpaBelanja: getVisibleDpaForUser() });
    return true;
  }

  // Save persistent Dasar Surat per Bidang
  if (pathname === '/api/master/dasar-surat' && method === 'PUT') {
    try {
      const body = await readBody(req);
      const canChooseBidang = sessionUser.role === 'super_admin';
      const targetBidang =
        canChooseBidang && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const items = Array.isArray(body.items)
        ? body.items.map((x) => String(x || '').trim()).filter(Boolean)
        : [];
      db.dasarSuratPerBidang[targetBidang] = items;
      await persistDb(req, db);
      sendJson(res, 200, {
        bidangId: targetBidang,
        items,
        dasarSuratPerBidang: db.dasarSuratPerBidang,
      });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  // Bulk import pegawai from document (Admin Utama)
  if (pathname === '/api/master/pegawai/bulk' && method === 'POST') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat import/generate massal pegawai.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const list = Array.isArray(body.pegawai) ? body.pegawai : [];
      if (list.length === 0) {
        sendJson(res, 400, { error: 'Daftar pegawai kosong.' });
        return true;
      }
      const added = [];
      let updatedCount = 0;
      for (const raw of list) {
        const nama = String(raw.nama || '').trim();
        if (!nama) continue;
        const nip = String(raw.nip || '-').trim() || '-';
        const pangkat = normalizePangkatServer(raw.pangkat);
        const jabatan = String(raw.jabatan || 'Pelaksana').trim() || 'Pelaksana';
        const tanggalLahir =
          getTanggalLahirFromNipServer(nip) || String(raw.tanggalLahir || '-').trim() || '-';
        const bidangId = raw.bidangId || body.defaultBidangId || 'sekretariat';

        const existingIdx = db.pegawai.findIndex(
          (p) =>
            (nip !== '-' && p.nip.replace(/\s+/g, '') === nip.replace(/\s+/g, '')) ||
            p.nama.toLowerCase() === nama.toLowerCase()
        );
        if (existingIdx > -1) {
          db.pegawai[existingIdx] = {
            ...db.pegawai[existingIdx],
            nama,
            nip: nip !== '-' ? nip : db.pegawai[existingIdx].nip,
            pangkat: normalizePangkatServer(pangkat || db.pegawai[existingIdx].pangkat),
            jabatan: jabatan !== 'Pelaksana' ? jabatan : db.pegawai[existingIdx].jabatan,
            tanggalLahir:
              tanggalLahir !== '-' ? tanggalLahir : db.pegawai[existingIdx].tanggalLahir || '-',
            bidangId,
          };
          updatedCount++;
        } else {
          const item = {
            id: `peg-${crypto.randomUUID().slice(0, 8)}`,
            nama,
            nip,
            pangkat,
            jabatan,
            tanggalLahir,
            bidangId,
          };
          db.pegawai.push(item);
          added.push(item);
        }
      }
      await persistDb(req, db);
      sendJson(res, 201, {
        addedCount: added.length,
        updatedCount,
        pegawai: db.pegawai,
      });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/master/pegawai' && method === 'POST') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat menambah data pegawai.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const nama = String(body.nama || '').trim();
      if (!nama) {
        sendJson(res, 400, { error: 'Nama pegawai wajib diisi.' });
        return true;
      }
      const targetBidang = body.bidangId || sessionUser.bidangId;
      const nipVal = String(body.nip || '-').trim() || '-';
      const item = {
        id: `peg-${crypto.randomUUID().slice(0, 8)}`,
        nama,
        nip: nipVal,
        pangkat: normalizePangkatServer(body.pangkat),
        jabatan: String(body.jabatan || 'Pelaksana').trim() || 'Pelaksana',
        tanggalLahir:
          getTanggalLahirFromNipServer(nipVal) || String(body.tanggalLahir || '-').trim() || '-',
        bidangId: targetBidang,
      };
      db.pegawai.push(item);
      await persistDb(req, db);
      sendJson(res, 201, { pegawai: item });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/master/pegawai/') && method === 'PUT') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat mengubah data pegawai.' });
      return true;
    }
    const id = pathname.replace('/api/master/pegawai/', '');
    const idx = db.pegawai.findIndex((p) => p.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Pegawai tidak ditemukan.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const nextNip = String(body.nip ?? db.pegawai[idx].nip).trim() || '-';
      db.pegawai[idx] = {
        ...db.pegawai[idx],
        nama: String(body.nama ?? db.pegawai[idx].nama).trim(),
        nip: nextNip,
        pangkat: normalizePangkatServer(body.pangkat ?? db.pegawai[idx].pangkat),
        jabatan: String(body.jabatan ?? db.pegawai[idx].jabatan).trim() || 'Pelaksana',
        tanggalLahir:
          getTanggalLahirFromNipServer(nextNip) ||
          String(body.tanggalLahir ?? db.pegawai[idx].tanggalLahir ?? '-').trim() ||
          '-',
        bidangId: body.bidangId || db.pegawai[idx].bidangId,
      };
      await persistDb(req, db);
      sendJson(res, 200, { pegawai: db.pegawai[idx] });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/master/pegawai/') && method === 'DELETE') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat menghapus data pegawai.' });
      return true;
    }
    const id = pathname.replace('/api/master/pegawai/', '');
    const idx = db.pegawai.findIndex((p) => p.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Pegawai tidak ditemukan.' });
      return true;
    }
    db.pegawai.splice(idx, 1);
    await persistDb(req, db);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/master/instansi' && method === 'PUT') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat mengubah pengaturan Kop Surat, PPK & Bendahara.' });
      return true;
    }
    try {
      const body = await readBody(req);
      db.instansi = { ...db.instansi, ...body };
      await persistDb(req, db);
      sendJson(res, 200, { instansi: db.instansi });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname === '/api/master/pejabat' && method === 'PUT') {
    if (sessionUser.role !== 'super_admin') {
      sendJson(res, 403, { error: 'Hanya Admin Utama yang dapat mengubah data Pejabat TTD.' });
      return true;
    }
    try {
      const body = await readBody(req);
      if (Array.isArray(body.pejabatPenandatangan)) {
        db.pejabatPenandatangan = body.pejabatPenandatangan;
        await persistDb(req, db);
      }
      sendJson(res, 200, { pejabatPenandatangan: db.pejabatPenandatangan });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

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

function normalizeNipDigits(nip) {
  const digits = String(nip || '').replace(/\D/g, '');
  return digits.length >= 8 ? digits : '';
}

function normalizeNamaPegawai(nama) {
  return String(nama || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isSamePegawai(a, b) {
  const nipA = normalizeNipDigits(a?.nip);
  const nipB = normalizeNipDigits(b?.nip);
  if (nipA && nipB) return nipA === nipB;
  const namaA = normalizeNamaPegawai(a?.nama);
  const namaB = normalizeNamaPegawai(b?.nama);
  return Boolean(namaA && namaB && namaA === namaB);
}

function isDateRangeOverlap(startA, endA, startB, endB) {
  const sA = String(startA || '').slice(0, 10);
  const eA = String(endA || startA || '').slice(0, 10);
  const sB = String(startB || '').slice(0, 10);
  const eB = String(endB || startB || '').slice(0, 10);
  if (!sA || !sB) return false;
  return sA <= (eB < sB ? sB : eB) && sB <= (eA < sA ? sA : eA);
}

function getBidangNamaById(bidangId) {
  return BIDANG_LIST.find((b) => b.id === bidangId)?.nama || bidangId || 'Bidang';
}

function findScheduleConflicts(spjList, pegawaiList, tanggalBerangkat, tanggalKembali, excludeId) {
  const conflicts = [];
  const start = String(tanggalBerangkat || '').slice(0, 10);
  const end = String(tanggalKembali || tanggalBerangkat || '').slice(0, 10);
  if (!start || !Array.isArray(pegawaiList) || pegawaiList.length === 0) return conflicts;

  for (const existing of spjList) {
    if (excludeId && existing.id === excludeId) continue;
    if (!isDateRangeOverlap(start, end, existing.tanggalBerangkat, existing.tanggalKembali)) {
      continue;
    }
    const existingPegawai = Array.isArray(existing.pegawai) ? existing.pegawai : [];
    for (const candidate of pegawaiList) {
      if (existingPegawai.some((ep) => isSamePegawai(candidate, ep))) {
        conflicts.push({
          pegawaiNama: candidate.nama,
          pegawaiNip: candidate.nip || '-',
          spjId: existing.id,
          bidangId: existing.bidangId,
          bidangNama: getBidangNamaById(existing.bidangId),
          tanggalBerangkat: existing.tanggalBerangkat,
          tanggalKembali: existing.tanggalKembali || existing.tanggalBerangkat,
          peruntukan: existing.peruntukan,
          tempatTujuan: existing.tempatTujuan || '-',
        });
      }
    }
  }
  return conflicts;
}

  if (pathname === '/api/spj/schedule-busy' && method === 'GET') {
    const start = String(urlObj.searchParams.get('start') || '').slice(0, 10);
    const end = String(urlObj.searchParams.get('end') || start || '').slice(0, 10);
    const excludeId = urlObj.searchParams.get('excludeId') || '';
    const busy = [];

    if (start) {
      for (const s of db.spjList) {
        if (excludeId && s.id === excludeId) continue;
        if (!isDateRangeOverlap(start, end, s.tanggalBerangkat, s.tanggalKembali)) continue;
        const bidangNama = getBidangNamaById(s.bidangId);
        for (const p of s.pegawai || []) {
          busy.push({
            pegawaiNama: p.nama,
            pegawaiNip: p.nip || '-',
            spjId: s.id,
            bidangId: s.bidangId,
            bidangNama,
            tanggalBerangkat: s.tanggalBerangkat,
            tanggalKembali: s.tanggalKembali || s.tanggalBerangkat,
            peruntukan: s.peruntukan,
            tempatTujuan: s.tempatTujuan || '-',
          });
        }
      }
    }
    sendJson(res, 200, { busy });
    return true;
  }

  if (pathname === '/api/spj' && method === 'GET') {
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    const filterBidang = urlObj.searchParams.get('bidangId');
    let list = db.spjList;
    if (!isAdmin) {
      list = list.filter((s) => s.bidangId === sessionUser.bidangId);
    } else if (filterBidang && filterBidang !== 'all') {
      list = list.filter((s) => s.bidangId === filterBidang);
    }
    list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    sendJson(res, 200, { spjList: list });
    return true;
  }

  if (pathname === '/api/spj' && method === 'POST') {
    try {
      const body = await readBody(req);
      const canChooseBidang = sessionUser.role === 'super_admin';
      const targetBidang = canChooseBidang && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const bidangObj = BIDANG_LIST.find((b) => b.id === targetBidang) || BIDANG_LIST[0];
      const isBupati = body.penandatanganId === 'bupati';
      const tanggalSurat = body.tanggalSurat || new Date().toISOString().slice(0, 10);
      const autoNo = generateNomor(tanggalSurat);

      if (!Array.isArray(body.pegawai) || body.pegawai.length === 0) {
        sendJson(res, 400, { error: 'Minimal 1 nama pegawai harus dimasukkan.' });
        return true;
      }
      if (!String(body.peruntukan || '').trim()) {
        sendJson(res, 400, { error: 'Peruntukan / maksud perjalanan dinas wajib diisi.' });
        return true;
      }

      const tglBerangkatVal = body.tanggalBerangkat || tanggalSurat;
      const tglKembaliVal = body.tanggalKembali || tglBerangkatVal;
      const conflicts = findScheduleConflicts(
        db.spjList,
        body.pegawai,
        tglBerangkatVal,
        tglKembaliVal,
        ''
      );
      if (conflicts.length > 0) {
        const detail = conflicts
          .map(
            (c) =>
              `${c.pegawaiNama} (sudah terjadwal di ${c.bidangNama} pada ${c.tanggalBerangkat}${
                c.tanggalKembali > c.tanggalBerangkat ? ` s/d ${c.tanggalKembali}` : ''
              })`
          )
          .join('; ');
        sendJson(res, 409, {
          error: `Jadwal pegawai bertabrakan! 1 pegawai hanya boleh ditugaskan maksimal 1 kali per hari (lintas semua akun): ${detail}.`,
          conflicts,
        });
        return true;
      }

      const dasarList =
        Array.isArray(body.dasarSuratList) && body.dasarSuratList.length > 0
          ? body.dasarSuratList.map((d) => String(d).trim()).filter(Boolean)
          : db.dasarSuratPerBidang[targetBidang] || [...DEFAULT_DASAR_SURAT];

      // Auto-persist Dasar Surat per Bidang for next letters!
      if (body.saveDasarAsDefault !== false && dasarList.length > 0) {
        db.dasarSuratPerBidang[targetBidang] = dasarList;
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
        jamPelaksanaan: String(body.jamPelaksanaan || '08.00 WIB s/d Selesai').trim(),
        peruntukan: String(body.peruntukan || '').trim(),
        tempatBerangkat: String(body.tempatBerangkat || 'Kalianda').trim(),
        tempatTujuan: String(body.tempatTujuan || 'Sesuai Lokasi Kegiatan').trim(),
        alatAngkut: String(body.alatAngkut || 'Kendaraan Dinas Roda 4').trim(),
        tingkatBiaya: String(body.tingkatBiaya || 'Tingkat A').trim(),
        dasarSurat: dasarList.join('\n'),
        dasarSuratList: dasarList,
        keteranganST:
          Array.isArray(body.keteranganST) && body.keteranganST.length > 0
            ? body.keteranganST
            : [
                'Berpakaian Dinas Lengkap;',
                'Berkoordinasi dengan instansi terkait;',
                'Melaksanakan tugas dengan penuh rasa tanggung jawab;',
                'Surat Perintah Tugas ini berlaku sejak tanggal ditetapkan.',
              ],
        kodeRekening: String(body.kodeRekening || bidangObj.kodeRekening).trim(),
        rincianBiaya: body.rincianBiaya || {
          uangHarianPerOrang: 150000,
          jumlahHari: 1,
          transportTotal: 0,
          penginapanPerMalam: 0,
          jumlahMalam: 0,
          representasi: 0,
          pengeluaranRiil: [],
        },
        laporanHasil: body.laporanHasil || {
          instansiPenyelenggara: String(body.tempatTujuan || 'Instansi Terkait').trim(),
          pimpinanRapat: '-',
          pendahuluan: `Berdasarkan Surat Perintah Tugas untuk melaksanakan ${String(body.peruntukan || '').trim()}, telah dilaksanakan perjalanan dinas dengan hasil sebagai berikut.`,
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
      await persistDb(req, db);
      sendJson(res, 201, { spj: newSpj, dasarSuratPerBidang: db.dasarSuratPerBidang });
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
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak. Anda hanya dapat mengubah SPJ bidang Anda sendiri.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const nextPegawai = Array.isArray(body.pegawai) ? body.pegawai : existing.pegawai;
      const nextBerangkat = body.tanggalBerangkat || existing.tanggalBerangkat;
      const nextKembali = body.tanggalKembali || nextBerangkat;
      const conflicts = findScheduleConflicts(
        db.spjList,
        nextPegawai,
        nextBerangkat,
        nextKembali,
        existing.id
      );
      if (conflicts.length > 0) {
        const detail = conflicts
          .map(
            (c) =>
              `${c.pegawaiNama} (sudah terjadwal di ${c.bidangNama} pada ${c.tanggalBerangkat}${
                c.tanggalKembali > c.tanggalBerangkat ? ` s/d ${c.tanggalKembali}` : ''
              })`
          )
          .join('; ');
        sendJson(res, 409, {
          error: `Jadwal pegawai bertabrakan! 1 pegawai hanya boleh ditugaskan maksimal 1 kali per hari (lintas semua akun): ${detail}.`,
          conflicts,
        });
        return true;
      }

      const isBupati = (body.penandatanganId ?? existing.penandatanganId) === 'bupati';
      const dasarList =
        Array.isArray(body.dasarSuratList) && body.dasarSuratList.length > 0
          ? body.dasarSuratList.map((d) => String(d).trim()).filter(Boolean)
          : existing.dasarSuratList;

      if (body.saveDasarAsDefault !== false && Array.isArray(body.dasarSuratList) && dasarList?.length) {
        db.dasarSuratPerBidang[existing.bidangId] = dasarList;
      }

      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        bidangId: existing.bidangId,
        dasarSuratList: dasarList,
        dasarSurat: dasarList ? dasarList.join('\n') : existing.dasarSurat,
        srikandiStatus: isBupati ? body.srikandiStatus || existing.srikandiStatus || 'menunggu_pengajuan' : 'tidak_perlu',
        updatedAt: new Date().toISOString(),
      };
      if (!isAdmin && body.statusVerifikasi === 'terverifikasi') {
        updated.statusVerifikasi = existing.statusVerifikasi;
      }
      db.spjList[idx] = updated;
      await persistDb(req, db);
      sendJson(res, 200, { spj: updated, dasarSuratPerBidang: db.dasarSuratPerBidang });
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
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak. Anda hanya dapat menghapus SPJ bidang Anda sendiri.' });
      return true;
    }
    db.spjList.splice(idx, 1);
    await persistDb(req, db);
    sendJson(res, 200, { ok: true });
    return true;
  }

function isWeekendDateISO(iso) {
  const parts = String(iso || '').slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return false;
  const dow = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  return dow === 0 || dow === 6;
}

function resolveLemburJadwalServer(item) {
  if (Array.isArray(item?.jadwalHarian) && item.jadwalHarian.length > 0) {
    return item.jadwalHarian
      .filter((h) => h && h.tanggal)
      .map((h) => {
        const tanggal = String(h.tanggal).slice(0, 10);
        const isLibur = Boolean(h.isLibur) || isWeekendDateISO(tanggal);
        return {
          tanggal,
          jumlahJam: Math.max(0, Number(h.jumlahJam) || 0),
          isLibur,
        };
      });
  }
  const startStr = String(item?.tanggalMulai || item?.tanggalSurat || '').slice(0, 10);
  const endStr = String(item?.tanggalSelesai || startStr).slice(0, 10);
  if (!startStr) return [];
  const sp = startStr.split('-').map(Number);
  const ep = (endStr < startStr ? startStr : endStr).split('-').map(Number);
  if (sp.length !== 3 || ep.length !== 3) return [];
  const cur = new Date(sp[0], sp[1] - 1, sp[2]);
  const end = new Date(ep[0], ep[1] - 1, ep[2]);
  const out = [];
  let guard = 0;
  while (cur <= end && guard < 31) {
    const tanggal = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    const isLibur = Boolean(item?.tanggalMerah) || cur.getDay() === 0 || cur.getDay() === 6;
    out.push({
      tanggal,
      jumlahJam: Math.max(0, Number(item?.jamPerHari) || (isLibur ? 4 : 3)),
      isLibur,
    });
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return out;
}

const KECAMATAN_LAMSEL_17_ALIASES = [
  'kalianda',
  'penengahan',
  'rajabasa',
  'sidomulyo',
  'candipuro',
  'candi puro',
  'way panji',
  'waypanji',
  'katibung',
  'palas',
  'sragi',
  'ketapang',
  'bakauheni',
  'bakaheuni',
  'way sulan',
  'waysulan',
  'merbau mataram',
  'merbaumataram',
  'tanjung sari',
  'tanjungsari',
  'tanjung bintang',
  'tanjungbintang',
  'jati agung',
  'jatiagung',
  'natar',
];

function isSppdLuarDaerahServer(tempatTujuan) {
  const text = String(tempatTujuan || '').trim().toLowerCase();
  if (!text) return false;
  if (
    /\b(bandar\s*lampung|b\.?\s*lampung|bdl|tanjung\s*karang|teluk\s*betung|luar\s+daerah|luar\s+kota|luar\s+provinsi|provinsi\s+lampung|menginap)\b/i.test(
      text
    )
  ) {
    return true;
  }
  const inside17 = KECAMATAN_LAMSEL_17_ALIASES.some((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
  });
  return !inside17;
}

function spjCoversDateServer(spj, dateISO) {
  const start = String(spj.tanggalBerangkat || spj.tanggalSurat || '').slice(0, 10);
  const end = String(spj.tanggalKembali || start).slice(0, 10);
  if (!start) return false;
  const s = start <= end ? start : end;
  const e = start <= end ? end : start;
  return dateISO >= s && dateISO <= e;
}

/**
 * Aturan pembatasan lembur lintas semua akun:
 * - SPPD Keluar Daerah (di luar 17 Kecamatan Kab. Lampung Selatan): TIDAK BOLEH masuk SPJ Lembur pada tanggal tersebut.
 * - Hari Dinas: 1 nama pegawai hanya boleh digunakan MAKSIMAL 1x per hari dinas.
 * - Hari Libur / Weekend (Sabtu, Minggu, Tanggal Merah): boleh > 1x per hari,
 *   tetapi total akumulasi jam lembur pegawai tersebut tetap maksimal 8 jam/hari.
 */
function findLemburConflictsServer(lemburList, spjList, pegawaiList, candidateItem, excludeId) {
  const conflicts = [];
  const candJadwal = resolveLemburJadwalServer(candidateItem);
  if (!Array.isArray(pegawaiList) || pegawaiList.length === 0 || candJadwal.length === 0) {
    return conflicts;
  }

  for (const h of candJadwal) {
    const tgl = h.tanggal;
    for (const cand of pegawaiList) {
      // 1. Cek konflik dengan SPPD Luar Daerah / di luar 17 Kecamatan Kab. Lampung Selatan (lintas semua bidang!)
      let blockedBySppd = false;
      for (const spj of spjList || []) {
        if (!isSppdLuarDaerahServer(spj.tempatTujuan)) continue;
        if (!spjCoversDateServer(spj, tgl)) continue;
        const spjPegs = Array.isArray(spj.pegawai) ? spj.pegawai : [];
        if (spjPegs.some((sp) => isSamePegawai(cand, sp))) {
          conflicts.push(
            `${cand.nama} pada ${tgl} sedang SPPD Luar Daerah (${spj.tempatTujuan}) di ${getBidangNamaById(spj.bidangId)} — tidak dapat masuk SPJ Lembur`
          );
          blockedBySppd = true;
          break;
        }
      }
      if (blockedBySppd) continue;

      const candJam =
        cand.jamPerTanggal && cand.jamPerTanggal[tgl] !== undefined
          ? Math.max(0, Number(cand.jamPerTanggal[tgl]) || 0)
          : Math.max(0, Number(h.jumlahJam) || 0);

      let existingCount = 0;
      let existingHours = 0;
      let existingHasWorkday = false;
      const existingBidangs = new Set();

      for (const ex of lemburList || []) {
        if (excludeId && ex.id === excludeId) continue;
        const exPegs = Array.isArray(ex.pegawai) ? ex.pegawai : [];
        const matchedPeg = exPegs.find((ep) => isSamePegawai(cand, ep));
        if (!matchedPeg) continue;

        const exJadwal = resolveLemburJadwalServer(ex);
        for (const eh of exJadwal) {
          if (eh.tanggal !== tgl) continue;
          const exJam =
            matchedPeg.jamPerTanggal && matchedPeg.jamPerTanggal[tgl] !== undefined
              ? Math.max(0, Number(matchedPeg.jamPerTanggal[tgl]) || 0)
              : Math.max(0, Number(eh.jumlahJam) || 0);
          existingCount++;
          existingHours += exJam;
          if (!eh.isLibur) existingHasWorkday = true;
          existingBidangs.add(getBidangNamaById(ex.bidangId));
        }
      }

      if (existingCount === 0) continue;

      const isLiburEffective = h.isLibur && !existingHasWorkday;
      const bidangStr = [...existingBidangs].join(', ');

      if (!isLiburEffective) {
        conflicts.push(
          `${cand.nama} pada ${tgl} (hari dinas — sudah digunakan 1× di ${bidangStr}; maksimal 1× per hari dinas)`
        );
      } else if (existingHours + candJam > 8) {
        const sisa = Math.max(0, Math.round((8 - existingHours) * 10) / 10);
        conflicts.push(
          `${cand.nama} pada ${tgl} (hari libur — sudah terpakai ${existingHours} jam di ${bidangStr}, ditambah ${candJam} jam menjadi ${existingHours + candJam} jam; batas maks. 8 jam/hari, sisa ${sisa} jam)`
        );
      }
    }
  }
  return conflicts;
}

  // ==================== LEMBUR ENDPOINTS ====================
  if (pathname === '/api/lembur/schedule-busy' && method === 'GET') {
    const datesRaw = String(urlObj.searchParams.get('dates') || '');
    const excludeId = urlObj.searchParams.get('excludeId') || '';
    const dateSet = new Set(
      datesRaw
        .split(',')
        .map((x) => x.trim().slice(0, 10))
        .filter(Boolean)
    );
    const busy = [];

    if (dateSet.size > 0) {
      for (const l of db.lemburList || []) {
        if (excludeId && l.id === excludeId) continue;
        const jadwal = resolveLemburJadwalServer(l);
        const bidangNama = getBidangNamaById(l.bidangId);
        for (const h of jadwal) {
          if (!dateSet.has(h.tanggal)) continue;
          for (const p of l.pegawai || []) {
            const j =
              p.jamPerTanggal && p.jamPerTanggal[h.tanggal] !== undefined
                ? Math.max(0, Number(p.jamPerTanggal[h.tanggal]) || 0)
                : Math.max(0, Number(h.jumlahJam) || 0);
            busy.push({
              pegawaiNama: p.nama,
              pegawaiNip: p.nip || '-',
              lemburId: l.id,
              bidangId: l.bidangId,
              bidangNama,
              tanggal: h.tanggal,
              jumlahJam: j,
              isLibur: h.isLibur,
              peruntukan: l.peruntukan,
            });
          }
        }
      }

      // Tambahkan juga pegawai yang sedang SPPD Luar Daerah / di luar 17 Kecamatan Kab. Lampung Selatan
      for (const s of db.spjList || []) {
        if (!isSppdLuarDaerahServer(s.tempatTujuan)) continue;
        const bidangNama = getBidangNamaById(s.bidangId);
        for (const tgl of dateSet) {
          if (!spjCoversDateServer(s, tgl)) continue;
          for (const p of s.pegawai || []) {
            busy.push({
              pegawaiNama: p.nama,
              pegawaiNip: p.nip || '-',
              lemburId: `sppd-${s.id}`,
              bidangId: s.bidangId,
              bidangNama,
              tanggal: tgl,
              jumlahJam: 8,
              isLibur: false,
              peruntukan: s.peruntukan,
              blockedBySppdLuarDaerah: true,
              sppdTujuan: s.tempatTujuan,
            });
          }
        }
      }
    }
    sendJson(res, 200, { busy });
    return true;
  }

  if (pathname === '/api/lembur' && method === 'GET') {
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    const filterBidang = urlObj.searchParams.get('bidangId');
    let list = db.lemburList || [];
    if (!isAdmin) {
      list = list.filter((x) => x.bidangId === sessionUser.bidangId);
    } else if (filterBidang && filterBidang !== 'all') {
      list = list.filter((x) => x.bidangId === filterBidang);
    }
    list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    sendJson(res, 200, { lemburList: list });
    return true;
  }

  if (pathname === '/api/lembur' && method === 'POST') {
    try {
      const body = await readBody(req);
      const canChooseBidang = sessionUser.role === 'super_admin';
      const targetBidang = canChooseBidang && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const bidangObj = BIDANG_LIST.find((b) => b.id === targetBidang) || BIDANG_LIST[0];
      const tanggalSurat = body.tanggalSurat || new Date().toISOString().slice(0, 10);
      const tahun = tanggalSurat.slice(0, 4) || new Date().getFullYear();

      if (!Array.isArray(body.pegawai) || body.pegawai.length === 0) {
        sendJson(res, 400, { error: 'Minimal 1 pegawai lembur harus dimasukkan.' });
        return true;
      }
      if (!String(body.peruntukan || '').trim()) {
        sendJson(res, 400, { error: 'Uraian / peruntukan lembur wajib diisi.' });
        return true;
      }

      const lemburConflicts = findLemburConflictsServer(
        db.lemburList || [],
        db.spjList || [],
        body.pegawai,
        body,
        ''
      );
      if (lemburConflicts.length > 0) {
        sendJson(res, 409, {
          error: `Jadwal lembur bentrok / melebihi batas: ${lemburConflicts.join('; ')}.`,
          conflicts: lemburConflicts,
        });
        return true;
      }

      const dasarList =
        Array.isArray(body.dasarSuratList) && body.dasarSuratList.length > 0
          ? body.dasarSuratList.map((d) => String(d).trim()).filter(Boolean)
          : db.dasarSuratPerBidang[targetBidang] || [...DEFAULT_DASAR_SURAT];

      const now = new Date().toISOString();
      const newLembur = {
        id: `lmb-${crypto.randomUUID().slice(0, 8)}`,
        bidangId: targetBidang,
        nomorSPT: String(body.nomorSPT || '').trim() || `00.1.2.3/          /IV.14/${tahun}`,
        tanggalSurat,
        penandatanganId: body.penandatanganId || 'kadishub',
        srikandiStatus:
          body.penandatanganId === 'bupati'
            ? body.srikandiStatus || 'menunggu_pengajuan'
            : 'tidak_perlu',
        srikandiNomor:
          body.penandatanganId === 'bupati' ? String(body.srikandiNomor || '').trim() : '',
        tanggalMulai: body.tanggalMulai || tanggalSurat,
        tanggalSelesai: body.tanggalSelesai || body.tanggalMulai || tanggalSurat,
        jamMulai: String(body.jamMulai || '16.00').trim(),
        jamSelesai: String(body.jamSelesai || '19.00').trim(),
        jumlahHari: Math.max(1, Number(body.jumlahHari) || 1),
        jamPerHari: Math.max(1, Number(body.jamPerHari) || 3),
        jadwalHarian: Array.isArray(body.jadwalHarian) ? body.jadwalHarian : undefined,
        penanggungJawabJabatan: String(body.penanggungJawabJabatan || '').trim(),
        penanggungJawabNama: String(body.penanggungJawabNama || '').trim(),
        penanggungJawabNip: String(body.penanggungJawabNip || '').trim(),
        peruntukan: String(body.peruntukan || '').trim(),
        lokasi: String(body.lokasi || 'Kantor Dinas Perhubungan Kab. Lampung Selatan').trim(),
        dasarSuratList: dasarList,
        keteranganSPT:
          Array.isArray(body.keteranganSPT) && body.keteranganSPT.length > 0
            ? body.keteranganSPT
            : [
                'Melaksanakan tugas lembur dengan penuh rasa tanggung jawab;',
                'Mengisi daftar hadir kerja lembur dan melampirkan dokumentasi kegiatan;',
                'Surat Perintah Tugas Lembur ini berlaku sejak tanggal ditetapkan.',
              ],
        kodeRekening: String(body.kodeRekening || bidangObj.kodeRekening).trim(),
        subKegiatan: String(body.subKegiatan || bidangObj.subKegiatan).trim(),
        tanggalMerah: Boolean(body.tanggalMerah),
        pakaiTarifLibur2x: Boolean(body.pakaiTarifLibur2x),
        pakaiUangMakan: Boolean(body.pakaiUangMakan),
        uangMakanDefault: Number(body.uangMakanDefault) || 0,
        pakaiPph: Boolean(body.pakaiPph),
        pegawai: body.pegawai,
        fotoLembur: Array.isArray(body.fotoLembur) ? body.fotoLembur : [],
        statusVerifikasi: body.penandatanganId === 'bupati' ? 'menunggu_srikandi' : 'proses',
        createdBy: sessionUser.nama,
        createdAt: now,
        updatedAt: now,
      };
      db.lemburList = [newLembur, ...(db.lemburList || [])];
      await persistDb(req, db);
      sendJson(res, 201, { lembur: newLembur });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/lembur/') && method === 'PUT') {
    const id = pathname.replace('/api/lembur/', '');
    const idx = (db.lemburList || []).findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data lembur tidak ditemukan.' });
      return true;
    }
    const existing = db.lemburList[idx];
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak. Anda hanya dapat mengubah lembur bidang sendiri.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const nextPegawai = Array.isArray(body.pegawai) ? body.pegawai : existing.pegawai;
      const mergedCandidate = { ...existing, ...body };
      const lemburConflicts = findLemburConflictsServer(
        db.lemburList || [],
        db.spjList || [],
        nextPegawai,
        mergedCandidate,
        existing.id
      );
      if (lemburConflicts.length > 0) {
        sendJson(res, 409, {
          error: `Jadwal lembur bentrok / melebihi batas: ${lemburConflicts.join('; ')}.`,
          conflicts: lemburConflicts,
        });
        return true;
      }
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        bidangId: existing.bidangId,
        updatedAt: new Date().toISOString(),
      };
      db.lemburList[idx] = updated;
      await persistDb(req, db);
      sendJson(res, 200, { lembur: updated });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/lembur/') && method === 'DELETE') {
    const id = pathname.replace('/api/lembur/', '');
    const idx = (db.lemburList || []).findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data lembur tidak ditemukan.' });
      return true;
    }
    const existing = db.lemburList[idx];
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak.' });
      return true;
    }
    db.lemburList.splice(idx, 1);
    await persistDb(req, db);
    sendJson(res, 200, { ok: true });
    return true;
  }

  // ==================== NOTA DINAS ENDPOINTS ====================
  if (pathname === '/api/nota-dinas' && method === 'GET') {
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    const filterBidang = urlObj.searchParams.get('bidangId');
    let list = db.notaDinasList || [];
    if (!isAdmin) {
      list = list.filter((x) => x.bidangId === sessionUser.bidangId);
    } else if (filterBidang && filterBidang !== 'all') {
      list = list.filter((x) => x.bidangId === filterBidang);
    }
    list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    sendJson(res, 200, { notaDinasList: list });
    return true;
  }

  if (pathname === '/api/nota-dinas' && method === 'POST') {
    try {
      const body = await readBody(req);
      const canChooseBidang = sessionUser.role === 'super_admin';
      const targetBidang = canChooseBidang && body.bidangId ? body.bidangId : sessionUser.bidangId;
      const bidangObj = BIDANG_LIST.find((b) => b.id === targetBidang) || BIDANG_LIST[0];
      const pptkDefault = db.instansi?.pptk?.[targetBidang] || {
        nama: 'Pejabat Pelaksana Teknis Kegiatan',
        nip: '-',
        jabatan: 'PPTK',
        pangkat: '',
      };
      const tanggalNota = body.tanggalNota || new Date().toISOString().slice(0, 10);
      const tahun = Number(body.tahunAnggaran) || Number(tanggalNota.slice(0, 4)) || new Date().getFullYear();
      const kodeKlasifikasi = String(body.kodeKlasifikasi || '900').trim() || '900';
      const nomorUrut = String(body.nomorUrut ?? '          ');
      const kodeOpd = String(body.kodeOpd || 'IV.14').trim() || 'IV.14';
      const now = new Date().toISOString();

      const subKegiatanList = Array.isArray(body.subKegiatanList)
        ? body.subKegiatanList.map((s) => String(s || '').trim()).filter(Boolean)
        : [String(body.namaSubKegiatan || bidangObj.subKegiatan).trim()].filter(Boolean);
      const joinedSubKeg = subKegiatanList.join('; ') || bidangObj.subKegiatan;

      const newNota = {
        id: `nd-${crypto.randomUUID().slice(0, 8)}`,
        bidangId: targetBidang,
        kodeKlasifikasi,
        nomorUrut,
        kodeOpd,
        nomorNota:
          String(body.nomorNota || '').trim() ||
          `${kodeKlasifikasi}/${nomorUrut}/${kodeOpd}/${tahun}`,
        tanggalNota,
        bulanPencairan: Math.min(12, Math.max(1, Number(body.bulanPencairan) || Number(tanggalNota.slice(5, 7)) || 1)),
        tahunAnggaran: tahun,
        sifat: String(body.sifat || 'Penting').trim(),
        lampiran: String(body.lampiran || '1 (satu) berkas').trim(),
        hal: String(body.hal || 'Usulan Pencairan Dana Belanja Perjalanan Dinas (SPPD)').trim(),
        ythTujuan:
          String(body.ythTujuan || '').trim() ||
          'Pengguna Anggaran / Kuasa Pengguna Anggaran (PA/KPA) Dinas Perhubungan Kab. Lampung Selatan',
        dariPengirim:
          String(body.dariPengirim || '').trim() ||
          (subKegiatanList.length > 1
            ? `Pejabat Pelaksana Teknis Kegiatan (PPTK) — ${bidangObj.nama}`
            : `Pejabat Pelaksana Teknis Kegiatan (PPTK) Sub Kegiatan ${joinedSubKeg} — ${bidangObj.nama}`),
        tembusan:
          Array.isArray(body.tembusan) && body.tembusan.length > 0
            ? body.tembusan
            : [
                'Pejabat Penatausahaan Keuangan (PPK-SKPD)',
                'Bendahara Pengeluaran',
              ],
        namaSubKegiatan: joinedSubKeg,
        subKegiatanList,
        mekanismeDefault: body.mekanismeDefault || 'GU',
        rincianBelanja: Array.isArray(body.rincianBelanja) ? body.rincianBelanja : [],
        pptkNama: String(body.pptkNama || pptkDefault.nama).trim(),
        pptkNip: String(body.pptkNip || pptkDefault.nip).trim(),
        pptkPangkat: String(body.pptkPangkat ?? pptkDefault.pangkat ?? '').trim(),
        pptkJabatan: String(body.pptkJabatan || pptkDefault.jabatan || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)').trim(),
        createdBy: sessionUser.nama,
        createdAt: now,
        updatedAt: now,
      };
      db.notaDinasList = [newNota, ...(db.notaDinasList || [])];
      await persistDb(req, db);
      sendJson(res, 201, { notaDinas: newNota });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/nota-dinas/') && method === 'PUT') {
    const id = pathname.replace('/api/nota-dinas/', '');
    const idx = (db.notaDinasList || []).findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data Nota Dinas tidak ditemukan.' });
      return true;
    }
    const existing = db.notaDinasList[idx];
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak.' });
      return true;
    }
    try {
      const body = await readBody(req);
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        bidangId: existing.bidangId,
        updatedAt: new Date().toISOString(),
      };
      db.notaDinasList[idx] = updated;
      await persistDb(req, db);
      sendJson(res, 200, { notaDinas: updated });
      return true;
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }
  }

  if (pathname.startsWith('/api/nota-dinas/') && method === 'DELETE') {
    const id = pathname.replace('/api/nota-dinas/', '');
    const idx = (db.notaDinasList || []).findIndex((x) => x.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Data Nota Dinas tidak ditemukan.' });
      return true;
    }
    const existing = db.notaDinasList[idx];
    const isAdmin =
      sessionUser.role === 'super_admin' || sessionUser.role === 'admin_sekretariat';
    if (!isAdmin && existing.bidangId !== sessionUser.bidangId) {
      sendJson(res, 403, { error: 'Akses ditolak.' });
      return true;
    }
    db.notaDinasList.splice(idx, 1);
    await persistDb(req, db);
    sendJson(res, 200, { ok: true });
    return true;
  }

  sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
  return true;
}
