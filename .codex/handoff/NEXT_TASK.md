# NEXT TASK

## Remaining work

- When browser access is available, visually review Landing, Login, Activation, and Participant Portal at 375Ã—812, 390Ã—844, 768Ã—1024, 1024Ã—768, 1280Ã—800, and 1440Ã—900. Check image framing, spacing, QR contrast, navigation, text wrapping, and horizontal overflow. No screenshot verification was possible in the current environment.
- Before using the participant portal with private data in production, design and approve server-side authentication and authorization. Current credentials and session are browser-local and do not provide production access control.
- The hero currently loops a single local port photo every five seconds with a seamless fade layer transition. Add only distinct, approved local photographs to `heroSlides` when available; do not duplicate the current image.
- `npm run lint` retains three warnings in `src/components/AttendancePage.jsx` (`isSuccess`, `today`, and ref access during render); they were outside this UI scope.

The current UI implementation covers Landing, participant Login, Activation, and the existing Participant Portal. No commit or push was made.

## Landing Stitch adaptation — remaining verification

- Browser visual QA remains pending because the browser access host is unavailable. Once browser access returns, inspect `/` at 375×812, 390×844, 768×1024, 1024×768, 1280×800, and 1440×900. Pay attention to the hero crop, nav/mobile menu, QR surface, section spacing, and horizontal overflow.
- Add only approved, distinct local port photos to `heroSlides` when available; the current single-image loop is intentional and ready to extend.
- Existing participant portal authentication is browser-local and not server-side authorization; production handling of private participant data still needs a separate approved architecture.
- Existing three `AttendancePage.jsx` lint warnings are unrelated to this landing update.

## Full-screen hero reference follow-up

- Visual browser QA remains outstanding because browser access host is unavailable. Once available, compare the full-screen hero, headline scale, Pelindo ship framing, overlay navigation, bottom participant/QR panels, mobile stacking, and overflow at 375×812, 390×844, 768×1024, 1024×768, 1280×800, and 1440×900.
- The hero uses the existing single local port photograph. Add distinct approved local photos to the slideshow array only when supplied.

## Current follow-up — verify fixed navigation and parallax in browser

- Once browser access is available, inspect `/` at 375×812, 390×844, 768×1024, 1024×768, 1280×800, and 1440×900. Confirm the floating navbar remains visible while scrolling, parallax crop keeps the ship focal area, QR panel is readable, and no horizontal overflow occurs.
- Also compare `/login` and `/aktivasi` with their supplied Stitch HTML exports, confirming the login/activation split ordering and mobile stack. No live screenshot QA has been possible because browser access host is unavailable.
- Existing local one-photo slideshow is intentional. Add only distinct approved local photos if supplied later.

## Follow-up after account-flow changes

- When browser access returns, visually inspect the new clean first screen and scroll reveal, then test participant activation/login end to end with a real participant record and Admin login to dashboard. Browser host is currently unavailable, so only the auth service smoke check could be run.
- Current demo admin credentials remain hardcoded in frontend code and are not secure server authentication. A production deployment needs a separately approved authentication design.

## UI consistency follow-up

- Remaining verification: open the landing page and Admin routes in a browser once browser access is available; verify the active navbar indicator, nested glass surface, toast placement, admin card contrast, and responsive behavior at mobile, tablet, and desktop widths.
- Existing lint warnings remain in `AttendancePage.jsx` (`isSuccess`, `today`, and a ref access during render); they were not part of this UI task.
- Existing local-only Admin authentication is still a demo mechanism; production authentication requires a separately approved architecture.

## Navbar animation correction

- When browser access is available, visually confirm there is one glass capsule and one active blue pill, and check that the active item stays stable on click, smooth scroll, reverse scroll, and manual wheel/touch interruption.
- Existing three lint warnings in `AttendancePage.jsx` and the pending browser visual QA remain.

## Attendance workflow follow-up

