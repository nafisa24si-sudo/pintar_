# PINTAR — Agent Handoff

Last updated: 2026-12-08 (Asia/Jakarta)
Workspace: `D:\pintar`

## Import repair status - 2026-12-11

The unresolved relative imports from the feature-folder move were corrected. `npm run build` and `npm run lint` now pass. The changes only update module paths; moved feature files and runtime behavior remain as before.

## Product and architecture

PINTAR (Pelindo Internship & Talent Administration Resource) manages participants who have already been accepted for internships. Use terms such as participant data, internship period, and participant administration. It is not a recruitment or application selection system.

Current repository state has evolved beyond older handoff notes that described a localStorage-only application. The current app includes:

- React 19, Vite, JavaScript, Tailwind CSS.
- A Laravel API in `backend/` and local Laragon MySQL integration.
- Frontend API wrapper at `src/services/pintarApi.js`.
- Participant and attendance records sync through the API; browser localStorage remains a cache and compatibility/import source.
- Login/session, leave requests, and reminders still have browser-local aspects; inspect source before changing.
- Do not expose `backend/.env` secrets. API currently has no authentication/authorization and must remain loopback-only. Do not treat it as production-safe.

## Existing project organization before the interrupted move

Shared components/utilities are in `src/components/`. Some feature grouping already existed in `src/features/participant-onboarding/`.

## Current intended feature organization

Files moved in the last turn:

```text
src/features/admin/
  AdminPage.jsx
  ParticipantsPage.jsx
  ParticipantDetail.jsx

src/features/auth/
  AdminLogin.jsx
  ParticipantLogin.jsx
  participantAuth.js

src/features/user/
  ParticipantPage.jsx
  SuccessState.jsx
  InternshipForm.jsx
```

The old `src/features/participant-onboarding/` folder no longer exists. The following files remain shared in `src/components/` because multiple areas use them or they are general UI/utilities: `IdCardPage.jsx`, `CertificatePage.jsx`, `CertificateDirectory.jsx`, `AttendancePage.jsx`, `AttendanceReminder.jsx`, `LoginVisual.jsx`, `BrandMark.jsx`, `LandingHome.jsx`, QR, attendance/certificate helpers, toast components, and report utilities. `ParticipantAttendancePortal.jsx` also remains in `components/` currently.

The grouping is not fully finished until imports are corrected and the build passes. Do not move more files until resolving the broken imports and verifying the feature map.

## Current git state

At handoff creation, modified tracked files include:

- `src/App.jsx`
- `src/index.css`
- `src/components/AdminPage.jsx` (now appears as deleted due to move)
- `src/components/AdminLogin.jsx` (now appears as deleted due to move)
- `src/components/ParticipantDetail.jsx` (now appears as deleted due to move)
- `src/components/ParticipantPage.jsx` (now appears as deleted due to move)
- `src/components/ParticipantsPage.jsx` (now appears as deleted due to move)
- `src/components/SuccessState.jsx` (now appears as deleted due to move)
- `src/features/participant-onboarding/{InternshipForm.jsx,ParticipantLogin.jsx,participantAuth.js}` (now appear as deleted due to move)

Untracked paths include `src/components/ui/` and the new `src/features/{admin,auth,user}/` files. These are existing user/agent changes; preserve them. `src/App.jsx` had pre-existing edits before the folder move, so do not revert it wholesale.

## Current route and feature map

Verify actual `src/App.jsx` before editing. Current routes/areas include:

- Landing `/`.
- Participant login and account registration/profile completion routes (account-first flow; consult `resolveInitialState` and current handlers).
- Participant portal `/peserta`.
- Admin `/admin` and authenticated dashboard/subpages.
- Attendance `/absensi` and scanner.
- ID Card, certificate, participant detail, and completion pages.

Preserve route callbacks and the existing API/local-cache sync behavior while updating imports.

## Prior UI work to preserve

- Landing uses local port imagery, parallax/slideshow, fixed floating navbar, active scroll indicator, and responsive sections.
- Admin UI has a restrained maritime theme and global toast handling.
- Participant portal has glass surfaces, attendance summary/actions, QR scanning flow, ID Card, certificate and profile panels.
- ID Card front was changed to show Danantara Indonesia and Pelindo logos, participant photo, name/division, and an actual attendance QR larger than the photo. Back side was removed; printing is one portrait card.
- Participant portal summary only appears on its home panel; three submenu panels have back-to-home buttons.
- Preserve reduced-motion behavior and existing design adjustments.

## Data and security invariants

- Preserve API schemas, participant records, account linking, attendance records/statuses, QR payloads, and route relationships.
- Never reset/drop the local database or delete data as part of organization work.
- The current local DB was reported to contain 2 participants and 2 attendance records, 0 users at an earlier account-onboarding snapshot; verify current DB before any data task. Do not re-import browser cache to nonempty tables without an explicit merge plan.
- Keep MySQL and API loopback-only. Never copy ignored `.env` secrets into frontend or docs.
- Do not represent local authentication/API as production-secure; authentication/authorization gaps remain.

## Verification at handoff

- `npm run build`: **FAILED** after component moves due to unresolved relative imports (17 errors reported).
- `npm run lint`: not rerun after the moves; previous state reported four warnings in `AttendancePage.jsx` and `ParticipantPage.jsx` and no lint errors.
- `npm test`: latest handoff reported 22 Node tests passed; rerun after import repair.
- PHPUnit latest recorded 11 tests / 68 assertions passed; rerun if backend-related files are touched.
- Visual verification: not performed in this turn. Earlier notes report browser checks on responsive sizes, but those do not verify the current moved/broken build.
- No commit or push was made.

## Recommended next actions

1. Read `AGENTS.md`, this file, and latest entries in `CURRENT_STATE.md`, `CHANGELOG.md`, `NEXT_TASK.md`.
2. Inspect `git status --short`; preserve all tracked edits and untracked files.
3. Repair every relative import in the newly moved feature files and `src/App.jsx`.
4. Decide whether to move `ParticipantAttendancePortal.jsx` into `features/user/` only after its actual route usage is confirmed; avoid moving shared modules unnecessarily.
5. Run `npm run build`, `npm run lint`, `npm test`, and `git diff --check`.
6. Review route imports and verify Admin, auth, and User modules still lazy-load correctly.
7. Update `CURRENT_STATE.md`, append a dated entry to `CHANGELOG.md`, and keep `NEXT_TASK.md` limited to real outstanding work.
8. Do not commit or push unless the user explicitly requests it.



