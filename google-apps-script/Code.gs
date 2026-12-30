/**
 * ============================================================================
 * SI-JALAN — Google Spreadsheet & Google Drive Cloud Bridge
 * Dinas Perhubungan Kabupaten Lampung Selatan
 * ============================================================================
 * CARA PASANG (3 MENIT):
 * 1. Buat Google Spreadsheet baru di Google Drive (misal: "Database SI-JALAN Dishub Lamsel").
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus semua kode bawaan, lalu tempel (paste) seluruh kode ini dan klik Simpan.
 * 4. (Opsional) Ubah SECRET_TOKEN di bawah jika ingin sandi khusus, dan isi DRIVE_FOLDER_ID
 *    jika ingin memakai folder Drive tertentu (kosongkan agar otomatis dibuatkan folder baru).
 * 5. Klik tombol "Terapkan" (Deploy) -> "Deployment baru" (New deployment):
 *    - Pilih jenis: Aplikasi web (Web app)
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 *    - Klik Terapkan -> Izinkan akses Google Sheets & Google Drive -> Salin URL Web App.
 * 6. Tempel URL Web App & SECRET_TOKEN ke menu Data Master -> Cloud Google di SI-JALAN
 *    (dan tambahkan juga ke Vercel Environment Variables: GOOGLE_APPS_SCRIPT_URL &
 *    GOOGLE_APPS_SCRIPT_TOKEN agar permanen untuk semua komputer 4 bidang).
 * ============================================================================
 */

var SECRET_TOKEN = 'SIJALAN-DISHUB-LAMSEL-2026';
var DRIVE_FOLDER_ID = '1KZ4cRGH3rR6GehEIED1YG9u4q55DDUiU'; // Folder Google Drive SI-JALAN Dishub Lampung Selatan

function doGet() {
  return jsonResponse({
    ok: true,
    app: 'SI-JALAN Google Sheets & Drive Bridge',
    message: 'Endpoint aktif. Gunakan POST dengan token untuk sinkronisasi.',
  });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);

    if (SECRET_TOKEN && String(payload.token || '') !== String(SECRET_TOKEN)) {
      return jsonResponse({ ok: false, error: 'Token rahasia tidak cocok (Unauthorized).' });
    }

    var action = String(payload.action || '');
    if (action === 'ping') {
      return handlePing();
    }
    if (action === 'load_all') {
      return handleLoadAll();
    }
    if (action === 'sync_db') {
      return handleSyncDb(payload.db || {});
    }
    if (action === 'upload_image') {
      return handleUploadImage(payload);
    }

    return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateRootPhotoFolder() {
  var props = PropertiesService.getScriptProperties();
  var folderId = DRIVE_FOLDER_ID || props.getProperty('SIJALAN_PHOTO_FOLDER_ID') || '';
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {
      // Folder lama terhapus, buat baru
    }
  }
  var folder = DriveApp.createFolder('SI-JALAN Foto Kegiatan');
  props.setProperty('SIJALAN_PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

function getOrCreateSubFolder(parent, name) {
  var safeName = String(name || 'Umum').replace(/[\\\/:*?"<>|]/g, '-').trim() || 'Umum';
  var it = parent.getFoldersByName(safeName);
  if (it.hasNext()) return it.next();
  return parent.createFolder(safeName);
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0B2A4A')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function writeTableSheet(ss, name, headers, rows) {
  var sheet = getOrCreateSheet(ss, name, headers);
  sheet.clearContents();
  var allRows = [headers].concat(rows || []);
  sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
  sheet
    .getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#0B2A4A')
    .setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
}

function readJsonColumnFromSheet(ss, name, jsonColIndex1Based) {
  var sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, jsonColIndex1Based, sheet.getLastRow() - 1, 1).getValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var cell = String(values[i][0] || '').trim();
    if (!cell) continue;
    try {
      out.push(JSON.parse(cell));
    } catch (e) {
      // skip invalid row
    }
  }
  return out;
}

function handlePing() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var folder = getOrCreateRootPhotoFolder();
  return jsonResponse({
    ok: true,
    spreadsheetName: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    folderName: folder.getName(),
    folderUrl: folder.getUrl(),
    folderId: folder.getId(),
    timestamp: new Date().toISOString(),
  });
}

