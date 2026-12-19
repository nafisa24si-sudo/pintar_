# PINTAR — CURRENT STATE

## 2026-12-20 GitHub/cloud preparation

GitHub/cloud preparation is independent of the local MySQL restore blocker. Staging will use an empty Aiven PostgreSQL database and dummy data only. Local restore remains BLOCKED and the operational early-leave migration remains Pending; no operational database or test datadir was changed in this phase.

## Project

PINTAR — Pelindo Internship & Talent Administration Resource

Path:

D:\pintar

## Current Development Status

Project sudah memiliki fitur utama:

- Landing Page
- Form Pendataan
- Participant
- Admin Login
- Dashboard
- Data Peserta
- Periode Magang
- Bagian
- Institusi & Program Studi
- ID Card
- Sertifikat
- Rekap Data
- Absensi
- QR
- localStorage

## Storage

Data bisnis aktif menggunakan MySQL pintar_db melalui Laravel API. Browser hanya menyimpan preferensi tertentu; bukan sumber data bisnis.

---

# Database verification update — 2026-12-17

Data bisnis aktif menggunakan MySQL `pintar_db` melalui Laravel API. Runtime memakai `pintar_runtime@127.0.0.1` dengan hak CRUD terbatas. Seluruh 10 migration berstatus `Ran` dan audit trail tersedia.

Login root tanpa password ditolak (`ERROR 1045`), backup berhasil setelah perubahan password root, frontend build/lint lulus, dan backend lulus 22 test/124 assertion.

# Phase 2 update — 2026-12-17

Ubah password dan lupa/reset password sudah tersedia pada Laravel API dan UI participant. Password baru divalidasi minimum 8/common-password, sesi perangkat lain dihentikan, rate limit aktif, reset memakai broker/token sekali pakai, dan aktivitas dicatat tanpa password/token. Verifikasi terbaru: backend 24 test/139 assertion, frontend 24 test, lint, dan build lulus.

Email verification, MFA admin, server-side GPS, upload hardening, browser E2E, concurrency test, dan deployment production belum selesai.

## Phase 2B update — 2026-12-17

Email verification, TOTP MFA admin, server-side Haversine GPS validation, internship-period attendance validation, and decoded MIME/size checks for Base64 uploads are implemented. Backend verification is 27 tests/163 assertions; frontend 24 tests, lint, and build pass.

Migration 000004 adds encrypted MFA fields but is still pending on the active database and must be run through the approved administrator migration process. Physical GPS/camera, SMTP delivery, browser E2E, concurrency, and production deployment remain open.

Admin Panel now includes MFA status, QR enrollment, OTP confirmation, and one-time recovery-code display. Latest pre-migration backup: D:\pintar-backups\pintar_db-20261217-234156.sql.

# PERFORMANCE

Production build sudah dioptimasi.

Optimasi yang sudah dilakukan:

- WebP images
- responsive image sizing
- hero preload
- favicon optimization
- React.lazy
- code splitting
- lazy loading
- LCP optimization
- accessibility
- SEO
- robots.txt

## Lighthouse terakhir

Mobile:

Performance: 93
Accessibility: 100
Best Practices: 100
SEO: 100

Desktop:

Performance: 100
Accessibility: 100
Best Practices: 100
SEO: 100

Performance sudah baik.

Jangan melakukan optimasi besar tanpa kebutuhan.

---

## Verification update — 2026-12-03

- Source of truth check: repository di branch `main`, HEAD `933d20d`; branch ahead satu commit dari `origin/main`.
- Working tree memiliki perubahan Copilot sebelumnya (20 tracked path berubah dan 6 aset/robots baru) yang dipertahankan. Tidak ada perubahan staged.
- Hero kini menggunakan aset WebP publik secara langsung; PNG sumber 1.86 MB tidak lagi ikut bundel JavaScript.
- Layout hero berubah ke susunan satu kolom pada mobile/tablet dan dua kolom mulai desktop (`lg`). Wording QR memakai “Administrasi peserta magang”.
- `npm run build` berhasil. `npm run lint` berhasil dengan tiga warning yang sudah ada di `AttendancePage.jsx`.
- `git diff --check` berhasil, dengan peringatan Git tentang normalisasi LF/CRLF di `index.html`.
- Production preview merespons HTTP 200 pada `/` dan `/pelindo-port-background.webp`. Pemeriksaan visual browser belum dapat dilakukan karena browser access host tidak tersedia.

