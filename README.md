# SITRANSISI — Sistem Informasi Transparansi Administrasi

Aplikasi web untuk memudahkan pembuatan, pengelolaan, verifikasi, dan pencetakan **SPJ SPPD** Dinas Perhubungan secara cepat, transparan, dan rapi.

## Fitur Utama

### 1. Login & Hak Akses Per Bidang (RBAC)
Setiap bidang memiliki akun dan ruang data terpisah:
| Bidang | Username Demo | Password Demo | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin Utama** | `admin` | `admin123` | Generate/import pegawai dari Excel/Word, edit pegawai, ubah Pejabat TTD (Sekda, Asisten Ekbang, Kadishub, Bupati) & Kop Surat |
| **Bidang Lalu Lintas** | `lalulintas` | `dishub123` | Kelola & cetak SPJ khusus Bidang Lalu Lintas |
| **Bidang Angkutan** | `angkutan` | `dishub123` | Kelola & cetak SPJ khusus Bidang Angkutan |
| **Bidang TSPK** | `tspk` | `dishub123` | Kelola & cetak SPJ khusus Bidang TSPK |
| **Sekretariat** | `sekretariat` | `dishub123` | Kelola SPJ Sekretariat + Koordinator Verifikasi seluruh bidang & Master Data |

### 2. Input Cepat → 7 Dokumen Resmi SPJ SPPD Otomatis
Cukup isi:
- **Nama Pegawai** (pilih dari daftar pegawai bidang atau ketik langsung)
- **Pejabat Penandatangan Surat Tugas (ST)**:
  - **Bupati** *(otomatis menampilkan alur & tautan pengurusan ke **Aplikasi SRIKANDI**)*
  - **Sekretaris Daerah**
  - **Asisten Bidang Ekonomi dan Pembangunan**
  - **Kepala Dinas Perhubungan**
- **Hari, Tanggal & Jam Surat Tugas**
- **Peruntukan / Maksud Perjalanan Dinas**

Otomatis menghasilkan **7 berkas resmi siap cetak (A4 / PDF)**:
1. **Surat Tugas (ST)**
2. **Blangko SPPD** (Lembar I & Lembar II Visum)
3. **Tanda Terima SPPD** (Kwitansi + Terbilang otomatis)
4. **Rincian SPPD** (+ Perhitungan SPPD Rampung)
5. **Lampiran SPPD** (Daftar Pengeluaran Riil & Daftar Pelaksana)
6. **Laporan Hasil Perjalanan Dinas**
7. **Foto Kegiatan SPPD** (Upload & dokumentasi rapi siap cetak)

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.
