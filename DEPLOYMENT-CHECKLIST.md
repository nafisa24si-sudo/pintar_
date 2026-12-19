# PINTAR Cloud Staging Deployment Checklist

This is a staging checklist. Never commit secrets or personal data.

## Local verification

- [x] PHP 8.4.28 active in the shell
- [x] `cd backend && php artisan test` passes (30 tests / 195 assertions)
- [x] `npm test` passes (27 tests)
- [x] `npm run build` passes
- [x] `npm run lint` passes
- [x] PHP syntax check passes
- [x] Playwright smoke E2E passes (8/8, desktop and mobile, mocked API)
- [x] npm audit: 0 vulnerabilities (owner-provided terminal result)
- [x] Composer audit: no security vulnerability advisories (owner-provided terminal result)
- [ ] Docker build passes
- [ ] Playwright E2E passes against staging

## Aiven PostgreSQL

- [ ] Create Aiven Free PostgreSQL
- [ ] Store host, port, database, username, password, and CA securely
- [ ] Configure `DB_CONNECTION=pgsql`, `DB_SSLMODE=verify-full`, and `DB_SSLROOTCERT`
- [ ] Run migrations once from an approved administrator shell
- [ ] Verify indexes, constraints, and migration status
- [ ] Run isolated PostgreSQL tests and restore drill
- [ ] Monitor the 20-connection free-tier limit
- [ ] Use an empty staging database and dummy data only; local `pintar_db` restore/migration remains pending

## Render backend

- [ ] Create a Render Web Service from the private repository
- [ ] Use Docker context `backend` and `backend/Dockerfile`
- [ ] Configure health check `/up`
- [ ] Set `APP_ENV=production`, `APP_DEBUG=false`, and a stable `APP_KEY`
- [ ] Set `APP_URL`, `FRONTEND_URL`, and locked `CORS_ALLOWED_ORIGINS`
- [ ] Set PostgreSQL TLS and Brevo variables
- [ ] Set database sessions, encrypted secure cookies, and `SESSION_SAME_SITE=lax`
- [ ] Do not run migrations automatically on container boot

## Brevo

- [ ] Verify sender email/domain
- [ ] Configure SPF/DKIM where applicable
- [ ] Store API key only in Render environment variables
- [ ] Test email verification and password reset links

## Vercel

- [ ] Import the private repository into Vercel Hobby
- [ ] Replace `YOUR_RENDER_BACKEND_URL` in `vercel.json`
- [ ] Verify `/api/*` and `/up` rewrites
- [ ] Verify SPA refresh, new tab, and PWA reopen
- [ ] Keep secrets out of frontend environment variables

## Functional staging acceptance

- [ ] Participant registration, login, logout, session restoration
- [ ] Email verification and password reset
- [ ] Participant profile and photo upload
- [ ] Admin login, MFA, recovery code, and logout
- [ ] Participant list, ID Card, certificate, rekap, PDF/Excel export
- [ ] QR, camera, GPS inside/outside radius, duplicate protection
- [ ] Izin, sakit, early leave, evidence, admin review
- [ ] Render cold start, timeout, network interruption, refresh, PWA reopen
- [ ] Android/iPhone responsive, camera, GPS, and print QA

## Backup and release gate

- [ ] Schedule encrypted `pg_dump` outside Aiven
- [ ] Define retention, RPO, and RTO
- [ ] Restore a backup into an isolated PostgreSQL service
- [ ] Restore `pintar_db-20261220-000236.sql` into an isolated MySQL instance and record schema/row/FK/index checks
- [ ] Resolve isolated MySQL test authentication/startup blocker before restore approval
- [ ] Verify migrations, records, MFA, audit events, photos, and evidence
- [ ] Do not call production-ready while any required staging or restore item is untested

## Current local migration state

`2026_12_18_000001_add_early_leave_fields_to_leave_requests_table` is `Pending` on the active local MySQL database. Do not run it until the backup has been created and verified and the owner explicitly approves migration.