## Implementation update — 2026-12-03

- Landing hero kini memakai satu kanvas gambar pelabuhan pada desktop; copy dan panel QR ditempatkan di atas gambar. Pada mobile/tablet, teks, gambar rasio 3:2, QR compact, dan langkah pendataan tetap mengalir vertikal.
- Field NIM/NISN dihapus dari form peserta, edit admin, detail peserta, dan ekspor tahunan.
- `App.jsx` mempertahankan key localStorage `pintar-participants`, memuat array lama dengan mengabaikan properti `studentNumber`, dan menyimpan bentuk data tanpa properti tersebut. Record dan atribut peserta lain dipertahankan.
- Pencarian source hanya menemukan nama properti legacy di fungsi sanitasi kompatibilitas.
- Build berhasil; lint masih memberi tiga warning lama di `AttendancePage.jsx`. Preview HTTP 200 untuk halaman dan hero WebP.
- Pemeriksaan visual browser pada lima viewport belum dilakukan karena browser access host tidak tersedia.

## Final verification update — 2026-12-03

- Browser inventory was checked again and remains unavailable. No screenshot or visual result is claimed.
- Code-level responsive review completed for the requested viewport widths: single-column flow below `lg`; mobile image is 3:2; QR panel is capped at 280–300 px before the desktop overlay; desktop hero content is bounded by the max-width canvas and clipped within its rounded frame.
- Production preview smoke check returned HTTP 200 for `/` and `/pelindo-port-background.webp`.
- Field search leaves only the legacy-property sanitizer in `App.jsx`; the `pintar-participants` key is unchanged.
- Final build passes. Lint has no errors and retains the three known `AttendancePage.jsx` warnings. `git diff --check` passes with the existing CRLF normalization notice for `index.html`.
- No product feature code outside the requested participant field removal and prior landing changes was altered in this final-verification pass.

## Stitch UI implementation update — 2026-12-03

- Implemented the Stitch-guided visual update for Landing, participant Login, Activation, and Participant Portal while retaining the existing React pages and application data flow.
- Landing now uses a centered editorial headline, local port image framing, restrained translucent information/QR surfaces, dynamic participant count, and the existing live QR component. Statistics precede participant cards; participant periods remain sourced from actual records.
- Added a one-image hero slide array with a 5-second cycle, 900 ms crossfade layer transition, interval cleanup, and `prefers-reduced-motion` handling. The only unique local port photo is currently used, so the loop is visually continuous until additional approved images are added.
- Added an initial Pelindo-logo splash using `/pelindo-logo-324x108.png`; it is removed after 560 ms (immediate under reduced motion) and does not remount on route changes.
- Participant login and activation now share the Stitch-style split layout and local port image. Added `/aktivasi`, an activation entry point, a password visibility control, and clearer Indonesian labels. Existing validation, salted PBKDF2 password hashing, credential key, and session handling are unchanged.
- Participant Portal now has Stitch-style navigation and a real-data dashboard for identity, photo, institution, study program, placement, period, current attendance, and status. Existing attendance, leave, ID Card, certificate, and profile panels remain wired to their prior handlers.
- Authentication and participant-session data remain browser-local. This is not server-side authentication or authorization; the portal must not be represented as production-secure for multi-user/private data until a backend identity and access-control design is approved.
- Verification: `npm run build` passed; `npm run lint` has the same three warnings in `AttendancePage.jsx`; `git diff --check` passed. Production preview returned HTTP 200 for `/`, `/aktivasi`, and `/pelindo-port-background.webp`.
- Browser access host was unavailable; no direct visual or viewport screenshot verification is claimed.

---

# CURRENT UI TASK

Task yang sedang dilanjutkan:

PERBAIKAN LANDING PAGE.

Fokus:

- hero composition
- hero image crop
- grid
- visual hierarchy
- QR panel
- glassmorphism
- navbar
- spacing
- typography
- responsive layout

Hero asset:

public/pelindo-port-background.webp

---

# CURRENT LANDING PAGE PROBLEM

Perubahan UI sebelumnya sudah dilakukan oleh AI agent sebelumnya, tetapi hasil visual masih belum dianggap cukup baik.

Masalah:

- hero masih terasa generik
- crop gambar belum optimal
- kapal masih perlu framing yang lebih baik
- grid masih terasa kaku
- QR panel masih seperti card biasa
- glassmorphism belum premium
- sidebar belum menyatu dengan hero
- navbar perlu visual consistency
- mobile perlu layout yang lebih intentional