function handleUploadImage(payload) {
  var dataUrl = String(payload.dataUrl || '');
  if (!dataUrl) {
    return jsonResponse({ ok: false, error: 'Data gambar kosong.' });
  }

  var mimeType = 'image/jpeg';
  var base64Data = dataUrl;
  var match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    mimeType = match[1];
    base64Data = match[2];
  }

  var ext = mimeType.indexOf('png') >= 0 ? 'png' : 'jpg';
  var safeFileName =
    String(payload.fileName || 'foto_' + new Date().getTime())
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/\.(jpg|jpeg|png|webp)$/i, '') +
    '.' +
    ext;

  var rootFolder = getOrCreateRootPhotoFolder();
  var yearFolder = getOrCreateSubFolder(rootFolder, String(payload.year || new Date().getFullYear()));
  var bidangFolder = getOrCreateSubFolder(yearFolder, String(payload.bidangNama || 'Umum'));
  var katFolder = getOrCreateSubFolder(bidangFolder, String(payload.kategori || 'SPPD'));

  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType, safeFileName);
  var file = katFolder.createFile(blob);

  // Set akses lihat-saja dengan link agar bisa langsung tampil & dicetak di dokumen A4 SI-JALAN
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var fileId = file.getId();

  return jsonResponse({
    ok: true,
    fileId: fileId,
    url: 'https://lh3.googleusercontent.com/d/' + fileId + '=w1200',
    driveViewUrl: 'https://drive.google.com/file/d/' + fileId + '/view',
    folderPath:
      rootFolder.getName() +
      '/' +
      yearFolder.getName() +
      '/' +
      bidangFolder.getName() +
      '/' +
      katFolder.getName(),
  });
}

function handleSyncDb(db) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Sheet SPPD
  var spjRows = (db.spjList || []).map(function (s) {
    var tahun = String(s.tanggalBerangkat || s.tanggalSurat || '').slice(0, 4);
    var pegawaiNama = (s.pegawai || [])
      .map(function (p) {
        return p.nama;
      })
      .join(', ');
    var rb = s.rincianBiaya || {};
    var jmlPeg = Math.max(1, (s.pegawai || []).length);
    var total =
      (Number(rb.uangHarianPerOrang) || 0) * (Number(rb.jumlahHari) || 1) * jmlPeg +
      (Number(rb.transportTotal) || 0) +
      (Number(rb.penginapanPerMalam) || 0) * (Number(rb.jumlahMalam) || 0) * jmlPeg +
      (Number(rb.representasi) || 0);
    return [
      s.id || '',
      tahun,
      s.bidangId || '',
      s.nomorST || '',
      s.nomorSPPD || '',
      s.tanggalBerangkat || '',
      s.tanggalKembali || '',
      s.tempatTujuan || '',
      s.peruntukan || '',
      pegawaiNama,
      total,
      (s.fotoKegiatan || []).length,
      s.statusVerifikasi || '',
      s.updatedAt || '',
      JSON.stringify(s),
    ];
  });
  writeTableSheet(
    ss,
    'SPPD',
    [
      'ID',
      'Tahun',
      'Bidang',
      'Nomor ST',
      'Nomor SPPD',
      'Tgl Berangkat',
      'Tgl Kembali',
      'Tujuan',
      'Peruntukan',
      'Pegawai',
      'Estimasi Biaya (Rp)',
      'Jml Foto',
      'Status',
      'Updated At',
      'JSON_RAW',
    ],
    spjRows
  );

  // 2. Sheet Lembur
  var lemburRows = (db.lemburList || []).map(function (l) {
    var tahun = String(l.tanggalMulai || l.tanggalSurat || '').slice(0, 4);
    var pegawaiNama = (l.pegawai || [])
      .map(function (p) {
        return p.nama;
      })
      .join(', ');
    return [
      l.id || '',
      tahun,
      l.bidangId || '',
      l.nomorSPT || '',
      l.tanggalMulai || '',
      l.tanggalSelesai || '',
      l.peruntukan || '',
      pegawaiNama,
      (l.fotoLembur || []).length,
      l.updatedAt || '',
      JSON.stringify(l),
    ];
  });
  writeTableSheet(
    ss,
    'Lembur',
    [
      'ID',
      'Tahun',
      'Bidang',
      'Nomor SPT',
      'Tgl Mulai',
      'Tgl Selesai',
      'Peruntukan',
      'Pegawai',
      'Jml Foto',
      'Updated At',
      'JSON_RAW',
    ],
    lemburRows
  );

  // 3. Sheet Nota Dinas
  var notaRows = (db.notaDinasList || []).map(function (n) {
    var totalUsulan = (n.rincianBelanja || []).reduce(function (acc, item) {
      return acc + (Number(item.jumlah) || 0);
    }, 0);
    return [
      n.id || '',
      n.tahunAnggaran || '',
      n.bulanPencairan || '',
      n.bidangId || '',
      n.nomorNota || '',
      n.namaSubKegiatan || '',
      n.mekanismeDefault || '',
      totalUsulan,
      n.updatedAt || '',
      JSON.stringify(n),
    ];
  });
  writeTableSheet(
    ss,
    'Nota_Dinas',
    [
      'ID',
      'Tahun',
      'Bulan',
      'Bidang',
      'Nomor Nota',
      'Sub Kegiatan',
      'Mekanisme',
      'Total Usulan (Rp)',
      'Updated At',
      'JSON_RAW',
    ],
    notaRows
  );

  // 4. Sheet Master Pegawai (General Data)
  var pegawaiRows = (db.pegawai || []).map(function (p) {
    return [
      p.id || '',
      p.nama || '',
      "'" + (p.nip || '-'),
      p.pangkat || '-',
      p.jabatan || '-',
      p.tanggalLahir || '-',
      JSON.stringify(p),
    ];
  });
  writeTableSheet(
    ss,
    'Master_Pegawai',
    ['ID', 'Nama', 'NIP', 'Pangkat/Golongan', 'Jabatan', 'Tanggal Lahir', 'JSON_RAW'],
    pegawaiRows
  );

  // 5. Sheet Master DPA SIPD
  var dpaRows = (db.dpaBelanja || []).map(function (d) {
    return [
      d.id || '',
      d.bidangId || 'all',
      d.kodeSubKegiatan || '',
      d.subKegiatan || '',
      d.kodeRekening || '',
      d.jenisBelanja || '',
      d.uraianRincian || '',
      Number(d.pagu) || 0,
      JSON.stringify(d),
    ];
  });
  writeTableSheet(
    ss,
    'Master_DPA_SIPD',
    [
      'ID',
      'Bidang',
      'Kode Sub Kegiatan',
      'Sub Kegiatan',
      'Kode Rekening',
      'Jenis Belanja',
      'Uraian Rincian',
      'Pagu (Rp)',
      'JSON_RAW',
    ],
    dpaRows
  );

  // 6. Sheet Master Config (Instansi, Pejabat TTD, Dasar Surat)
  var configRows = [
    ['instansi', JSON.stringify(db.instansi || {})],
    ['pejabatPenandatangan', JSON.stringify(db.pejabatPenandatangan || [])],
    ['dasarSuratPerBidang', JSON.stringify(db.dasarSuratPerBidang || {})],
  ];
  writeTableSheet(ss, 'Master_Config', ['Key', 'JSON_RAW'], configRows);

  // 7. Sheet Akun Pengguna (Username & Password per Bagian — bisa diedit langsung di Spreadsheet!)
  var userRows = (db.users || []).map(function (u) {
    return [
      u.id || '',
      u.nama || '',
      u.bidangId || 'sekretariat',
      u.role || 'bidang',
      u.username || '',
      u.password ? "'" + String(u.password) : '',
      u.status || 'Aktif',
      u.updatedAt || new Date().toISOString(),
    ];
  });
  if (userRows.length > 0) {
    writeTableSheet(
      ss,
      'Akun_Pengguna',
      ['ID', 'Bagian / Nama', 'Bidang ID', 'Role', 'Username', 'Password', 'Status', 'Updated At'],
      userRows
    );
  }

  return jsonResponse({
    ok: true,
    syncedAt: new Date().toISOString(),
    counts: {
      spj: spjRows.length,
      lembur: lemburRows.length,
      notaDinas: notaRows.length,
      pegawai: pegawaiRows.length,
      dpaBelanja: dpaRows.length,
      users: userRows.length,
    },
  });
}

