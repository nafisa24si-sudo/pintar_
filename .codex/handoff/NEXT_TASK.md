# PINTAR — NEXT TASKS

## Required local follow-up

1. From a Windows Administrator terminal, remove this stale Machine PATH entry: `D:\NafisaTahera2sia\laragon-6.0-minimal\bin\php\php-8.2.23-nts-Win32-vs16-x64`. Keep the old installation files untouched. Add/select the new PHP 8.4.28 path: `D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64`.
2. Verify or set a strong password for MySQL `root@localhost` using the MySQL administration interface. A blank-password login was rejected during the latest check, but the active root authentication method/password was not disclosed or independently verified. The new instance is bound to loopback, and Laravel uses the restricted `pintar_runtime` account.
3. The administrator account already exists in active `pintar_db`; do not run initial account creation again. Admin credentials are not recorded in repository or handoff.
4. A 2026-12-17 snapshot was restored successfully on isolated MySQL port 33317. That server is stopped; its test datadir remains ACL-protected at `D:\pintar-backups\pintar-restore-test-20261217-1005` because the tool refused cleanup.

## Database verification update — 2026-12-17

Pengamanan password root selesai dan terverifikasi: login TCP tanpa password ditolak dengan `ERROR 1045`. Jangan meminta, menampilkan, menyimpan, atau mengubah password root.

## Phase 2 next tasks

1. Tambahkan email verification otomatis tanpa approval manual; uji dengan mailer lokal dan dokumentasikan konfigurasi SMTP resmi.
2. Rancang dan implementasikan MFA admin (enrollment/recovery/rate limit) tanpa mengunci admin existing sebelum recovery diuji.
3. Hitung ulang jarak GPS di server dari koordinat yang diterima, tetap pertahankan radius/jadwal existing, lalu tambahkan test invalid coordinates.
4. Audit MIME/content dan storage private untuk foto serta bukti izin.
5. Siapkan browser E2E dan concurrency test pada environment terisolasi.

## Phase 2B handoff

- Review and run migration 2026_12_17_000004_add_mfa_fields_to_users_table on active pintar_db using the approved temporary administrator process; do not use pintar_runtime for DDL.
- Add a small Admin security/settings surface for MFA enrollment/recovery if product flow requires UI; backend enrollment and MFA login challenge already exist.
- Configure and test official SMTP without real-user test mail.
- Add browser E2E and isolated MySQL concurrency tests.
- Keep the explicit limitation: server-side GPS validation reduces distance-field tampering but cannot prove physical location against fake GPS.
- After migration, verify MFA fields, run full backend tests against SQLite, and smoke-test admin enrollment against the active API without printing secrets.

## Phase 3B results

- Playwright smoke E2E: 8/8 passed on desktop and mobile using mocked API fixtures; screenshots exist under test-results.
- Added backend/docs/RELEASE-CHECKLIST.md and backend/docs/PHYSICAL-QA-CHECKLIST.md.
- Isolated MySQL concurrency testing remains blocked until a disposable MySQL instance with permitted datadir/ACL is available. Do not use pintar_db.

## Before public use

- Close and verify email/identity provisioning and account recovery.
- Add administrator MFA and safe password change/reset flows.
- Replace static QR and browser-submitted GPS trust with a threat-reviewed attendance protocol.
- Define evidence/photo storage, data-retention, audit-trail, HTTPS/session/CORS, backup, monitoring, firewall, and rollback controls.
- Keep production database separate from this Laragon environment. Do not deploy without an explicit user request.

## Security hardening follow-up (2026-12-17)

- Migration `2026_12_17_000003_create_security_audit_events_table` sudah `Ran` memakai akun administrator hanya pada proses; audit write teknis berhasil dan `pintar_runtime` tetap CRUD-only.
- Audit migration source is additive. A pre-change snapshot is at `D:\pintar-backups\pintar_db-20261217-134658.sql`.
- Decide trusted participant source/provisioning and which profile fields participants may edit; do not invent eligibility rules.
- Threat-model a server-validated QR nonce and location/identity protocol before changing attendance flow.
- Review `backend/docs/ATTENDANCE-SECURITY-OPTIONS.md` with the business owner before selecting a QR/GPS protocol.
- Add admin MFA, password change/reset/email verification, automatic backup schedule, and browser E2E/concurrency tests.
- Backup harian lokal sudah terpasang; sepakati retensi/arsip off-device perusahaan dan tambahkan prune hanya setelah aturan retensi disetujui.
- Verify/update the MySQL root password through Laragon administration; a blank-password login was rejected, so current credential status is not known.
- Tidak perlu membuat akun migrator tambahan. Migration berikutnya dapat memakai akun administrator yang tersedia melalui script interaktif; jangan simpan kredensial dan jangan gunakan `pintar_runtime` untuk DDL.

See `CURRENT_STATE.md` and `backend/docs/QA-STABILIZATION.md` for verified environment, migration, feature/test coverage, and security findings. Earlier UI follow-up entries remain in `CHANGELOG.md`.