Jangan hanya mengubah blur.

Perlu perbaikan komposisi.

---

# RECENT FILES

File yang kemungkinan berkaitan:

- src/components/LandingHome.jsx
- src/components/QrPanel.jsx
- src/components/BrandMark.jsx
- src/App.jsx
- src/index.css

Jangan menganggap semua file tersebut harus diubah.

Periksa implementasi aktual terlebih dahulu.

---

# VERIFICATION

Perubahan sebelumnya sudah pernah diverifikasi dengan:

- npm run build
- npm run lint
- git diff --check
- production preview
- browser responsive testing

Lint memiliki warning lama di AttendancePage.jsx.

Warning tersebut tidak perlu disentuh jika tidak berkaitan dengan Landing Page.

## Landing reference implementation update � 2026-12-03

- Adapted the pasted Stitch landing export into the existing React landing instead of importing its standalone HTML or Tailwind CDN setup.
- Reworked the landing navigation into a compact desktop pill navigation with a responsive mobile menu. Existing app routes now connect the portal, activation, data form, admin, and attendance actions.
- Rebuilt the hero and QR surface around the local Pelindo port WebP, current participant records, and the existing live `QRCodeSVG` destination. The slideshow remains a 5-second single-photo-ready loop with a 900 ms fade and reduced-motion/timer cleanup behavior.
- Added actual-data summary tiles, division filtering for the participant directory, and period groups derived from saved participant records. Did not copy Stitch demo names, fixed quotas, static QR content, or remote photos.
- Added the Stitch-style footer and retained existing navigation callbacks. Admin and attendance routes are left intact.
- `npm run build` passes. `npm run lint` passes with the same three existing warnings in `AttendancePage.jsx`. `git diff --check` passes (Git reports line-ending normalization notices only).
- Production preview starts successfully, but browser inventory reports the browser access host unavailable. Visual screenshot QA has not been performed; only code-level layout review is available.

## Full-screen hero update � 2026-12-03

- Adapted the landing hero header and lower information/QR panels to the supplied `screen.png` reference: edge-to-edge, viewport-height hero, overlay navigation, centered large editorial headline, and paired lower panels.
- Reused `public/pelindo-port-background.webp`; retained the current real participant summary, live QR, responsive layout, and existing route callbacks. No new image or dependency was added.
- `npm run build` passed. `npm run lint` passed with the same three unrelated warnings in `AttendancePage.jsx`. `git diff --check` passed with line-ending notices.
- Browser access was checked again and remains unavailable, so no direct screenshot or viewport QA is claimed.

## Parallax and persistent glass navigation � 2026-12-03

- Landing hero now uses a restrained scroll parallax on the existing local port image. Image movement and the 5-second slideshow respect `prefers-reduced-motion`.
- Landing navigation is now a fixed floating glass surface that stays visible during page scroll, with responsive mobile menu and existing navigation callbacks.
- Participant login and activation presentation were aligned to the supplied Stitch split-panel layouts. Input treatment is pill-shaped, activation places its form first, and participant proof uses actual participant count/initials/photos rather than exported sample names. Admin access remains an explicit working action.
- No demo credentials, inert remember-me/forgot-password controls, third-party hotlinked photos, backend/auth changes, or dependencies were introduced.
- Build passed. Lint passed with three existing warnings in `AttendancePage.jsx`. Browser preview was started, but browser host is unavailable; live visual QA remains pending.

## Landing clean first screen and account-flow clarification � 2026-12-03

- Desktop landing hero now occupies the first viewport with only the full-bleed port image, headline, copy, and scroll cue. Participant summary and live QR are moved to the next section and revealed on scroll. Existing scroll parallax remains active and respects reduced-motion preference.
- Activation UI now clearly explains that participant email must already exist in Data Peserta; account activation does not create a duplicate participant record.
- Admin username matching now trims surrounding whitespace and ignores username letter case; password matching remains unchanged. Password visibility control was added, and the current local demo credentials are shown on the Admin login panel so the local dashboard flow can be used.
- Participant activation/login service smoke check passed: activation with normalized email, successful login, and rejection of a wrong password.
- Build passed. Lint passed with the same three unrelated warnings in `AttendancePage.jsx`. Browser inventory still reports the browser access host unavailable; direct UI interaction was not verified.

Correction � the Admin login panel explains that credentials are local demo credentials, but does not display their values. The previous wording that said values were shown was superseded before completion.

