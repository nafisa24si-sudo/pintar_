# Audit keamanan awal PINTAR

Status ini merujuk pada source code dan environment development lokal yang diperiksa pada 2026-12-17. Audit bukan sertifikasi atau penilaian production. Pembaruan hardening dicatat pada bagian akhir.

## Critical

Tidak ada temuan Critical yang dikonfirmasi pada scope lokal yang diperiksa. Aplikasi tetap belum layak dibuka publik karena temuan High berikut.

## High

- **Identitas akun belum diverifikasi.** Registrasi peserta terbuka dan pengguna dapat membuat akun lalu melengkapi profil sendiri. Ini tidak membuktikan bahwa orang tersebut peserta magang yang sudah diterima. Verifikasi email/identitas dan proses provisioning resmi perlu ditentukan sebelum publik.
- **High — root MySQL masih menerima password kosong melalui TCP loopback.** Laravel tetap memakai akun `pintar_runtime` terbatas. Tetapkan password root kuat secara manual sebelum laptop dipakai bersama; jangan reset paksa.
- **QR absensi statis dan lokasi tidak tepercaya.** QR memuat identifier peserta yang dapat disalin. API mencegah scan masuk/pulang ganda per peserta/tanggal/tahap dan memakai waktu server, tetapi nilai jarak GPS masih dikirim browser dan dapat dimanipulasi. Terapkan desain nonce/token berumur pendek dan validasi lokasi/identitas yang sesuai kebijakan sebelum penggunaan publik.

## Medium

- **Pemulihan dan verifikasi akun belum tersedia.** Email belum diverifikasi dan alur reset/perubahan kata sandi belum disiapkan. Login dibatasi dengan throttle; password Laravel di-hash.
- **MFA belum tersedia.** Sebelum publikasi, terapkan MFA administrator (misalnya TOTP) dengan kode pemulihan sekali pakai yang disimpan sebagai hash, throttle verifikasi, dan alur pemulihan yang diaudit. Pertimbangkan kewajiban MFA untuk semua admin.
- **Cakupan edit profil peserta luas.** Peserta dapat memperbarui record miliknya sendiri termasuk kode peserta, pembagian, dan tanggal magang. Kepemilikan record diperiksa, tetapi batas field yang boleh diubah peserta perlu disepakati sebelum data resmi digunakan.
- **GET anonim membuat session database.** Route bootstrap/directory menggunakan middleware web untuk sesi autentikasi dan dapat membuat row session untuk pengunjung anonim. Probe QA menghasilkan 18 baris tambahan. Terapkan batas request, kebijakan retensi, dan pengurangan sesi guest sebelum trafik publik.
- **Hardening sesi masih development.** Session disimpan di MySQL dan endpoint tulis memakai middleware web/CSRF. Environment lokal menggunakan HTTP dan cookie non-Secure; production memerlukan HTTPS, cookie Secure, APP_DEBUG=false, domain/CORS resmi yang ketat, dan secret production terpisah.
- **Jejak review sebagian tersedia.** Audit event menyimpan actor, aktivitas, waktu server, dan subject; perubahan data profil/admin yang lebih luas tetap memerlukan cakupan event tambahan.
- **Foto dan bukti izin disimpan sebagai data panjang di database.** Batas input ada, tetapi retensi, penghapusan terjadwal, akses minimum, enkripsi backup, serta pemisahan file privat perlu kebijakan dan implementasi sebelum data nyata digunakan.
- **Backup belum terjadwal.** Snapshot bertimestamp berhasil direstore pada instance sementara MySQL 8.4.3 dengan 12 tabel InnoDB, 9 migration, dan foreign key aktif. Backup masih harus dijalankan manual; datadir uji yang sudah dihentikan tetap tersimpan di folder ACL-terbatas.
- **Data lama di browser/perangkat tetap ada.** Aplikasi tidak membaca atau mengimpor cache bisnis lama dan tidak menghapusnya. Perlakukan perangkat/browser lama sebagai arsip berisi data sensitif; kelola secara terpisah sesuai kebijakan perusahaan.

## Verifikasi akhir pengamanan database — 2026-12-17

Temuan password root kosong **RESOLVED**. Login `root` tanpa password melalui TCP loopback ditolak dengan `ERROR 1045 (28000)`. Password root tidak dibaca, ditampilkan, disimpan, atau diubah oleh verifikasi.

- Laravel tetap menggunakan `pintar_runtime@127.0.0.1` dengan grant CRUD-only pada `pintar_db.*`.
- Schema aktif terverifikasi `pintar_db`; seluruh 10 migration berstatus `Ran`.
- `security_audit_events` tersedia dan berisi event audit.
- Backup berhasil setelah perubahan password root: `D:\pintar-backups\pintar_db-20261217-230134.sql`.
- Frontend build/lint lulus; Laravel 22 test dan 124 assertion lulus.

Catatan historis di bagian High yang menyebut password kosong superseded oleh hasil verifikasi akhir di atas.

## Phase 2 — autentikasi akun (2026-12-17)

Selesai di source dan automated test:

