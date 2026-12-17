# QA dan stabilisasi PINTAR

Pemeriksaan lokal pada 2026-12-17. Ini bukan sertifikasi keamanan, pengujian produksi, atau persetujuan deployment. Database aktif tidak menerima record uji dan tidak ada data lama yang diimpor.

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

- Login MySQL `root@localhost` tanpa password masih berhasil; server hanya loopback dan Laravel memakai akun runtime terbatas. Tetapkan password root secara manual sebelum laptop digunakan bersama.
- Registrasi peserta terbuka dan tidak membuktikan bahwa pendaftar adalah peserta magang yang berhak. Email/identitas dan provisioning perlu diverifikasi sebelum layanan publik.
- QR absensi statis berisi identifier; API menerima jarak GPS dari browser. Pengguna dapat menyalin QR dan memalsukan jarak. Batas unique mengurangi scan duplikat tetapi bukan pemalsuan identitas/replay lintas identitas.
- Administrator belum diwajibkan MFA. Implementasikan MFA dan kode recovery dengan audit sebelum publik.

### Medium

- Alur verifikasi email, ubah/lupa password, dan pemulihan akun belum tersedia.
- Peserta yang terautentikasi dapat mengubah sejumlah field resmi miliknya termasuk kode/divisi/periode; perlu kebijakan field yang boleh diedit.
- Riwayat dan daftar admin dikembalikan tanpa pagination; query/load test untuk volume besar belum dilakukan.
- Guest GET pada route `web` membuat row session database meski pengguna belum login. Probe QA menambah 18 baris sesi; endpoint publik perlu rate limit dan strategi sesi/retensi agar tidak menumbuhkan tabel tanpa batas.
- Foto profil dan bukti izin disimpan sebagai teks panjang di DB. Kebijakan retention, akses, enkripsi backup, dan penghapusan perlu ditentukan.
- Review izin belum mencatat identitas reviewer; audit trail perubahan admin belum ada.
- `APP_DEBUG=true` dan cookie non-Secure hanya sesuai lingkungan lokal. Production perlu `APP_DEBUG=false`, HTTPS, Secure cookies, secret/env terpisah, CORS dan trusted proxy yang dikunci.
- Snapshot backup manual dan memuat data akun/sesi. Backup directory memiliki ACL terbatas, tetapi jadwal otomatis, media terpisah, RPO/RTO, dan retensi belum diterapkan.
- Datadir restore-test tetap tersimpan di `D:\pintar-backups\pintar-restore-test-20261217-1005`; server test sudah mati dan port tertutup. Datadir ini berisi salinan snapshot dan tetap harus dijaga sebagai data sensitif.

### Low

- Machine PATH masih mengarah ke PHP 8.2.23 dan MySQL Laragon lama, walaupun tes/proses saat ini memakai PHP/MySQL baru secara eksplisit.
- Composer 2.8.12 mengeluarkan peringatan versi usang; audit dependency perlu diulang saat Packagist tersedia.
- Tidak ada browser E2E runner terpasang. Headless Edge hanya dipakai sebagai smoke render landing, bukan uji seluruh alur.

## Kesimpulan dan langkah berikutnya

PINTAR stabil untuk pengembangan lokal dan tes otomatis yang tersedia, tetapi **belum production-ready**. Sebelum publik: amankan root, tutup provisioning terbuka dengan verifikasi resmi, desain ulang QR/GPS, wajibkan MFA admin, implementasikan recovery, sepakati field edit peserta, audit actor, retention/privacy controls, HTTPS/session/CORS, monitoring, dan backup otomatis. Tambahkan browser E2E untuk role, ID Card/print, QR scan, check-in/out, izin, history, search/filter, dan export; tambahkan load/concurrency testing MySQL serta uji restore berkala.