## Admin UI consistency follow-up � 2026-12-03

- Landing navbar active state now follows clicked/visible content sections, with a blue animated pill and a nested translucent navigation surface.
- Admin dashboard and Data Peserta pages now use a restrained shared visual surface: Manrope, `#f3f4f6` background, white content surfaces, thin borders, and soft shadows. Heavy gradient/glass overlays were removed from these admin views.
- Shared toast feedback is connected to successful participant saves/edits, participant/admin/attendance login, activation success/failure, report export, and successful attendance scan/check-out. Buttons have subtle press feedback; Admin page entrance motion respects reduced motion.
- Existing routing, localStorage, auth callbacks, forms, participant data, admin modules, and attendance logic were kept.
- Build passed; lint has 3 existing warnings in `AttendancePage.jsx`; diff check passed. Browser host unavailable, so no direct visual pass is claimed.

## Navbar animation correction � 2026-12-03

- Landing navbar now uses one outer glass capsule; the extra inner capsule was removed. Only the active section receives the blue pill.
- Scrollspy now uses a single threshold based on section position and requestAnimationFrame, avoiding rapid changes caused by competing intersection ratios. Clicked nav selection stays active while smooth scrolling; manual wheel/touch input returns control to the scroll position.
- Active pill spring was softened and disabled for reduced-motion preference.
- Production build passed. Lint reports only the three pre-existing AttendancePage warnings. Direct browser QA remains unavailable.

## Attendance check-in/check-out update — 2026-12-05

- Added the shared Asia/Jakarta work schedule: check-in at 07:45 Monday–Thursday / 07:30 Friday, and check-out from 17:03 / 16:30. Weekends have no schedule.
- Check-in status remains on the original record. Check-out remains a separate record; `finalStatus` is stored independently as `selesai` or `cabut`.
- Missing check-out becomes `cabut` at 00:00 WIB on the next calendar date. Evaluation is repeatable and runs when the participant/admin attendance views open and as their day/time updates.
- Participant Portal now shows check-in/out times, status, a pre-checkout warning/countdown, and guarded actions. Portal actions continue to require the existing office GPS radius. QR scanning, reminder behavior, storage keys, and leave records are retained.
- Admin attendance details and the Excel export expose check-in time/status, check-out time, and final status.
- Added 16 deterministic Node tests, including all 15 requested cases and a check that check-out does not inflate attendance totals.
- Verification: `npm test` and `npm run build` passed. `npm run lint` has no errors and retains two existing `AttendancePage.jsx` warnings (`isSuccess` and ref access during render). `git diff --check` passed with existing LF/CRLF notices.
- Production preview returned HTTP 200. The participant flow was exercised at 375×812, 390×844, 768×1024, 1280×800, and 1440×900 with no horizontal overflow. A synthetic browser participant and its attendance records were removed after the check.
- Time validation is still based on the device clock and localStorage; it is not production-secure or server-verified.

## Participant Portal glassmorphism update — 2026-12-06

- Applied restrained, portal-scoped glass surfaces to the header, welcome banner, attendance panel, shortcut tiles, participant content cards, and bottom navigation.
- Added a subtle cool-tinted page backdrop and solid-color fallbacks for browsers without `backdrop-filter`.
- No attendance logic, QR/GPS behavior, authentication, routing, or stored data was changed.
- `npm run build` passed. `npm run lint` has no errors and retains two existing warnings in `AttendancePage.jsx`.
- Browser visual QA passed at 375×812, 390×844, 768×1024, 1280×800, and 1440×900; no horizontal overflow. Home/Profile navigation and glass blur were verified. Temporary preview data was removed.

## Attendance capture flow — 2026-12-07

- Portal attendance actions now open the participant ID Card QR instead of directly writing attendance records. An attendance time is stored only after the QR scanner validates the scan, GPS radius, and schedule.
- The scanner continues to save the real scan timestamp using the existing `pintar-attendance` storage and attendance schedule rules.
- Before a scan, the Portal shows `--:-- WIB` for both actual-time fields and `Belum Absen`; check-out remains blank until its own scan.
- `npm test` (16 tests) and `npm run build` passed. Lint has no errors; four existing warnings remain. Browser check confirmed the Portal QR button displays the QR and creates zero attendance records.

## Local database setup — 2026-12-07