function handleLoadAll() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var spjList = readJsonColumnFromSheet(ss, 'SPPD', 15);
  var lemburList = readJsonColumnFromSheet(ss, 'Lembur', 11);
  var notaDinasList = readJsonColumnFromSheet(ss, 'Nota_Dinas', 10);
  var pegawai = readJsonColumnFromSheet(ss, 'Master_Pegawai', 7);
  var dpaBelanja = readJsonColumnFromSheet(ss, 'Master_DPA_SIPD', 9);

  // Baca Sheet Akun_Pengguna (Username & Password per Bagian)
  var users = [];
  var userSheet = ss.getSheetByName('Akun_Pengguna');
  if (userSheet && userSheet.getLastRow() >= 2) {
    var uVals = userSheet.getRange(2, 1, userSheet.getLastRow() - 1, 8).getValues();
    for (var j = 0; j < uVals.length; j++) {
      var uRow = uVals[j];
      var uname = String(uRow[4] || '').trim();
      var upass = String(uRow[5] || '').trim();
      if (!uname) continue;
      users.push({
        id: String(uRow[0] || 'u-' + (j + 1)).trim(),
        nama: String(uRow[1] || uname).trim(),
        bidangId: String(uRow[2] || 'sekretariat').trim(),
        role: String(uRow[3] || 'bidang').trim(),
        username: uname,
        password: upass,
        status: String(uRow[6] || 'Aktif').trim() || 'Aktif',
        updatedAt: String(uRow[7] || '').trim(),
      });
    }
  }

  var configObj = {};
  var cfgSheet = ss.getSheetByName('Master_Config');
  if (cfgSheet && cfgSheet.getLastRow() >= 2) {
    var cfgVals = cfgSheet.getRange(2, 1, cfgSheet.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < cfgVals.length; i++) {
      var k = String(cfgVals[i][0] || '').trim();
      var v = String(cfgVals[i][1] || '').trim();
      if (k && v) {
        try {
          configObj[k] = JSON.parse(v);
        } catch (e) {
          // ignore
        }
      }
    }
  }

  return jsonResponse({
    ok: true,
    db: {
      spjList: spjList,
      lemburList: lemburList,
      notaDinasList: notaDinasList,
      pegawai: pegawai,
      dpaBelanja: dpaBelanja,
      users: users,
      instansi: configObj.instansi || null,
      pejabatPenandatangan: configObj.pejabatPenandatangan || null,
      dasarSuratPerBidang: configObj.dasarSuratPerBidang || null,
    },
  });
}
