# QA dan stabilisasi PINTAR

## Phase 3B current status — 2026-12-18

- Playwright is installed with a reproducible package-lock entry and uses installed Microsoft Edge through the Chromium channel.
- E2E smoke suite: 8/8 passed across desktop 1366x768 and mobile 390x844. Screenshots are stored under test-results/*/landing-*.png.
- The suite mocks API responses and therefore does not write to pintar_db.
- MySQL concurrency testing is not marked complete because an isolated MySQL instance was not available without touching the active database.
- Physical camera/GPS/print and SMTP production remain manual/infrastructure checks.

## Phase 3 current verification — 2026-12-17

- Migration status: 11/11 Ran; MFA columns verified in active users table.
- Database/runtime: pintar_db through pintar_runtime@127.0.0.1; no second active schema was created.
- Backup after migration succeeded: D:\pintar-backups\pintar_db-20261217-235207.sql.
- Backend: 27 tests/165 assertions. Frontend: 24 tests. Lint/build/diff check pass.
- Backend health and frontend preview both returned HTTP 200.
- Bundle sizes measured: main JS 402,985 bytes, ESM chunk 367,903 bytes, CSS 136,801 bytes.
- Composer audit: no advisories. npm audit: 0 vulnerabilities.
- Physical device, SMTP production, Playwright E2E, MySQL concurrency, and visual multi-viewport artifact remain open.

Pemeriksaan lokal pada 2026-12-17. Ini bukan sertifikasi keamanan, pengujian produksi, atau persetujuan deployment. Database aktif tidak menerima record uji dan tidak ada data lama yang diimpor.

## Verifikasi akhir database — 2026-12-17

- Login `root` tanpa password ditolak dengan `ERROR 1045 (28000)`; password root tidak diminta, ditampilkan, disimpan, atau diubah.
- Runtime terverifikasi sebagai `pintar_runtime@127.0.0.1` pada `pintar_db`; grant tetap CRUD-only.
- Seluruh 10 migration berstatus `Ran`; `security_audit_events` tersedia dan berisi 1 event audit.
- Backup berhasil setelah perubahan password root: `D:\pintar-backups\pintar_db-20261217-230134.sql`.
- Frontend build/lint lulus; backend Laravel lulus 22 test/124 assertion.
- Tidak ada perubahan UI, ID Card, registrasi, atau mekanisme absensi.

## Phase 2 — verifikasi kelompok autentikasi

- Backend test: 24 test/139 assertion lulus.
- Frontend test: 24 test lulus; lint dan production build lulus.
- Ubah password diuji dengan hashing, audit trail, dan invalidasi sesi lain.
- Lupa password diuji dengan email terdaftar/tidak terdaftar menggunakan respons generik, notification fake, token reset satu kali, dan token invalid setelah digunakan.
- Route reset password menyediakan named link ke frontend; SMTP production belum diuji dan belum dikonfigurasi.
- Tidak ada database aktif tambahan, data bisnis production, atau mekanisme absensi yang diubah oleh kelompok ini.

## Phase 2B verification — 2026-12-17

- Laravel: 27 test/163 assertions lulus pada SQLite in-memory.
- Email verification: resend notification, signed same-user verification, audit event, and account-active behavior tested.
- MFA: TOTP enrollment confirmation, encrypted model fields, recovery-code generation, pending admin login, second-factor verification, and audit event tested.
- Attendance: frontend now sends coordinates; backend validates coordinate ranges, recomputes distance using Haversine, ignores client distance, preserves radius/schedule, and enforces internship period. Invalid coordinate and manipulated-distance cases tested.
- Upload: Base64 decoded-size and content MIME validation added for participant photos and leave evidence.
- Frontend: 24 tests, lint, and production build pass after Phase 2B changes.
- Migration 000004 is pending active-database execution; no active database was migrated by this phase.
- Physical GPS, camera/QR replay, SMTP delivery, browser E2E, and MySQL concurrency remain unverified.

- Latest pre-migration backup succeeded: D:\pintar-backups\pintar_db-20261217-234156.sql.
- Admin MFA settings UI build/lint smoke check passed; no MFA migration was applied to the active database.

## Pembaruan hardening lokal 2026-12-17

## Final functional smoke check 2026-12-17

- `pintar_db` health endpoint: HTTP 200; bootstrap anonim: HTTP 200 tanpa data peserta privat; Vite root: HTTP 200.
- Endpoint `/api/auth/me`, `/api/attendance`, dan `/api/leave-requests` anonim: HTTP 401.
- Semua 16 route API terdaftar; role/authorization tetap berada di controller dan middleware sesi.
- Migration audit `Ran`, audit table tersedia, dan satu event teknis non-sensitif berhasil tersimpan.
- `pintar_runtime` tetap menjadi username Laravel setelah migration.
- Task backup `PINTAR-MySQL-Backup` tetap `Ready`; eksekusi terakhir sukses (`LastTaskResult=0`).
- `npm audit` tidak dapat dijalankan karena repository tidak memiliki lockfile npm; tidak dibuat lockfile baru pada tahap ini. Composer audit tidak menemukan advisory.

- Runtime aktual diverifikasi dengan PHP Laragon 8.4.28 dan MySQL 8.4.3; koneksi Laravel `mysql` menuju `127.0.0.1/pintar_db`. Snapshot sebelum migration ada di `D:\pintar-backups\pintar_db-20261217-134658.sql`.
- Data aktif sebelum hardening: 2 users, 1 participant, 0 attendance. Tidak ada data aplikasi yang dihapus atau ditulis oleh pengujian.
- Registrasi tetap self-service, langsung aktif dan selalu menetapkan role `participant`. Email dinormalisasi, duplikasi case-insensitive ditolak, dan unique DB menjadi race-condition backstop. Password min 8, common-password check, hashing Laravel, throttle tetap.
- Peserta tidak dapat mengganti `id`, `participantCode`, atau memasukkan `role`/`user_id` melalui update API. Data pembagian/periode tetap mengikuti alur existing karena sumber resmi dan kebijakan field editable belum diputuskan.
- Default cookie `Secure` mengikuti `APP_ENV=production`; `.env` lokal tetap HTTP/dev.
- Task Scheduler `PINTAR-MySQL-Backup` berjalan harian 22.00 dengan `StartWhenAvailable`; eksekusi uji menghasilkan `LastTaskResult=0` dan snapshot bertimestamp. Retensi/prune otomatis belum disetel.
- Source model/migration audit event untuk register/login/logout, attendance, dan review izin ditambahkan. Migration audit sudah `Ran` memakai akun administrator hanya pada proses; aplikasi kembali ke `pintar_runtime`, dan audit write teknis berhasil.
- `npm test` 24/24; lint/build lulus; `npm audit` 0 vulnerability; Composer audit tidak menemukan advisory (Composer 2.8.12 usang); Laravel 22 tes/123 assertions lulus via SQLite memory.
- Tidak ada browser E2E runner, test concurrent MySQL, pengujian kamera/replay, reset password/MFA, ataupun restore tambahan pada siklus ini.
- Grant runtime diverifikasi langsung: `pintar_runtime@127.0.0.1` hanya `SELECT, INSERT, UPDATE, DELETE` pada `pintar_db`; tidak memiliki DDL. Script migration memakai administrator secara interaktif tanpa menyimpan kredensial.

## Environment dan data aktif

- Laragon `D:\laragon`; MySQL 8.4.3 pada `127.0.0.1:3306`, datadir `D:\laragon\data\mysql-8.4`. Satu instance MySQL Laragon aktif. Schema aplikasi yang digunakan Laravel hanya `pintar_db`.
- Database menggunakan InnoDB dan `utf8mb4_0900_ai_ci`, berisi 12 tabel dan 9 migration berstatus `Ran`. Ringkasan akhir: 1 user administrator, 0 peserta, 0 absensi, 0 izin; session table berisi 25 baris. Probe GET anonim pada route `web` menambah 18 session rows selama QA; baris tersebut tidak dihapus sesuai batasan data.
- PHP 8.4.28, Laravel 13.48.0, Composer 2.8.12, Node 24.14.1, npm 11.11.0, React 19.2.8, Vite 8.4.4.
- MySQL bind ke loopback. Runtime Laravel mengakses database dengan koneksi MySQL `pintar_runtime`. PHP/MySQL yang ditemukan lebih dulu pada terminal PATH masih berasal dari instalasi Laragon lama; proses PINTAR diverifikasi memakai binary Laragon baru.

## Status fitur

| Area | Status pemeriksaan | Batas pemeriksaan |
| --- | --- | --- |
| React/Vite | Lulus lint, build, API-origin smoke check, dan satu render landing dengan Edge headless | Tidak menjalankan skenario klik penuh lintas halaman |
| API ↔ Laravel ↔ MySQL | Health 200; database `pintar_db`; guest bootstrap dan participants dapat dibaca tanpa data privat | Tidak menulis data uji pada schema aktif |
| Registrasi, password, login, logout | Feature tests lulus; hashing Laravel diverifikasi; password minimum 8 dan kata sandi umum diuji | Tes memakai SQLite `:memory:`, bukan akun aktif |
| Admin dan peran peserta | Uji akses admin, logout, peserta ditolak saat scan admin, IDOR peserta ditolak | Kredensial administrator tidak digunakan untuk login browser |
| Profil peserta | Feature test create/update lulus | Database aktif tidak memiliki peserta untuk uji data nyata |
| ID Card dan QR | Modul QR, payload, print path diperiksa lewat source/build | Tidak dilakukan print browser, scan kamera, atau replay E2E |
| Absensi masuk/pulang | Feature tests menguji batas waktu WIB, hari kerja, check-in/out, status final, dan duplikasi | Waktu dibekukan pada test; kamera/GPS fisik tidak diuji |
| Izin/sakit | Feature tests menguji pembuatan, benturan tanggal, peserta tidak dapat review, admin dapat review | Tidak menguji beban concurrent pada MySQL aktif |
| Riwayat absensi | Authorization scope terlihat di controller; attendance feature tests lulus | Tidak ada riwayat aktif dan belum diuji browser end-to-end |
| Search, filter, sertifikat, export, institusi/divisi, dashboard | Source route/komponen tetap tersedia; production build lulus | Belum ada skenario E2E terotomasi untuk setiap halaman/aksi |
| Persistensi dan duplikasi | Schema berisi unique index email, kode peserta, dan peserta/tanggal/tahap absensi; baris aktif dihitung tanpa membaca PII | Restart persistence test tanpa write dan concurrent MySQL load test belum dilakukan |
| Backup dan restore | Backup baru berhasil; restore diuji pada MySQL 8.4.3 terisolasi, 12 tabel dan 9 migration cocok | Instance uji berhenti; datadir uji tetap di folder ACL-terbatas karena tool menolak cleanup |

## Perbaikan selama QA

- Request guest ke route `auth` API tanpa header `Accept: application/json` sebelumnya mengembalikan 500 karena redirect default Laravel ke route `login` yang tidak terdaftar. `backend/bootstrap/app.php` kini mengarahkan guest API ke respons tanpa redirect; tes baru memastikan request default menghasilkan 401.
- Ditambahkan tes bahwa akun peserta tidak dapat mengubah record peserta lain atau mengirim scan yang hanya boleh dilakukan admin.
- Dependency patch diperbarui: Laravel 13.45.0 → 13.48.0, Vite 8.2.2 → 8.4.4 dan dependency transitive terkunci. `npm audit` setelah update melaporkan 0 vulnerability. Composer audit tidak menampilkan advisory pada lock baru, tetapi Packagist timeout menyebabkan hasil metadata perlu diulang ketika jaringan tersedia.
- Script backup diperbaiki agar mempertahankan owner/group ACL Windows yang ada dan melewati ACL yang sudah terbukti terbatas. Backup berhasil dibuat di `D:\pintar-backups\pintar_db-20261217-100440.sql`.

## Verifikasi

- `npm test`: 24/24 lulus.
- `npm run lint`: lulus.
- `npm run build`: lulus dengan Vite 8.4.4; CSS 136.43 kB (26.36 kB gzip), entry JS 401.73 kB (125.41 kB gzip), halaman admin/portal dipisah ke chunk lazy.
- `php artisan test --compact`: 19 tes, 111 assertions lulus pada SQLite in-memory.
- `php artisan migrate:status`: 9/9 `Ran`; migration tidak dijalankan ulang pada database aktif.
- API health 200; guest private attendance, leave request, dan auth session 401 tanpa header JSON; Vite 200.
- Uji restore: MySQL uji loopback port 33317, 12 tabel InnoDB, 9 migration, foreign-key checks aktif, jumlah baris cocok. Port uji kini tertutup; hanya MySQL utama tetap berjalan.
- `git diff --check`: lulus dengan peringatan normalisasi line-ending Git yang telah ada.

## Temuan risiko

### Critical

Tidak ada temuan Critical yang dikonfirmasi pada pemeriksaan ini.

### High

- Verifikasi TCP loopback menunjukkan `root` masih menerima password kosong. Laravel tetap memakai `pintar_runtime`; tetapkan password root kuat secara manual sebelum laptop dipakai bersama.
- Registrasi peserta terbuka dan tidak membuktikan bahwa pendaftar adalah peserta magang yang berhak. Email/identitas dan provisioning perlu diverifikasi sebelum layanan publik.
- QR absensi statis berisi identifier; API menerima jarak GPS dari browser. Pengguna dapat menyalin QR dan memalsukan jarak. Batas unique mengurangi scan duplikat tetapi bukan pemalsuan identitas/replay lintas identitas.
- Administrator belum diwajibkan MFA. Implementasikan MFA dan kode recovery dengan audit sebelum publik.

### Medium

- Alur verifikasi email, ubah/lupa password, dan pemulihan akun belum tersedia.
- Peserta yang terautentikasi dapat mengubah sejumlah field resmi miliknya termasuk kode/divisi/periode; perlu kebijakan field yang boleh diedit.
- Riwayat dan daftar admin dikembalikan tanpa pagination; query/load test untuk volume besar belum dilakukan.
- Guest GET pada route `web` membuat row session database meski pengguna belum login. Probe QA menambah 18 baris sesi; endpoint publik perlu rate limit dan strategi sesi/retensi agar tidak menumbuhkan tabel tanpa batas.
- Foto profil dan bukti izin disimpan sebagai teks panjang di DB. Kebijakan retention, akses, enkripsi backup, dan penghapusan perlu ditentukan.
- Review izin sebelumnya belum mencatat reviewer; source sekarang menambahkan audit event, tetapi penyimpanan tabel masih menunggu migration DDL. Event sementara masuk ke log lokal.
- `APP_DEBUG=true` dan cookie non-Secure hanya sesuai lingkungan lokal. Production perlu `APP_DEBUG=false`, HTTPS, Secure cookies, secret/env terpisah, CORS dan trusted proxy yang dikunci.
- Snapshot backup manual dan memuat data akun/sesi. Backup directory memiliki ACL terbatas, tetapi jadwal otomatis, media terpisah, RPO/RTO, dan retensi belum diterapkan.
- Datadir restore-test tetap tersimpan di `D:\pintar-backups\pintar-restore-test-20261217-1005`; server test sudah mati dan port tertutup. Datadir ini berisi salinan snapshot dan tetap harus dijaga sebagai data sensitif.

### Low

- Machine PATH masih mengarah ke PHP 8.2.23 dan MySQL Laragon lama, walaupun tes/proses saat ini memakai PHP/MySQL baru secara eksplisit.
- Composer 2.8.12 mengeluarkan peringatan versi usang; audit dependency perlu diulang saat Packagist tersedia.
- Tidak ada browser E2E runner terpasang. Headless Edge hanya dipakai sebagai smoke render landing, bukan uji seluruh alur.

## Kesimpulan dan langkah berikutnya

PINTAR stabil untuk pengembangan lokal dan tes otomatis yang tersedia, tetapi **belum production-ready**. Sebelum publik: amankan root, tutup provisioning terbuka dengan verifikasi resmi, desain ulang QR/GPS, wajibkan MFA admin, implementasikan recovery, sepakati field edit peserta, audit actor, retention/privacy controls, HTTPS/session/CORS, monitoring, dan backup otomatis. Tambahkan browser E2E untuk role, ID Card/print, QR scan, check-in/out, izin, history, search/filter, dan export; tambahkan load/concurrency testing MySQL serta uji restore berkala.
