# PINTAR — NEXT TASKS

## Required local follow-up

1. From a Windows Administrator terminal, remove this stale Machine PATH entry: `D:\NafisaTahera2sia\laragon-6.0-minimal\bin\php\php-8.2.23-nts-Win32-vs16-x64`. Keep the old installation files untouched. Add/select the new PHP 8.4.28 path: `D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64`.
2. Set a strong password for MySQL `root@localhost` using the MySQL administration interface. The new instance is bound to loopback, and Laravel already uses the restricted `pintar_runtime` account; root still has its initial empty password because the attempt to set it from this session was rejected by command policy.
3. The administrator account already exists in active `pintar_db`; do not run initial account creation again. Admin credentials are not recorded in repository or handoff.
4. A 2026-12-17 snapshot was restored successfully on isolated MySQL port 33317. That server is stopped; its test datadir remains ACL-protected at `D:\pintar-backups\pintar-restore-test-20261217-1005` because the tool refused cleanup.

## Before public use

- Close and verify email/identity provisioning and account recovery.
- Add administrator MFA and safe password change/reset flows.
- Replace static QR and browser-submitted GPS trust with a threat-reviewed attendance protocol.
- Define evidence/photo storage, data-retention, audit-trail, HTTPS/session/CORS, backup, monitoring, firewall, and rollback controls.
- Keep production database separate from this Laragon environment. Do not deploy without an explicit user request.

See `CURRENT_STATE.md` and `backend/docs/QA-STABILIZATION.md` for verified environment, migration, feature/test coverage, and security findings. Earlier UI follow-up entries remain in `CHANGELOG.md`.
