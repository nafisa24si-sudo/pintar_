# PINTAR Laravel API

Backend API Laravel untuk React di repository induk. Database bisnis aktif adalah MySQL `pintar_db`; jangan arahkan runtime ke arsip database Laragon lama atau SQLite.

## Environment lokal yang diverifikasi

- Laragon baru: `D:\laragon`
- MySQL: 8.4.3, hanya mendengarkan pada `127.0.0.1:3306`
- Datadir baru: `D:\laragon\data\mysql-8.4`
- Database: `pintar_db`, `utf8mb4` / `utf8mb4_0900_ai_ci`
- PHP: 8.4.28 NTS x64; `composer.lock` meminta PHP minimal 8.4.1
- Laravel: 13.45.0
- Kredensial runtime disimpan di `.env` lokal yang diabaikan Git. Jangan salin ke frontend atau dokumentasi.
- Akun `root@localhost` pada MySQL baru masih memakai kondisi password awal yang kosong; server hanya terikat loopback, tetapi root perlu diamankan manual sebelum komputer dipakai bersama.

## Menyiapkan database pada instalasi baru

1. Pastikan MySQL Laragon menggunakan datadir baru dan bind `127.0.0.1`; jangan Start All sebelum memeriksa service dan port yang sudah aktif.
2. Pastikan `pintar_db` belum ada atau benar-benar kosong pada instance yang dipilih. Jangan menghapus atau mengimpor data arsip.
3. Buat schema `pintar_db` dengan `utf8mb4` dan `utf8mb4_0900_ai_ci`.
4. Buat user runtime khusus pada host loopback dan berikan hanya `SELECT, INSERT, UPDATE, DELETE` pada `pintar_db.*`. Jangan gunakan `root` dari Laravel.
5. Salin `.env.example` menjadi `.env`, pertahankan `APP_KEY` yang sudah ada, lalu isi koneksi MySQL. Jangan commit `.env`.
6. Periksa database dan migration, lalu jalankan `php artisan migrate` dengan akun migrasi sementara yang hanya memiliki hak DDL pada `pintar_db.*`. Hapus akun migrasi sementara setelah selesai. Jangan gunakan `migrate:fresh`, `migrate:reset`, `db:wipe`, atau seeder.
7. Buat akun administrator melalui `php artisan pintar:admin`. Perintah meminta nama, email, dan kata sandi secara interaktif; kata sandi minimal 8 karakter, kata sandi umum ditolak, password tidak dicetak dan di-hash oleh Laravel. Perintah menolak email yang sudah ada.

Untuk laptop ini `.env` sudah menunjuk ke schema baru dan user runtime dengan hak CRUD terbatas. Status migration dapat diperiksa dengan `php artisan migrate:status`.

## Menjalankan lokal

```powershell
   $env:PATH = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64;' + $env:PATH
Set-Location D:\pintar\backend
php artisan serve --host=127.0.0.1 --port=8000
```

Di terminal terpisah pada `D:\pintar`, jalankan `npm run dev -- --host 127.0.0.1`. Frontend hanya memanggil Laravel API; MySQL tidak diekspos ke browser. Ketika MySQL tidak tersedia, API mengembalikan error dan tidak beralih ke SQLite.

SQLite `:memory:` pada `phpunit.xml` hanya untuk automated tests dan bukan fallback aplikasi. Machine PATH Windows masih mempunyai satu entri PHP lama; sampai entri itu dihapus dengan hak Administrator, awali sesi terminal dengan PATH di atas.

## Data browser

Data peserta, akun, absensi, dan izin disimpan di MySQL dan dipertahankan di memori browser selama sesi. Browser tidak menulis riwayat bisnis ke localStorage; bootstrap tidak menerima payload localStorage dan tidak mengimpor data lama. Preferensi pengingat/notifikasi browser tetap berada di localStorage. Arsip localStorage dan file SQLite lama tidak dihapus.

## Backup dan pemulihan

Jalankan dari PowerShell:

```powershell
Set-Location D:\pintar\backend
.\scripts\backup-mysql.ps1
```

Backup bertimestamp berada di `D:\pintar-backups`, di luar repository dan datadir, dengan ACL Windows terbatas. Langkah pemulihan serta uji pemulihan terisolasi ada di [docs/DATABASE-BACKUP.md](docs/DATABASE-BACKUP.md).

## Batas kesiapan publik

Environment ini hanya untuk pengembangan lokal. Pendaftaran akun masih terbuka tanpa verifikasi email atau bukti identitas; kode QR peserta statis; jarak GPS absensi masih dikirim oleh browser; kebijakan retensi bukti izin, audit trail, pemulihan akun, dan monitoring belum ditetapkan. Jangan menganggap aplikasi siap produksi sebelum kontrol tersebut ditinjau dan dilengkapi.

Kebijakan kata sandi akun baru adalah minimal 8 karakter untuk semua role, tanpa batas maksimum yang ditetapkan aplikasi dan tanpa persyaratan komposisi karakter; beberapa kata sandi umum ditolak. Login tetap menerima password akun yang sudah tersimpan tanpa mengubahnya. Form perubahan dan reset password belum tersedia. MFA belum diimplementasikan; sebelum publikasi, utamakan TOTP wajib untuk administrator, kode pemulihan sekali pakai yang disimpan dalam bentuk hash, pembatasan percobaan, dan uji pemulihan akun.

Temuan audit awal dengan tingkat risiko dan batasnya ada di [docs/SECURITY-AUDIT.md](docs/SECURITY-AUDIT.md).
