# PINTAR

PINTAR (Pelindo Internship & Talent Administration Resource) adalah aplikasi pendataan dan administrasi peserta magang yang sudah diterima. Frontend menggunakan React, Vite, Tailwind CSS, QR Code, dan `html5-qrcode`; backend menggunakan Laravel API dan MySQL.

## Menjalankan aplikasi lokal

Gunakan Laragon di `D:\laragon`, MySQL 8.4.3 pada `127.0.0.1:3306`, PHP 8.4.28, dan database `pintar_db`. Datadir MySQL baru adalah `D:\laragon\data\mysql-8.4`; database Laragon lama merupakan arsip dan tidak dipakai.

1. Jalankan MySQL Laragon setelah memastikan tidak ada service lain yang memakai port 3306.
2. Dari `backend`, jalankan API:

   ```powershell
   $env:PATH = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64;' + $env:PATH
   php artisan serve --host=127.0.0.1 --port=8000
   ```

3. Dari root repository, jalankan frontend di terminal lain:

   ```powershell
   npm run dev -- --host 127.0.0.1
   ```

Konfigurasi aktual disimpan pada `backend/.env` yang diabaikan Git. Jangan menaruh kredensial MySQL dalam frontend. Detail penyiapan ulang ada di [backend/README.md](backend/README.md).

## Sumber data

Alur data bisnis adalah React → Laravel API → MySQL `pintar_db`. Akun, profil peserta, absensi, sesi Laravel, dan izin/sakit menggunakan database ini. Runtime Laravel default ke MySQL; SQLite hanya dikonfigurasi sebagai database in-memory untuk tes otomatis.

Bootstrap API bersifat baca-saja. Data peserta/absensi lama pada localStorage tidak diimpor ke database baru. Data bisnis hanya disimpan di MySQL dan berada di memori browser selama sesi; hanya preferensi notifikasi/pengingat yang disimpan di browser. File localStorage dan SQLite lama tidak dihapus.

## Akun dan akses

Peserta masuk menggunakan sesi server Laravel. Akun administrator awal dibuat secara interaktif:

```powershell
Set-Location D:\pintar\backend
$env:PATH = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64;' + $env:PATH
php artisan pintar:admin
```

Password administrator diminta tanpa ditampilkan dan di-hash Laravel. Operasi manajemen peserta, absensi, dan izin dilindungi sesi serta role. Akun runtime MySQL tidak memakai `root` dan dibatasi pada schema `pintar_db`.

Pendaftaran peserta masih terbuka dan belum memakai verifikasi email atau bukti identitas. Aktivasi/migrasi akun lama dinonaktifkan untuk mencegah pemakaian data dari database arsip.

## Fitur

- Dashboard, data peserta, periode magang, bagian, institusi/program studi, ID Card, sertifikat, dan rekap.
- QR ID Card dan pencatatan scan masuk/pulang; waktu scan dihitung server dalam zona Asia/Jakarta.
- Riwayat absensi, pengajuan izin/sakit, pemeriksaan administrator, dan pengingat browser.
- Migration Laravel merupakan sumber struktur schema. Jangan jalankan seeder contoh ke database aplikasi.

## Verifikasi

```powershell
npm test
npm run lint
npm run build
Set-Location backend
$env:PATH = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64;' + $env:PATH
php artisan test
php artisan migrate:status
```

Tes Laravel menggunakan SQLite `:memory:` dan tidak mengubah database aplikasi.

## Backup

Jalankan `backend/scripts/backup-mysql.ps1`; backup bertimestamp disimpan di `D:\pintar-backups`, di luar repository dan datadir. Lihat [backend/docs/DATABASE-BACKUP.md](backend/docs/DATABASE-BACKUP.md) untuk restore terisolasi, jadwal, dan retensi.

## Batas sebelum penggunaan publik

Environment laptop dan Laragon ditujukan hanya untuk pengembangan. Sebelum penggunaan publik, tinjau verifikasi identitas/email, pengendalian pendaftaran, pemulihan akun, validasi lokasi absensi yang lebih tepercaya, replay QR, audit trail, perlindungan bukti dan data pribadi, konfigurasi HTTPS/cookie/CORS production, backup terkelola, monitoring, firewall, dan prosedur rollback. GPS yang dikirim browser tidak membuktikan lokasi dan QR peserta bersifat statis.
