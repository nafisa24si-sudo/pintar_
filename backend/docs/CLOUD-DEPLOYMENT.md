# PINTAR — Cloud Deployment & PostgreSQL Guide (Phase 4A)

## 1. Arsitektur Target (Rp0 / Free Tier)
- **Frontend + PWA:** Vercel Hobby (`vercel.json` dengan same-origin `/api/*` proxy ke Render)
- **Backend API:** Render Free Web Service (Docker PHP 8.4 + Apache, `backend/Dockerfile`)
- **Database:** Aiven Free Tier PostgreSQL (1 GB, TLS `DB_SSLMODE=require`)
- **Email:** Brevo HTTPS API (`MAIL_MAILER=brevo`, `BREVO_API_KEY`) karena Render Free memblokir SMTP port 25/465/587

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