- Laragon already contains MySQL Community Server 8.0.30; used this existing free engine instead of installing another database server.
- Created an empty `pintar_db` schema with `utf8mb4` / `utf8mb4_unicode_ci`. Existing schemas were left intact.
- MySQL was stopped normally after setup. Its Laragon config now binds to `127.0.0.1` for local-only access.
- PINTAR remains a React/Vite app using localStorage; no backend, migrations, or frontend database connection were added.
- For a future Laravel integration, create a dedicated limited-privilege DB user and keep credentials server-side. Do not expose MySQL credentials in the frontend or treat this local setup as production-ready.

## Laravel + MySQL integration — 2026-12-07

- Implemented the requested local Laravel API using PHP 8.4.12 and Laragon MySQL 8.0.30. The existing `pintar_db` schema is still bound to loopback only.
- Added participant and attendance API tables. Searchable participant fields and attendance status/timestamps have dedicated SQL columns; full application records remain in JSON columns for compatibility.
- On the first app bootstrap, old participant and attendance cache data is imported only if the corresponding database tables are empty. Thereafter the database is authoritative and localStorage remains the browser cache.
- Browser QA at `localhost:5173` returned a successful bootstrap but found no cached participant/attendance rows in that browser origin, so the current Laragon tables remain empty. Data in another browser profile/origin must be bootstrapped from that same profile.
- Participant and attendance writes now go through the Laravel API. Browser cache writes remain in place. Login credentials/sessions, leave requests, and reminders are not synchronized.
- Applied all three PINTAR migrations to Laragon MySQL. Live API smoke checks confirmed read/bootstrap, participant create/update, structured SQL fields, and CORS from the local Vite origin. Synthetic smoke data was removed; participant and attendance tables are empty.
- `npm test`: 20 passed. PHPUnit: 7 passed / 40 assertions. `npm run build`: passed. `npm run lint`: no errors; four existing warnings in `AttendancePage.jsx` and `ParticipantPage.jsx`. `git diff --check`: passed.
- Security limitation: API endpoints have no authentication/authorization and must remain bound to `127.0.0.1`. Device/host time and browser-submitted GPS are not production-trusted.

## Database connection recovery — 2026-12-07

