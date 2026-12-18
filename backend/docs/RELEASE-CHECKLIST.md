# PINTAR release checklist

## Verified locally

- [x] MySQL schema pintar_db is the single active application database.
- [x] Runtime uses pintar_runtime; migrations are applied.
- [x] Backup and isolated restore procedure exists.
- [x] Backend and frontend automated tests pass.
- [x] Lint and production build pass.
- [x] Password reset, email verification, MFA, GPS server validation, and upload validation are implemented.
- [x] Composer and npm dependency audits are clean at the last online check.
- [x] Playwright smoke E2E passes with isolated API mocks.

## Required production configuration

- [ ] Official Pelindo domain and HTTPS certificate.
- [ ] APP_ENV=production and APP_DEBUG=false.
- [ ] Secure session cookies, locked CORS, and trusted proxy configuration.
- [ ] Production secrets stored outside the repository.
- [ ] Official SMTP credentials and a verified sender.
- [ ] MFA enrollment and recovery verified for every administrator before enforcing policy.
- [ ] Encrypted off-device backups, retention, RPO/RTO, and restore drill.
- [ ] Monitoring, error reporting, alerting, and incident owner.
- [ ] Private database network access and firewall rules.
- [ ] Data retention/deletion policy for photos, evidence, sessions, and audit events.
- [ ] UAT sign-off and rollback rehearsal.

## Release blockers

- Browser E2E currently covers smoke/navigation and uses mocked API responses; it is not a full production-data workflow.
- MySQL concurrency test requires an isolated MySQL instance; pintar_db must not be used.
- Camera, GPS hardware, printing, and SMTP delivery require manual or infrastructure testing.
- Static QR codes remain copyable and browser GPS remains spoofable; scanner/device controls need an operational decision.