- Endpoint ubah password terautentikasi dengan verifikasi password saat ini, minimum 8 karakter, common-password check, rate limit, audit event, dan invalidasi sesi perangkat lain.
- Endpoint lupa/reset password memakai Laravel password broker, token sekali pakai, expiry/throttle bawaan, respons generik anti-account-enumeration, serta audit event tanpa menyimpan password/token mentah.
- UI participant login memiliki alur lupa password; profil participant memiliki alur ubah password.
- SMTP production belum dikonfigurasi; mailer lokal masih log. Pengiriman email production belum diklaim berhasil.

Belum selesai dan tetap menjadi risiko sebelum production:

- Email verification belum diwajibkan/diimplementasikan.
- MFA administrator belum tersedia.
- Nilai lokasi absensi masih berasal dari browser dan belum dihitung ulang server dari koordinat.
- Upload foto/bukti masih memerlukan audit MIME/content dan kebijakan storage/retensi.

## Phase 2B — account security, attendance, and data protection (2026-12-17)

Implemented and tested:

- Laravel email verification: account remains active, registration remains self-service, signed/expiring verification URL, resend throttle, same-user hash binding, and audit events.
- Admin MFA foundation: trusted TOTP library pragmarx/google2fa v8.0.3, encrypted secret, hashed one-time recovery codes, enrollment confirmation, pending login challenge, rate limiting, middleware enforcement, and audit events. Participant MFA is not required.
- Attendance backend recomputes Haversine distance from server-defined office coordinates and ignores the old client distance value. Latitude/longitude ranges, internship period, server time, radius, transaction, and unique constraints are enforced. Browser coordinates can still be spoofed by fake GPS.
- Base64 photo/evidence validation now checks data URI format, decoded byte size, declared MIME, detected MIME, and allowed types. This does not yet move existing long text storage to private files.

Pending operational step:

- Migration 2026_12_17_000004_add_mfa_fields_to_users_table must be reviewed, backed up, and run with the approved temporary administrator process on the active database. It was not run automatically.
- Admin MFA enrollment UI beyond the login challenge and API endpoints, browser E2E, physical GPS/camera testing, and production SMTP delivery remain unverified.

MFA enrollment UI is now available in Admin Panel with status, QR, OTP confirmation, and one-time recovery-code display. Recovery-code regeneration UI and production SMTP remain pending.

## Phase 3 current verification — 2026-12-17

- MFA migration 000004 is applied; all 11 migrations are Ran.
- Runtime remains pintar_runtime on pintar_db; MFA columns exist on users.
- Post-migration backup: D:\pintar-backups\pintar_db-20261217-235207.sql.
- Backend 27 tests/165 assertions and frontend 24 tests pass; lint/build pass.
- Admin MFA supports enrollment, login challenge, recovery-code regeneration, and re-authenticated disable.
- API/frontend HTTP smoke returned 200. Composer audit found no advisories and npm audit found 0 vulnerabilities.
- Edge headless screenshot did not produce an artifact; multi-viewport visual regression remains unverified.

Historical findings below are superseded where this current verification provides newer evidence.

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
- Hardening lokal: registrasi masih terbuka dan langsung aktif dengan role server `participant`; email dinormalisasi lowercase/trim dan duplicate case-insensitive ditolak, sementara unique database menangani race. Peserta tidak dapat mengganti ID/kode server atau menyisipkan role/user link melalui update profil.
- Cookie session `Secure` otomatis default aktif pada `APP_ENV=production`; production tetap wajib HTTPS. Ini belum mengubah `.env` lokal.
- Audit trail aditif untuk register/login/logout, attendance scan, dan review izin sudah ditulis di source. Migration sudah `Ran`; event audit tersimpan di `security_audit_events`. `pintar_runtime` tetap tidak mendapat DDL privilege.
- Email/identitas pendaftar tetap tidak terverifikasi; belum ada sumber resmi peserta magang. Registrasi terbuka tidak membuktikan kelayakan/resmi.
- Pengujian terbaru: Laravel 22 tes/123 assertions lulus dengan SQLite memory; frontend 24 tes, lint, build lulus. `npm audit` menemukan 0 advisory; Composer audit online tidak menemukan advisory, namun Composer 2.8.12 meminta pembaruan.
- Backup pra-migration dibuat di `D:\pintar-backups\pintar_db-20261217-140535.sql` (ACL melalui script backup). Migration berhasil memakai root hanya pada proses tersebut; `.env` Laravel tidak berubah.
- Grant runtime diverifikasi melalui `SHOW GRANTS`: hanya CRUD pada `pintar_db`, tanpa `CREATE`, `ALTER`, `DROP`, atau privilege global. Script migration menolak `pintar_runtime` dan meminta akun administrator secara interaktif.
- Analisis opsi QR/GPS dan matriks akses tersedia di `backend/docs/ATTENDANCE-SECURITY-OPTIONS.md`; tidak ada perubahan mekanisme absensi yang diterapkan tanpa persetujuan.
- Laravel 13.45.0 dinaikkan ke 13.48.0 dan dependency terkunci diperbarui; Vite 8.2.2 dinaikkan ke 8.4.4. `npm audit` menemukan 0 vulnerability setelah perbaikan. Composer audit dengan metadata lokal tidak melaporkan advisory, namun perlu diulang saat Packagist dapat diakses.
- SQLite dipakai hanya oleh tes otomatis in-memory. Build/lint, Node tests, Laravel tests, migration status, API health, CORS loopback, dan grant user runtime diperiksa.
