# Audit keamanan awal PINTAR

Status ini merujuk pada source code dan environment development lokal yang diperiksa pada 2026-12-17. Audit bukan sertifikasi atau penilaian production.

## Critical

Tidak ada temuan Critical yang dikonfirmasi pada scope lokal yang diperiksa. Aplikasi tetap belum layak dibuka publik karena temuan High berikut.

## High

- **Identitas akun belum diverifikasi.** Registrasi peserta terbuka dan pengguna dapat membuat akun lalu melengkapi profil sendiri. Ini tidak membuktikan bahwa orang tersebut peserta magang yang sudah diterima. Verifikasi email/identitas dan proses provisioning resmi perlu ditentukan sebelum publik.
- **Root MySQL tanpa password.** Login `root@localhost` tanpa password masih berhasil pada instance baru. Listener utama hanya `127.0.0.1:3306` dan MySQL X loopback-only, serta Laravel memakai akun `pintar_runtime` yang terbatas. Tetap amankan root sebelum komputer dipakai bersama.
- **QR absensi statis dan lokasi tidak tepercaya.** QR memuat identifier peserta yang dapat disalin. API mencegah scan masuk/pulang ganda per peserta/tanggal/tahap dan memakai waktu server, tetapi nilai jarak GPS masih dikirim browser dan dapat dimanipulasi. Terapkan desain nonce/token berumur pendek dan validasi lokasi/identitas yang sesuai kebijakan sebelum penggunaan publik.

## Medium

- **Pemulihan dan verifikasi akun belum tersedia.** Email belum diverifikasi dan alur reset/perubahan kata sandi belum disiapkan. Login dibatasi dengan throttle; password Laravel di-hash.
- **MFA belum tersedia.** Sebelum publikasi, terapkan MFA administrator (misalnya TOTP) dengan kode pemulihan sekali pakai yang disimpan sebagai hash, throttle verifikasi, dan alur pemulihan yang diaudit. Pertimbangkan kewajiban MFA untuk semua admin.
- **Cakupan edit profil peserta luas.** Peserta dapat memperbarui record miliknya sendiri termasuk kode peserta, pembagian, dan tanggal magang. Kepemilikan record diperiksa, tetapi batas field yang boleh diubah peserta perlu disepakati sebelum data resmi digunakan.
- **GET anonim membuat session database.** Route bootstrap/directory menggunakan middleware web untuk sesi autentikasi dan dapat membuat row session untuk pengunjung anonim. Probe QA menghasilkan 18 baris tambahan. Terapkan batas request, kebijakan retensi, dan pengurangan sesi guest sebelum trafik publik.
- **Hardening sesi masih development.** Session disimpan di MySQL dan endpoint tulis memakai middleware web/CSRF. Environment lokal menggunakan HTTP dan cookie non-Secure; production memerlukan HTTPS, cookie Secure, APP_DEBUG=false, domain/CORS resmi yang ketat, dan secret production terpisah.
- **Jejak review belum lengkap.** Permintaan izin menyimpan status, waktu, dan catatan review, tetapi belum menyimpan identitas reviewer sebagai audit actor. Audit trail untuk perubahan data/admin juga belum ada.
- **Foto dan bukti izin disimpan sebagai data panjang di database.** Batas input ada, tetapi retensi, penghapusan terjadwal, akses minimum, enkripsi backup, serta pemisahan file privat perlu kebijakan dan implementasi sebelum data nyata digunakan.
- **Backup belum terjadwal.** Snapshot bertimestamp berhasil direstore pada instance sementara MySQL 8.4.3 dengan 12 tabel InnoDB, 9 migration, dan foreign key aktif. Backup masih harus dijalankan manual; datadir uji yang sudah dihentikan tetap tersimpan di folder ACL-terbatas.
- **Data lama di browser/perangkat tetap ada.** Aplikasi tidak membaca atau mengimpor cache bisnis lama dan tidak menghapusnya. Perlakukan perangkat/browser lama sebagai arsip berisi data sensitif; kelola secara terpisah sesuai kebijakan perusahaan.

## Low

- **PATH Windows masih menyimpan PHP Laragon lama pada Machine PATH.** Tool tidak dapat mengubah PATH tersebut tanpa hak Administrator. Gunakan PHP 8.4.28 yang terpasang di Laragon baru dan hapus hanya entri PATH lama setelah memeriksa instalasi lain.
- **Composer CLI tertinggal.** Composer 2.8.12 memberi peringatan bahwa versi ini sudah usang; update framework/dependency berhasil, tetapi audit Packagist terakhir memakai metadata lokal setelah koneksi timeout.
- **Pemantauan belum disiapkan.** Logging dasar Laravel tersedia, tetapi alert operasional, audit log terpusat, dependency monitoring, dan prosedur insiden production belum ditetapkan.

## Kontrol yang sudah diverifikasi

- Runtime Laravel memakai satu koneksi MySQL ke `pintar_db`; user `pintar_runtime` hanya mendapat `SELECT, INSERT, UPDATE, DELETE` pada schema itu dan host `127.0.0.1`.
- `pintar_db` memakai InnoDB/utf8mb4; unique constraints mencegah email/kode peserta ganda dan scan absensi ganda pada peserta/tanggal/tahap yang sama. Relasi user-peserta dan attendance-peserta memakai foreign key.
- API data privat menggunakan sesi Laravel dan role; tamu tidak menerima daftar peserta/absensi. Login dibatasi throttle. Bootstrap bersifat baca-saja dan tidak menerima localStorage.
- Kata sandi akun baru memiliki minimum 8 karakter dan menolak daftar kecil kata sandi umum yang sama di frontend/backend. Password hashing Laravel tetap dipakai; perubahan/reset password belum memiliki alur aplikasi.
- Permintaan API tanpa header `Accept: application/json` sempat mendapat HTTP 500 karena redirect bawaan Laravel mengarah ke route login yang tidak ada. Middleware guest kini diarahkan untuk mengembalikan respons API, dan pengujian tanpa header memastikan 401.
- Laravel 13.45.0 dinaikkan ke 13.48.0 dan dependency terkunci diperbarui; Vite 8.2.2 dinaikkan ke 8.4.4. `npm audit` menemukan 0 vulnerability setelah perbaikan. Composer audit dengan metadata lokal tidak melaporkan advisory, namun perlu diulang saat Packagist dapat diakses.
- SQLite dipakai hanya oleh tes otomatis in-memory. Build/lint, Node tests, Laravel tests, migration status, API health, CORS loopback, dan grant user runtime diperiksa.
