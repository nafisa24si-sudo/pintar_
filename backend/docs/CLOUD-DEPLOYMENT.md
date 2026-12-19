# PINTAR — Cloud Deployment & PostgreSQL Guide (Phase 4A)

## 1. Arsitektur Target (Rp0 / Free Tier)
- **Frontend + PWA:** Vercel Hobby (`vercel.json` dengan same-origin `/api/*` proxy ke Render)
- **Backend API:** Render Free Web Service (Docker PHP 8.4 + Apache, `backend/Dockerfile`)
- **Database:** Aiven Free Tier PostgreSQL (1 GB, TLS `DB_SSLMODE=require`)
- **Email:** Brevo HTTPS API (`MAIL_MAILER=brevo`, `BREVO_API_KEY`) karena Render Free memblokir SMTP port 25/465/587

## Operating rules for staging

- Render Free may sleep between requests. The frontend uses a bounded timeout and retries only idempotent `GET` reads. Attendance scans, leave submissions, profile updates, and reviews are never retried automatically.
- The service worker never caches `/api/*`, `/up`, authentication responses, sessions, or personal data.
- `docker-entrypoint.sh` deliberately does not run migrations. Run migrations once from an approved administrator shell after a backup.
- Photos and leave evidence remain validated Base64 in PostgreSQL for the initial staging phase. Monitor the 1 GB free-tier limit and plan object storage before capacity becomes a risk.

Sebelum deploy, ganti semua nilai contoh dengan nilai nyata. `APP_KEY`, `DB_PASSWORD`, `BREVO_API_KEY`, `APP_URL`, `FRONTEND_URL`, dan `CORS_ALLOWED_ORIGINS` wajib diisi sebagai environment variable platform. Jangan menaruh secret di repository. `CORS_ALLOWED_ORIGINS` harus hanya berisi origin frontend resmi, dipisahkan koma.

## 2. Migrasi Skema & Data MySQL → PostgreSQL
1. Jalankan migration pada Aiven PostgreSQL:
   ```bash
   php artisan migrate --force
   ```
2. Setelah migrasi data dari MySQL selesai, **wajib reset sequence** PostgreSQL untuk setiap tabel ber-`id`:
   ```sql
   SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users;
   SELECT setval(pg_get_serial_sequence('pintar_participants', 'id'), COALESCE(MAX(id), 1)) FROM pintar_participants;
   SELECT setval(pg_get_serial_sequence('pintar_attendance_records', 'id'), COALESCE(MAX(id), 1)) FROM pintar_attendance_records;
   SELECT setval(pg_get_serial_sequence('leave_requests', 'id'), COALESCE(MAX(id), 1)) FROM leave_requests;
   SELECT setval(pg_get_serial_sequence('security_audit_events', 'id'), COALESCE(MAX(id), 1)) FROM security_audit_events;
   ```

## 3. Backup & Restore PostgreSQL
- **Backup:**
  ```bash
  pg_dump --format=custom --no-owner --no-acl "$AIVEN_DATABASE_URL" > pintar_pg_$(date +%Y%m%d).dump
  ```
- **Restore (pada environment terisolasi):**
  ```bash
  pg_restore --clean --if-exists --no-owner --no-acl -d "$TARGET_DATABASE_URL" pintar_pg_YYYYMMDD.dump
  ```

## 4. Estimasi Kapasitas (1 GB Aiven Free)
- Data terstruktur (users, participants, attendance, leave_requests, audit): ~5–20 MB.
- Foto Base64 (~150 KB/peserta) + bukti izin (~250 KB/pengajuan): 100 peserta + 500 izin ≈ ~140 MB.
- Kapasitas 1 GB cukup untuk operasional demonstrasi & pengujian terbatas; lakukan pembersihan/arsip berkala jika mendekati 700 MB.

## Local validation note (2026-12-19)

- Laravel 13.48.0 tests pass with the explicit Laragon PHP 8.4.28 executable: 30 tests / 195 assertions.
- The early-leave migration is still pending on the active local MySQL database. It was not run during this validation.
- Cloud PostgreSQL compatibility is documented but not an actual PostgreSQL test until an isolated Aiven/test service is provided.

## Dependency audit update (2026-12-19)

- npm audit: PASS, 0 vulnerabilities (verified by the owner in VS Code terminal).
- Composer audit: PASS, no security vulnerability advisories (verified by the owner in VS Code terminal).

## Safe local MySQL backup

Run from the repository root in PowerShell. The script reads `backend/.env` without printing the password, refuses a backup directory inside the repository/MySQL data directory, creates a timestamped filename, applies a restricted ACL, and never overwrites an existing timestamped dump:

```powershell
Set-Location D:\pintar
& .\backend\scripts\backup-mysql.ps1 -BackupDirectory D:\pintar-backups
```

After it completes, record the printed path, size, and timestamp. Verify it without exposing contents:

```powershell
$latest = Get-ChildItem D:\pintar-backups\pintar_db-*.sql |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $latest -or $latest.Length -le 0) { throw 'Backup kosong/tidak ditemukan.' }
Get-FileHash -LiteralPath $latest.FullName -Algorithm SHA256
Get-Item -LiteralPath $latest.FullName | Select-Object FullName,Length,LastWriteTime
```

The dump should be restored only to a separate isolated MySQL server/database, never to `pintar_db` for verification. A restore verification requires an isolated MySQL instance and a separate credential; check table count, migration table, and representative row counts after restore. Keep the dump outside GitHub; `*.sql` is excluded from tracked files by repository policy.

Restore verification 2026-12-20: backup metadata/hash passed, but the isolated MySQL restore attempt was BLOCKED by local MySQL 8.4.3 test-datadir undo-tablespace startup and test-account grant issues. No import was sent to `pintar_db`; all test processes were stopped.

## Safe early-leave migration procedure

Read-only status currently reports the early-leave migration as `Pending`. Do not run it until the backup has been verified and the owner approves. The existing administrator script is:

```powershell
D:\pintar\backend\scripts\run-migrations-with-admin.ps1
```

The script uses PHP 8.4.28, prompts for a temporary MySQL migration username and secure password, rejects `pintar_runtime`, sets credentials only in the child process environment, runs `migrate:status`, `migrate --force`, verifies status again, and removes the environment variables. It does not alter the runtime account. Invoke only after approval:

```powershell
Set-Location D:\pintar\backend
& .\scripts\run-migrations-with-admin.ps1
```

At the prompt, use an existing temporary administrator account with DDL rights. Do not use `pintar_runtime`, do not use the root account unless separately approved, and do not save the password in the repository or command history.

## Current staging boundary

Cloud preparation is independent of the blocked local MySQL restore. Use a newly created empty Aiven PostgreSQL database and dummy data only. Do not import participant data from `pintar_db`. The local restore and operational early-leave migration remain pending.
