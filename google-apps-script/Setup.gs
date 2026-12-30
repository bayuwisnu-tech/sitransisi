/**
 * ============================================================================
 * SI-JALAN — Setup Awal Google Spreadsheet & Folder Google Drive (Setup.gs)
 * Dinas Perhubungan Kabupaten Lampung Selatan
 * ============================================================================
 * CARA MENJALANKAN (1 KLIK):
 * 1. Di editor Apps Script (di samping Code.gs), klik ikon "+" -> Skrip -> beri nama "Setup".
 * 2. Hapus isi bawaannya, lalu paste seluruh kode Setup.gs ini dan klik Simpan (Ctrl+S).
 * 3. Di toolbar atas Apps Script, pilih fungsi "setupAwalSpreadsheet" lalu klik "▶ Jalankan (Run)".
 * 4. Tunggu 3-5 detik -> Seluruh 7 sheet (Akun_Pengguna, Master_Pegawai, Master_DPA_SIPD,
 *    Master_Config, SPPD, Lembur, Nota_Dinas) beserta data awal & folder Drive langsung terisi!
 * ============================================================================
 */

function setupAwalSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Sheet Akun_Pengguna (Username & Password tiap bagian — bisa diedit langsung di sheet ini!)
  var nowIso = new Date().toISOString();
  var akunRows = [
    ['u-super', 'Admin Utama SI-JALAN', 'sekretariat', 'super_admin', 'admin', "'admin123", 'Aktif', nowIso],
    ['u-sek', 'Sekretariat', 'sekretariat', 'admin_sekretariat', 'sekretariat', "'dishub123", 'Aktif', nowIso],
    ['u-ll', 'Bidang Lalu Lintas', 'lalulintas', 'bidang', 'lalulintas', "'dishub123", 'Aktif', nowIso],
    ['u-ang', 'Bidang Angkutan', 'angkutan', 'bidang', 'angkutan', "'dishub123", 'Aktif', nowIso],
    ['u-tspk', 'Bidang TSPK', 'tspk', 'bidang', 'tspk', "'dishub123", 'Aktif', nowIso],
  ];
  setupWriteSheet_(
    ss,
    'Akun_Pengguna',
    ['ID', 'Bagian / Nama', 'Bidang ID', 'Role', 'Username', 'Password', 'Status', 'Updated At'],
    akunRows,
    false
  );

  // 2. Sheet Master_Pegawai (General Data Dinas Perhubungan Kab. Lampung Selatan)
  var defaultPegawai = [
    { id: 'peg-sek-1', nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M', nip: '19971111 202102 1 001', pangkat: 'Penata Muda Tk. I (III/b)', jabatan: 'Kasubag Perencanaan dan Keuangan', tanggalLahir: '11 November 1997', bidangId: 'sekretariat' },
    { id: 'peg-sek-2', nama: 'RAYDIMAS DARMADILLAH, S.T', nip: '20000726 202203 1 004', pangkat: 'Penata Muda (III/a)', jabatan: 'Pelaksana', tanggalLahir: '26 Juli 2000', bidangId: 'sekretariat' },
    { id: 'peg-ll-1', nama: 'AGUS KURNIAWAN, S.T', nip: '19780809 200901 1 003', pangkat: 'Pembina (IV/a)', jabatan: 'Kepala Bidang Lalu Lintas', tanggalLahir: '09 Agustus 1978', bidangId: 'lalulintas' },
    { id: 'peg-ll-2', nama: 'SEPTRIAN GIRIARDI, S.A.P', nip: '19830904 200501 1 003', pangkat: 'Penata Tk. I (III/d)', jabatan: 'Analis Kebijakan Ahli Muda', tanggalLahir: '04 September 1983', bidangId: 'lalulintas' },
    { id: 'peg-ll-3', nama: 'AGUNG PERMANA, S.Kom', nip: '19860224 200902 1 001', pangkat: 'Penata Tk. I (III/d)', jabatan: 'Penelaah Teknis Kebijakan', tanggalLahir: '24 Februari 1986', bidangId: 'lalulintas' },
    { id: 'peg-ll-4', nama: 'M. IBNU YAZID, A.Md.Tra', nip: '19990717 202203 1 001', pangkat: 'Pengatur (II/c)', jabatan: 'Pengawas Lalu Lintas Darat', tanggalLahir: '17 Juli 1999', bidangId: 'lalulintas' },
    { id: 'peg-ll-5', nama: 'NOVAN YANUAR, S.T', nip: '19840105 201001 1 007', pangkat: 'Penata (III/c)', jabatan: 'Penata Layanan Operasional', tanggalLahir: '05 Januari 1984', bidangId: 'lalulintas' },
    { id: 'peg-ll-6', nama: 'ANDI SAPUTRA, S.H', nip: '19850512 201407 1 002', pangkat: 'Penata Muda (III/a)', jabatan: 'Petugas Lalu Lintas', tanggalLahir: '12 Mei 1985', bidangId: 'lalulintas' },
    { id: 'peg-ang-1', nama: 'HENDRA WIJAYA, S.E., M.M', nip: '19790315 200604 1 005', pangkat: 'Pembina (IV/a)', jabatan: 'Kepala Bidang Angkutan', tanggalLahir: '15 Maret 1979', bidangId: 'angkutan' },
    { id: 'peg-tspk-1', nama: 'DEDI KURNIAWAN, S.T', nip: '19800720 200801 1 004', pangkat: 'Penata Tk. I (III/d)', jabatan: 'Kepala Bidang TSPK', tanggalLahir: '20 Juli 1980', bidangId: 'tspk' },
    { id: 'peg-sek-3', nama: 'GEDE MADE MARDITA, MSP, A.Md', nip: '19860501 201503 1 001', pangkat: 'Penata Muda (III/a)', jabatan: 'Bendahara Pengeluaran', tanggalLahir: '01 Mei 1986', bidangId: 'sekretariat' },
  ];
  var pegawaiRows = defaultPegawai.map(function (p) {
    return [p.id, p.nama, "'" + p.nip, p.pangkat, p.jabatan, p.tanggalLahir, JSON.stringify(p)];
  });
  setupWriteSheet_(
    ss,
    'Master_Pegawai',
    ['ID', 'Nama', 'NIP', 'Pangkat/Golongan', 'Jabatan', 'Tanggal Lahir', 'JSON_RAW'],
    pegawaiRows,
    false
  );

  // 3. Sheet Master_DPA_SIPD (Contoh rekening belanja standar SIPD-RI Dishub Lamsel)
  var defaultDpa = [
    { id: 'dpa-1', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.04.001.00001', jenisBelanja: 'Belanja Perjalanan Dinas Biasa', uraianRincian: 'Belanja Perjalanan Dinas Biasa (Luar Daerah / Provinsi)', pagu: 0 },
    { id: 'dpa-2', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.04.001.00003', jenisBelanja: 'Belanja Perjalanan Dinas Dalam Kota', uraianRincian: 'Belanja Perjalanan Dinas Dalam Daerah (Kecamatan Kab. Lampung Selatan)', pagu: 0 },
    { id: 'dpa-3', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.02.001.00071', jenisBelanja: 'Belanja Lembur', uraianRincian: 'Belanja Uang Lembur dan Uang Makan Lembur PNS/PPPK', pagu: 0 },
    { id: 'dpa-4', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.01.001.00024', jenisBelanja: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor', uraianRincian: 'Belanja Alat Tulis Kantor, Belanja Fotocopy dan Jilid', pagu: 0 },
    { id: 'dpa-5', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.01.001.00025', jenisBelanja: 'Belanja Alat/Bahan untuk Kegiatan Kantor- Kertas dan Cover', uraianRincian: 'Belanja Kertas HVS, Kertas F4/A4, dan Cover', pagu: 0 },
    { id: 'dpa-6', bidangId: 'all', kodeSubKegiatan: '2.15.01.2.01.0001', subKegiatan: 'Penyusunan Dokumen Perencanaan Perangkat Daerah', kodeRekening: '5.1.02.01.001.00029', jenisBelanja: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Komputer', uraianRincian: 'Belanja Tinta Printer dan Bahan Komputer', pagu: 0 },
  ];
  var dpaRows = defaultDpa.map(function (d) {
    return [d.id, d.bidangId, d.kodeSubKegiatan, d.subKegiatan, d.kodeRekening, d.jenisBelanja, d.uraianRincian, d.pagu, JSON.stringify(d)];
  });
  setupWriteSheet_(
    ss,
    'Master_DPA_SIPD',
    ['ID', 'Bidang', 'Kode Sub Kegiatan', 'Sub Kegiatan', 'Kode Rekening', 'Jenis Belanja', 'Uraian Rincian', 'Pagu (Rp)', 'JSON_RAW'],
    dpaRows,
    false
  );

  // 4. Sheet Master_Config (Kop Surat, Pejabat TTD, PPK, Bendahara, PPTK, Dasar Surat)
  var defaultDasar = [
    'Undang-Undang No. 22 Tahun 2009 tentang Lalu Lintas dan Angkutan Jalan;',
    'Peraturan Daerah Kabupaten Lampung Selatan Nomor 7 Tahun 2016 tentang Pembentukan dan Susunan Perangkat Daerah Kabupaten Lampung Selatan sebagaimana telah diubah dengan Peraturan Daerah Kabupaten Lampung Selatan Nomor 10 Tahun 2020;',
  ];
  var defaultInstansi = {
    pemerintah: 'PEMERINTAH KABUPATEN LAMPUNG SELATAN',
    kabupaten: 'KABUPATEN LAMPUNG SELATAN',
    dinas: 'DINAS PERHUBUNGAN',
    alamat: 'Jl. Raden Inten II – Kalianda',
    alamatSetda: 'Jalan Zainal Abidin Pagar Alam Nomor 1, Kalianda, Lampung Selatan 35513',
    teleponSetda: 'Telepon (0727) 321302, Faksimile (0727) 321302',
    telepon: '(0727) 322014',
    email: 'dishub@lampungselatankab.go.id',
    website: 'www.lampungselatankab.go.id',
    kotaKedudukan: 'Kalianda',
    kodePos: '35513',
    srikandiUrl: 'https://srikandi.arsip.go.id',
    bendahara: { nama: 'GEDE MADE MARDITA, MSP, A.Md', nip: '19860501 201503 1 001', jabatan: 'Bendahara Pengeluaran' },
    ppkKeuangan: { nama: 'BAYU WISNU SETIAWAN, S.Tr.Tra., M.M', nip: '19971111 202102 1 001', jabatan: 'Pejabat Penatausahaan Keuangan', pangkat: 'Penata Muda Tk. I (III/b)' },
    pptk: {
      sekretariat: { nama: 'Sekretaris Dinas Perhubungan', nip: '-', jabatan: 'Sekretaris' },
      lalulintas: { nama: 'AGUS KURNIAWAN, S.T', nip: '19780809 200901 1 003', jabatan: 'Kepala Bidang Lalu Lintas' },
      angkutan: { nama: 'Kepala Bidang Angkutan', nip: '-', jabatan: 'PPTK Bidang Angkutan' },
      tspk: { nama: 'Kepala Bidang TSPK', nip: '-', jabatan: 'PPTK Bidang TSPK' },
    },
  };
  var defaultPejabat = [
    { id: 'bupati', jabatanLabel: 'Bupati', jabatanResmi: 'BUPATI LAMPUNG SELATAN', atasNama: '', nama: 'Bupati Lampung Selatan', pangkat: '', nip: '', kopJenis: 'bupati', useSrikandi: true, keterangan: 'Wajib diurus & ditandatangani secara elektronik melalui Aplikasi SRIKANDI.' },
    { id: 'sekda', jabatanLabel: 'Sekretaris Daerah', jabatanResmi: 'Sekretaris Daerah Kabupaten Lampung Selatan', atasNama: 'a.n. Bupati Lampung Selatan', nama: 'Sekretaris Daerah Kabupaten Lampung Selatan', pangkat: 'Pembina Utama Madya (IV/d)', nip: '-', kopJenis: 'setda', useSrikandi: false, keterangan: 'Penandatanganan melalui Sekretariat Daerah Kabupaten Lampung Selatan.' },
    { id: 'asisten_ekbang', jabatanLabel: 'Asisten Bidang Ekonomi dan Pembangunan', jabatanResmi: 'Asisten Perekonomian dan Pembangunan\nSekretariat Daerah Kabupaten Lampung Selatan', atasNama: '', nama: 'Dr. Tri Umaryani, S.P., M.Si.', pangkat: 'Pembina Utama Muda (IV/c)', nip: '19751229 199902 2 001', kopJenis: 'setda', useSrikandi: false, keterangan: 'Asisten Perekonomian dan Pembangunan Setdakab Lampung Selatan.' },
    { id: 'kadishub', jabatanLabel: 'Kepala Dinas Perhubungan', jabatanResmi: 'KEPALA DINAS PERHUBUNGAN\nKABUPATEN LAMPUNG SELATAN', atasNama: '', nama: 'DJUANDA, S.H., M.M.', pangkat: 'Pembina (IV/a)', nip: '19760514 200902 1 001', kopJenis: 'dishub', useSrikandi: false, keterangan: 'Kepala Dinas Perhubungan / PPK Kabupaten Lampung Selatan.' },
  ];
  var configRows = [
    ['instansi', JSON.stringify(defaultInstansi)],
    ['pejabatPenandatangan', JSON.stringify(defaultPejabat)],
    [
      'dasarSuratPerBidang',
      JSON.stringify({
        sekretariat: defaultDasar,
        lalulintas: defaultDasar,
        angkutan: defaultDasar,
        tspk: defaultDasar,
      }),
    ],
  ];
  setupWriteSheet_(ss, 'Master_Config', ['Key', 'JSON_RAW'], configRows, false);

  // 5. Sheet Transaksi (SPPD, Lembur, Nota_Dinas — header siap pakai jika masih kosong)
  setupWriteSheet_(
    ss,
    'SPPD',
    ['ID', 'Tahun', 'Bidang', 'Nomor ST', 'Nomor SPPD', 'Tgl Berangkat', 'Tgl Kembali', 'Tujuan', 'Peruntukan', 'Pegawai', 'Estimasi Biaya (Rp)', 'Jml Foto', 'Status', 'Updated At', 'JSON_RAW'],
    [],
    false
  );
  setupWriteSheet_(
    ss,
    'Lembur',
    ['ID', 'Tahun', 'Bidang', 'Nomor SPT', 'Tgl Mulai', 'Tgl Selesai', 'Peruntukan', 'Pegawai', 'Jml Foto', 'Updated At', 'JSON_RAW'],
    [],
    false
  );
  setupWriteSheet_(
    ss,
    'Nota_Dinas',
    ['ID', 'Tahun', 'Bulan', 'Bidang', 'Nomor Nota', 'Sub Kegiatan', 'Mekanisme', 'Total Usulan (Rp)', 'Updated At', 'JSON_RAW'],
    [],
    false
  );

  // 6. Hapus Sheet1 bawaan jika masih kosong
  var defaultSheet1 = ss.getSheetByName('Sheet1');
  if (defaultSheet1 && defaultSheet1.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet1);
  }

  // 7. Siapkan struktur folder Google Drive Foto Kegiatan tahun berjalan
  var rootFolder = getOrCreateRootPhotoFolder();
  var tahunIni = String(new Date().getFullYear());
  var yearFolder = getOrCreateSubFolder(rootFolder, tahunIni);
  var bidangList = ['Sekretariat', 'Bidang Lalu Lintas', 'Bidang Angkutan', 'Bidang TSPK'];
  for (var b = 0; b < bidangList.length; b++) {
    var bf = getOrCreateSubFolder(yearFolder, bidangList[b]);
    getOrCreateSubFolder(bf, 'SPPD');
    getOrCreateSubFolder(bf, 'Lembur');
  }

  Logger.log('=== SETUP AWAL SI-JALAN SELESAI ===');
  Logger.log('Spreadsheet: ' + ss.getUrl());
  Logger.log('Folder Foto Drive: ' + rootFolder.getUrl());
}

/**
 * Helper: membuat sheet & mengisi data awal hanya jika sheet masih kosong (atau forceOverwrite = true)
 */
function setupWriteSheet_(ss, name, headers, rows, forceOverwrite) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (!forceOverwrite && sheet.getLastRow() >= 2) {
    Logger.log('Sheet "' + name + '" sudah berisi data (' + (sheet.getLastRow() - 1) + ' baris) — dilewati agar tidak menimpa data.');
    return sheet;
  }
  sheet.clearContents();
  var allRows = [headers].concat(rows || []);
  sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
  sheet
    .getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#0B2A4A')
    .setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
  for (var c = 1; c <= Math.min(headers.length, 10); c++) {
    sheet.autoResizeColumn(c);
  }
  return sheet;
}