- The screenshot error was caused by the active Laragon MySQL instance not matching the earlier setup: its data directory was `D:\laragon-6.0-minimal\data\mysql-8\`, and it had neither `pintar_db` nor the configured app account. The earlier `D:\NafisaTahera2sia\...` MySQL config was not the running instance.
- Created `pintar_db` on the active MySQL 8.0.30 instance and configured the app account from the ignored `backend/.env` for `localhost` and `127.0.0.1`. Applied/verified all six Laravel migrations using the app account.
- Corrected the active Laragon MySQL config at `C:\Users\LENOVO\Downloads\laragon-6.0-minimal\laragon-6.0-minimal\bin\mysql\mysql-8.0.30-winx64\my.ini` to bind only `127.0.0.1`, then restarted Laragon services. Verified the only port 3306 listener is `127.0.0.1`.
- The existing `localhost:5173` browser cache bootstrapped successfully: database now has 1 participant and 2 attendance records. Browser UI rendered the participant directory from the synced data.
- After restart, `/api/health`, `/api/participants`, and `/api/attendance` all returned HTTP 200. No private record values were included in verification output.

## 2026-12-07 — Account-first participant onboarding

- Current onboarding order is: create a server account → complete the participant profile → open the Participant Portal. The QR route `/?daftar=magang` starts at account creation.
- New accounts use open email/password registration and Laravel session cookies. Registration creates only a `users` row; a participant profile is created only after the authenticated profile form is submitted.
- The additive account-link migration adds `users.role` and nullable unique `participants.user_id`; after migration, local counts remained 2 participants, 2 attendance records, and 0 users.
- `src/features/participant-onboarding/` groups the login/registration/legacy activation UI, profile form, and legacy browser-auth compatibility. `src/services/pintarApi.js` owns frontend API requests; Laravel account routes/controllers live in `backend/routes/web.php` and `backend/app/Http/Controllers/Api/`.
- The existing participant data and attendance APIs are not fully protected, registration has no email verification, and legacy account migration cannot independently prove identity on the server. Keep this local-only; it is not production-ready authentication/authorization.
- Verification: 22 Node tests passed; 11 Laravel tests / 68 assertions passed; Vite build passed; lint has four warnings (two in `AttendancePage.jsx`, two in `ParticipantPage.jsx`); responsive onboarding checks reported no horizontal overflow at 375, 390, 768, 1280, and 1440 px. Browser QA video and script are in the current Copilot session folder.
- Final source review completed; `git diff --check` passed. Git only reported existing LF/CRLF normalization notices.

## Visual alignment - 2026-12-11


## ID Card visual redesign - 2026-12-15

- Updated the shared participant ID Card toward the supplied Premium Corporate Digital ID reference: 7:10 card proportions, sculpted white brand panel, layered blue SVG wave transition, framed dynamic photo, prominent participant name/division, double-border attendance QR, white-area footer, and layered blue footer wave.
- Preserved Danantara and Pelindo logo assets, participant data/photo, QR payload generation, and print-to-PDF behavior.
- Verification: `npm run build`, `npm run lint`, and `git diff --check` passed. Browser preview and screenshot comparison were unavailable in that environment; visual QA remained open.

- Aligned the landing navigation and framed hero with the supplied Stitch reference while keeping the existing content, sections, routes, and interactions.
- Portal surfaces now use solid white cards, quiet borders, and restrained shadows. The Admin dashboard banner uses the maritime primary color without a gradient.
- Corrected relative imports in moved feature files. This restores the existing feature layout without changing behavior.
- `npm run build` and `npm run lint` pass. `git diff --check` passes with a line-ending normalization notice for `LandingHome.jsx`.
- No browser automation package/tool was available, so direct screenshot review and viewport visual QA remain outstanding.

## Database/runtime reset — 2026-12-17 (current source of truth)

- Repository code and runtime inspection supersede earlier handoff entries that refer to importing localStorage or using Laragon MySQL 8.0.30. No old participant/attendance data was recovered or imported.
- New Laragon: `D:\laragon`; MySQL 8.4.3 uses only `D:\laragon\data\mysql-8.4`, bind `127.0.0.1`, port 3306. The old Laragon datadir and old `pintar_db` remain archived/inactive. MySQL X is also loopback-only on port 33060.
- PHP 8.4.28 NTS x64 was installed under the new Laragon path because locked dependencies require PHP >=8.4.1. Required PHP extensions and Composer platform checks pass. Machine PATH still has the old PHP 8.2.23 entry; User PATH includes PHP 8.4.28, but changing Machine PATH needs Windows Administrator rights.
- Created one application database, `pintar_db`, with `utf8mb4_0900_ai_ci`; it contains 12 InnoDB tables and 9 applied migrations. Runtime account `pintar_runtime` is limited to CRUD on this schema and `127.0.0.1`. No admin, participant, attendance, or leave rows exist. APP_KEY was retained; `.env` remains ignored.
- MySQL is running from the new Laragon binary only. Laravel API is on `127.0.0.1:8000`; the existing Vite process on `127.0.0.1:5173` belongs to this repository.
- Laravel defaults to MySQL. SQLite is configured only by `phpunit.xml` as `:memory:`. Bootstrap is read-only and no longer accepts browser data. Participant/admin/attendance/leave APIs use Laravel session and role access; leave requests are in MySQL. Browser business data is kept in session memory, not localStorage. Notification preferences remain browser-local.
- Initial administrator command is `php artisan pintar:admin`; it validates strong interactive password input, hashes it, refuses duplicate email, and creates no default account. The command was not run against the application database; no admin credentials were supplied.
- Verification: `npm test` 22/22; `npm run lint` passed; `npm run build` passed; `php artisan test --compact` 17 tests / 91 assertions using PHP 8.4.28; Composer non-dev platform check passed; migrations all `Ran`; API health and anonymous bootstrap passed; CORS `PATCH` preflight passed; backup script produced a timestamped, ACL-restricted SQL snapshot outside the repo/datadir; `git diff --check` passed. Vite stopped during final recheck and the attempt to relaunch it was rejected by command policy; Laravel API and MySQL remain running.
- Remaining: browser E2E, MySQL concurrency, physical GPS/camera, SMTP production, and multi-viewport visual review remain open. MySQL is loopback-only and server-side GPS cannot prove physical location against fake GPS.

## Phase 3 current status — 2026-12-17

The user confirmed MFA migration completion. Local verification confirms 11/11 migrations Ran, MFA columns exist, runtime is pintar_runtime on pintar_db, and post-migration backup succeeded. Backend is 27 tests/165 assertions; frontend is 24 tests with lint/build passing.

## QA dan stabilisasi menyeluruh — 2026-12-17 (status terbaru)

## Security hardening follow-up — 2026-12-17

- Registrasi mandiri tetap langsung aktif tanpa approval/pending; role selalu participant. Email case-insensitive dinormalisasi; duplikasi ditolak dengan unique DB sebagai backstop. Rate limit, hashing, minimum 8, dan common-password block tetap berlaku.
- Peserta tidak dapat mengubah ID/kode peserta atau menyisipkan role/user link pada update. Field divisi/periode masih dapat diedit mengikuti alur saat ini; sumber resmi/kelayakan peserta belum terintegrasi.
- Session cookie Secure default aktif saat APP_ENV=production.
- Task Scheduler Windows `PINTAR-MySQL-Backup` terpasang harian pukul 22.00 untuk akun interaktif terbatas; test run sukses, LastTaskResult=0, dump ACL-restricted dibuat. Retensi/prune belum dikonfigurasi.
- Source model/migration audit event ditambahkan dan migration sudah `Ran` memakai root hanya pada proses migration. Runtime user tetap tidak diberi DDL privilege; audit write teknis berhasil. Root masih menerima password kosong melalui TCP loopback dan perlu diamankan manual. Snapshot pra-migration: `D:\pintar-backups\pintar_db-20261217-140535.sql`.
- Verifikasi: backend 22 tests/123 assertions, frontend 24 tests, lint/build, npm audit 0 vulnerabilities, Composer audit no advisories. Test Laravel memakai SQLite memory.
- Aktif database ketika diverifikasi: `pintar_db`, MySQL 8.4.3, 2 users, 1 participant, 0 attendance. Tidak ada pengujian yang mengubah record aktif.
- Production blockers: root password, identity/email verification, QR/GPS spoofing, MFA/recovery, browser E2E/concurrency/load, policy foto/retensi, production HTTPS/CORS/debug.

- Kondisi aktual mengoreksi catatan sebelumnya: database aktif `pintar_db` memiliki 1 akun admin, 0 peserta, 0 absensi, 0 izin, dan 9 migration; terdapat 25 baris sesi. Probe GET anonim selama QA menambah 18 sesi melalui middleware web; tidak ada akun/data peserta/absensi/izin uji yang ditambahkan dan sesi tersebut tidak dihapus.
- Satu MySQL Laragon 8.4.3 aktif pada datadir baru `D:\laragon\data\mysql-8.4`, loopback port 3306. PHP 8.4.28, Laravel 13.48.0, Node 24.14.1, npm 11.11.0, Vite 8.4.4. Machine PATH masih menemukan PHP/MySQL lama; proses aplikasi menggunakan instalasi baru.
- Perbaikan: permintaan tamu tanpa `Accept: application/json` pada endpoint API sebelumnya menjadi 500 akibat redirect bawaan ke route `login` yang tidak tersedia. Redirect middleware API kini null; tes memastikan 401. File perubahan `backend/bootstrap/app.php`, `backend/tests/Feature/PintarApiTest.php`.
- Dependency keamanan diperbarui dalam batas versi proyek: Laravel 13.45.0 → 13.48.0, Vite 8.2.2 → 8.4.4, plus transitive package patches. npm audit: 0 vulnerability. Composer audit tidak menampilkan advisory setelah update, tetapi Packagist timeout membuat metadata hasil audit perlu diverifikasi ulang.
- Backup terbaru `D:\pintar-backups\pintar_db-20261217-100440.sql` (17,371 bytes) berhasil dipulihkan pada instance MySQL uji terpisah. Verifikasi: 12 tabel InnoDB, 9 migration, foreign-key checks aktif, counts match. Instance uji telah berhenti dan port 33317 tertutup; datadir sementara tetap ada karena penghapusan ditolak kebijakan tool.
- Verifikasi: `npm test` 24/24, `npm run lint` pass, `npm run build` pass pada Vite 8.4.4, Laravel 19 tes / 111 assertions pada SQLite in-memory, migration status 9/9 Ran, MySQL/API health 200, Vite 200, guest private API 401, `git diff --check` pass.
- Temuan publik dari QA sebelumnya (lihat hardening follow-up untuk update): status password root belum dipastikan (login kosong ditolak); registrasi belum memverifikasi peserta resmi; QR statis dan GPS client dapat dimanipulasi; MFA dan pemulihan akun belum ada; audit table migration pending tetapi fallback log aktif; field divisi/periode masih editable; APP_DEBUG development aktif; endpoint list belum dipaginasi; guest GET membuat session; belum ada browser E2E, load test, atau backup otomatis.


# Phase 4A update — 2026-12-18

Persiapan deployment cloud (Vercel Hobby + Render Free Docker + Aiven PostgreSQL + PWA):
- Backend: `backend/Dockerfile`, `backend/docker-entrypoint.sh`, `backend/.dockerignore`, `backend/.env.render.example`, `trustProxies(at: '*')` di `backend/bootstrap/app.php`, `sslrootcert` di `backend/config/database.php`, serta `BrevoApiTransport` (`MAIL_MAILER=brevo`) untuk pengiriman email via HTTPS API.
- Frontend & Vercel: `vercel.json` (same-origin `/api/*` proxy + SPA fallback), PWA (`public/manifest.webmanifest`, `public/sw.js`, `pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`, meta tags di `index.html`, registrasi SW di `src/main.jsx`).
- Database operasional lokal `pintar_db` dan `.env` tidak diubah.


# Early Leave (Izin Pulang Cepat) — 2026-12-18

- Migration `2026_12_18_000001_add_early_leave_fields_to_leave_requests_table.php` ditambahkan (belum dijalankan ke `pintar_db` operasional).
- `LeaveRequestController` mendukung `type: early_leave` + `plannedDepartureTime`.
- `AttendanceController` mengizinkan check-out lebih awal jika ada `early_leave` berstatus `approved` dan menetapkan `final_status = 'izin-pulang-cepat'`.
- `ParticipantPage.jsx` memiliki opsi `Izin Pulang Cepat` dan input `Rencana Jam Pulang (WIB)`.
- `AdminPage.jsx` menampilkan badge `Izin Pulang Cepat` (`#EEE5FA`/`#7850A5`/`#DDD0F1`) serta card statistik keenam pada modal detail absensi.
- Frontend `npm run lint`, `npm test` (27/27), `npm run build`, dan `git diff --check` lulus.
- Public-readiness audit 2026-12-19: fixed undefined `$date` in early check-out validation, persisted `plannedDepartureTime`, and exposed it in the leave API payload. PHP syntax checks passed; Laravel tests require PHP >= 8.4.1 while this shell uses 8.2.23. `vercel.json` still contains a placeholder backend URL, so public deployment is not ready.
- Cloud staging preparation: API client now uses same-origin `/api` on hosted domains, has a 15-second timeout and bounded retries for GET only, and sends CSRF setup for participant updates and attendance scans. Added `DEPLOYMENT-CHECKLIST.md`. Docker build is not tested because Docker CLI is unavailable in this environment.
- Final validation 2026-12-19: fixed early checkout payload inconsistency so approved early leave records `izin-pulang-cepat`, preserves check-in, and includes leave reason/planned departure. Added 3 backend early-leave tests. PHP 8.4.28 backend: 30/30 tests, 195 assertions; frontend: 27/27; Playwright: 8/8. Migration `2026_12_18_000001` remains Pending on `pintar_db` and was not executed. Composer/npm audits were blocked by registry network access.
- Audit update: owner verified `npm audit` with 0 vulnerabilities and `composer audit` with no security vulnerability advisories. These are now PASS; no audit command was rerun in this turn. Backup and migration procedures are documented in `backend/docs/CLOUD-DEPLOYMENT.md`; migration remains intentionally pending.
- Backup restore verification 2026-12-20: `D:\pintar-backups\pintar_db-20261220-000236.sql` exists, is 276192 bytes, timestamped 2026-12-20 00:02:37, SHA256 `9EB035CD974DB0DC89A242B30D20569B2FC370F12BC2630C1B665A69C3D7AB9C`. Isolated restore was BLOCKED by MySQL 8.4.3 test startup/grant issues; no import was sent to `pintar_db` and test processes were stopped.
- Restore blocker follow-up 2026-12-20: confirmed Laragon operational processes use `D:\laragon\data\mysql-8.4` and were not touched. New isolated datadirs fail MySQL 8.4.3 startup at undo tablespace initialization; old isolated datadir starts but its test account rejects the TCP host. No valid isolated credential was available, so restore/import and isolated migration remain BLOCKED.
- Init-file authentication follow-up: clean datadir initialization and normal startup were successful on port 3307, but init-file bootstrap remained blocked by an existing test account/process lifecycle and subsequent `ibdata1 must be writable` when a second test process started. All test processes were stopped and the temporary init-file was removed; operational MySQL remains untouched.