- Check-in/check-out and Cabut behavior are implemented and covered by deterministic tests. Browser flow and responsive portal checks passed; preview-only test participant data was cleaned up.
- Current lint has two existing warnings in `src/components/AttendancePage.jsx` (`isSuccess` and a ref access during render); there are no lint errors.
- Device-clock time can be manipulated and browser localStorage is not authoritative. Do not describe this as production-secure; server-side time validation can be addressed when a backend is explicitly requested.

## Participant Portal glassmorphism â€” completed

- Portal glass styling is implemented and visually checked across mobile, tablet, and desktop sizes. No follow-up is pending for this request.
- The short QA recording and its Playwright script are stored in the current Copilot session folder, not in the repository.

## QR-only attendance capture â€” completed

- Portal attendance buttons open the ID Card QR and do not write attendance. The QR scanner remains responsible for creating check-in/check-out records after GPS and schedule validation.
- `npm test` and the browser side-effect check passed. Existing lint warnings remain unrelated.

## Local database â€” next steps only if backend work is requested

- An empty `pintar_db` schema exists in the local Laragon MySQL 8.0.30 data directory. Start MySQL from Laragon when needed; it is configured for loopback-only access.
- PINTAR is still frontend-only and continues to use localStorage. Do not connect browser code directly to MySQL.
- When Laravel/backend integration is explicitly requested, create migrations and a dedicated least-privilege DB user, then configure server-side environment variables. Do not put credentials in the React bundle.

## Laravel + MySQL integration â€” completed locally

- The Laravel API is in `backend/`; Laragon MySQL contains the PINTAR tables and applied migrations. Start MySQL from Laragon, then run `php artisan serve --host=127.0.0.1 --port=8000` from `backend/` using PHP 8.4.12. Run the Vite app separately with `npm run dev`.
- The local `backend/.env` already contains the generated database-only account and secret; it is ignored by Git. Never copy those credentials to frontend files or documentation.
- First bootstrap imports local participant/attendance cache only when each corresponding database table is empty. Check `pintar_db` before running with an existing user profile; after import, server records are authoritative.
- Attendance and participant data sync to MySQL; login credentials/sessions, leave requests, and reminders remain browser-local.
- The API has no authentication or authorization. Keep API/MySQL loopback-only and do not use with sensitive or production data until server-side access control is implemented.
- Current verification: 20 Node tests, 7 PHPUnit tests (40 assertions), production build, API-to-MySQL live smoke checks, CORS preflight, and diff check passed. Lint reports four warnings in `AttendancePage.jsx` and `ParticipantPage.jsx`.
- Active Laragon MySQL installation is under `C:\Users\LENOVO\Downloads\laragon-6.0-minimal\laragon-6.0-minimal`; its data directory is `D:\laragon-6.0-minimal\data\mysql-8\`. The active MySQL config now binds to `127.0.0.1`.
- The existing localhost browser's participant and attendance cache has already been imported (1 participant, 2 attendance records). Do not re-import another browser profile into this non-empty database without an explicit merge/import plan.

## Account-first onboarding â€” latest status

- The account-first flow is implemented and locally migrated. The intended flow is `/buat-akun` â†’ `/lengkapi-data` â†’ confirmation â†’ `/peserta`.
- Local tests and browser-responsive checks passed; see the latest `CURRENT_STATE.md` and `CHANGELOG.md` entries. The API process on port 8000 responded to account session routes during this task.
- Before deployment beyond loopback: add verified email/account recovery, protect participant/admin/attendance APIs, and replace the unverified legacy-link mechanism with a trusted identity proof. Open registration is not production-safe.
- Existing lint warnings are in `AttendancePage.jsx` and `ParticipantPage.jsx`; no lint errors were reported.
- Do not re-import browser cache or remove existing records; this database has 2 participant and 2 attendance rows.

## Latest UI follow-up - 2026-12-11

- Open the app in a browser and visually review the updated Landing and Participant Portal at 375x812, 390x844, 768x1024, 1280x800, and 1440x900. Verify navbar contrast, hero image framing/text contrast, and no horizontal overflow.
- Current code-level layout uses a centered framed landing hero and solid portal cards. Build and lint pass; no screenshot QA is claimed.
