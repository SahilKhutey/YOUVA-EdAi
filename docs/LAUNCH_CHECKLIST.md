# YOUVA EdAI — Application Launch Checklist

This checklist consolidates the automated verification package, environment pre-flight, database checks, manual QA gates, and human pilot sign-offs required before inviting real students.

> **Truthfulness rule (`AGENTS.md`):** Automated rows reflect commands actually executed in this repository on `feat/mvp-launch-readiness`. Every row marked `[ ]` requires a real person, real PostgreSQL/Docker runtime, or real deployment environment. Do not check a manual row off on an AI tool's word. See [MVP_EXIT_CRITERIA.md](./MVP_EXIT_CRITERIA.md) for the authoritative MVP exit gates.

---

## 1. Automated Package Verification (Local Sandbox)

- [x] Backend Prisma schema validation: `cd backend && npx prisma validate` (with `DATABASE_URL` set) — `PRISMA_EXIT=0`
- [x] Backend TypeScript check: `cd backend && npx tsc --noEmit` — `BE_TSC_EXIT=0`
- [x] Backend production build: `cd backend && npm run build` — `BE_BUILD_EXIT=0`
- [x] Backend unit module suites: `cd backend && npx jest --testPathIgnorePatterns=e2e` — **89/89 suites passed (285/285 tests)** (`BE_UNIT_EXIT=0`)
  - Includes newly added specs for `ScopeAuthorizationService`, `ConsentController`, `TeacherAnalyticsService`, `TeacherAnalyticsController`, `TeacherOpsController`, `AnnouncementService`, `GoalService`, `NotificationService`, `FeedbackService`, and `SchedulerService`.
- [x] Backend HTTP e2e suite (mock DB stand-in): `cd backend && npm run test:e2e` — **2/2 suites passed (2/2 tests)** (`BE_E2E_EXIT=0`; note pre-existing Jest open-handle warning)
- [x] Frontend TypeScript check: `cd frontend && npx tsc --noEmit` — `FE_TSC_EXIT=0`
- [x] Frontend unit & UI/UX framework contract tests: `cd frontend && npm test` — **19/19 passed** (`FE_TEST_EXIT=0`)
  - Covers `api-error`, `navigation`, `practice-errors`, `safety`, and `ui-framework` (route integrity for nav/search/shortcuts, `:root` + `.dark` token parity, accessibility attributes, `ThemeToggle` system-mode icon rendering, single `<main>` landmark, no `window.confirm`/`alert`/light-only shells/`+2.4h` fake delta, `<MainLayout>` + `<PageHeader>` on all 6 teacher pages).
- [x] Frontend ESLint on touched UI/UX and test files — **0 errors, 0 warnings**
- [x] Frontend production build: `cd frontend && NEXT_PUBLIC_API_URL=http://localhost:3001 npm run build` — verified cleanly in this package run (Next.js `16.5.3` Turbopack, `35/35` static pages)
- [x] Claims check: `cd backend && npx ts-node scripts/check-claims.ts` — run after doc updates (see `TRUTH_BASELINE.md`)
- [x] Live browser smoke check (unauthenticated UI shell only, `http://127.0.0.1:3000`):
  - Landing page (`1280x800` + `390x844`): **0** console errors, **0** hydration warnings, working light/dark toggle, single mobile hamburger menu, no horizontal overflow.
  - `/auth/login?expired=1`: session-expired amber banner renders cleanly.
  - `/auth/register`: clean student-only form; no Teacher role toggle.
  - `/dashboard` (unauthenticated): redirects cleanly to `/auth/login`.
  - `/nonexistent-route-check`: returns HTTP 404 with custom `not-found.tsx` card.
  - Defects discovered and fixed during smoke check: `ThemeToggle` blank icon on initial `theme === "system"` load, and nested `<main>` inside `HeroSection`.
  - Remaining minor non-blocking polish noted: auth left panel spells `"Youva-EdAi"` (hyphenated) and has placeholder `#` links (`Getting Started`, `API Reference`, `Guides`, `GitHub`, `Discord`, `Twitter`, `Forgot password?`, `Privacy`, `Terms`).

---

## 2. Database, CI & Container Verification (Needs Real Postgres / Docker / GitHub Actions)

- [ ] Push `feat/mvp-launch-readiness` and confirm GitHub Actions `.github/workflows/verify.yml` passes end-to-end (`postgres:16` service + `npx prisma migrate deploy` + `RUN_REAL_DB_E2E=true npm run test:e2e`).
- [ ] Verify DB-backed scripts once against a real PostgreSQL instance:
  - `npm run create:user` (admin, teacher, synthetic student)
  - `npm run import:items` (with a **teacher-reviewed** JSON file only)
  - `npm run pilot:report` (against dry-run data)
  - Consent record, export, revoke, and admin erase (including 409 blocking-table check if applicable)
- [ ] Verify Docker packaging in an environment with Docker installed: `docker compose up --build` (confirm backend `/api/health` and `/api/health/ready` report `status: "ready", db: "up"`).
- [ ] Confirm backup/retention plan if hosting on a free-tier PostgreSQL instance (e.g., 30-day expiry on Render free DB).

---

## 3. Production Environment & Security Pre-Flight

- [ ] Set strong unique secrets (never reuse dev placeholders): `JWT_SECRET` (32+ chars), database password.
- [ ] Configure backend pilot-safe env vars:
  - `NODE_ENV=production`
  - `API_PREFIX=api`
  - `TRUST_PROXY_HOPS=1` (matching hosting reverse proxy)
  - `CORS_ORIGINS=https://<your-frontend-domain>` (exact origin, no `*`)
  - `ALLOW_PUBLIC_REGISTRATION=false` (recommended for closed pilot)
  - `QUESTION_SOURCE=BANK`
  - `REQUIRE_CONSENT=true`
  - `ENABLE_AI_FEATURES=false`
  - `ENABLE_SHARED_BOARD=false`
  - `ENABLE_FORUM=false`
- [ ] Configure frontend build-time env vars (rebuild after changing any `NEXT_PUBLIC_*` var):
  - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api` (or matching prefix)
  - `NEXT_PUBLIC_ENABLE_AI_MENTOR=false`
  - `NEXT_PUBLIC_ENABLE_FORUM=false`
  - `NEXT_PUBLIC_SHOW_DEMO_LOGINS=false`
- [ ] Probe closed doors externally after deploy:
  - `GET /api/health` → `200`, `aiFeaturesEnabled: false`, `questionSource: "BANK"`, `x-request-id` header present.
  - `GET /api/health/ready` → `200`, `{ "status": "ready", "db": "up" }`.
  - Unauthenticated protected routes → `401`.
  - Swagger docs not exposed when `NODE_ENV=production`.
  - Student token hitting admin/teacher/consent/forum/AI endpoints → `403`.
  - 21 rapid failed login attempts → `429` / lockout behavior confirmed.
- [ ] Decide on residual `npm audit` items (last audited at `e1a59c8`, 0 critical; backend 12 via `cheerio` / dev `@nestjs/cli`, frontend 11 via `@ducanh2912/next-pwa` / dev `shadcn`). Do not run `npm audit fix --force`.
- [ ] Decide on monitoring/alerting owner during live sessions (who watches logs using `x-request-id`).

---

## 4. Authenticated Live-Browser QA (Needs Backend + PostgreSQL Running)

- [ ] **Student path:**
  - Log in without consent → consent warning shown on `/dashboard`; starting a quiz is refused (`403`) with clear message.
  - Log in with active consent → `/dashboard/subjects` → topic → `/dashboard/practice/[topicId]` loads 5 reviewed `BANK` items (no AI-only items, no leaked `correctAnswer`).
  - Verify sticky progress header updates (`Answered X / 5`), submit validates unanswered items inline, submission shows score + explanations, second submit is refused (`409`).
  - Verify `/dashboard/sessions` shows completed history, `/dashboard/weak-topics` matches mastery, `/dashboard/settings` & `/dashboard/profile` reflect accurate role/consent status.
  - Verify no AI mentor/chat bubble, no AI Progress Report link, and no Discussion link appear when flags are off.
- [ ] **Teacher path:**
  - `/dashboard/teacher/classes`: create class, confirm non-student email rejected, enroll existing student, remove student, delete class via `<ConfirmDialog>`.
  - `/dashboard/teacher/question-bank`: create subject/topic, add reviewed question (unreviewed blocked), bulk JSON import, delete unused item via `<ConfirmDialog>`.
  - `/dashboard/teacher/analytics` & `/dashboard/teacher/analytics/student/[id]`: confirm unrelated teacher gets `403`, enrolled student displays `targetDifficulty`, override difficulty persists and targets next quiz, record/export/revoke consent works, Overrides tab logs change.
  - `/dashboard/teacher/pilot-report`: KPI cards, per-student table, item flags, JSON export, and print view render cleanly.
  - `/dashboard/teacher/announcements`: create/delete announcement via `<ConfirmDialog>`.
- [ ] **Admin & privacy path:**
  - Two-student IDOR check: student A cannot read/modify student B's resources by ID.
  - Rehearse full same-day guardian withdrawal + export + admin-only `ERASE` confirmation on a throwaway student account; verify consent proof row remains with `erasedAt`.
- [ ] **Re-verify live browser polish after rebuild:** confirm `ThemeToggle` icon displays immediately on initial load in light mode and `document.querySelectorAll('main').length === 1` on `/`.
- [ ] **Classroom media (only if ever enabled):** verify camera/microphone permissions work under configured headers.

---

## 5. Human Pilot & Launch Sign-Off (Rows 5–12 of `MVP_EXIT_CRITERIA.md`)

- [ ] Teacher and pilot cohort confirmed (small supervised group) and math concept locked in writing.
- [ ] Teacher-reviewed question bank imported (`reviewed: true` with reviewer's name; sample draft JSON **not** used with students).
- [ ] Legal/privacy advisor review of consent form and data handling completed.
- [ ] Signed consent form on file (offline, locked) and matching `ConsentRecord` entered for every student.
- [ ] Supervising adult has read safety protocol (`docs/pilot/SAFETY_PROTOCOL.md` if present; otherwise complete before session one).
- [ ] Two dry runs completed, `npm run pilot:report` verified, and dry-run accounts erased afterwards.
- [ ] Pre-committed success targets saved before session one.
- [ ] Real pilot report written after sessions (stating small-cohort limits) and next-build decision recorded in `docs/NEXT_BUILD.md`.

---

## 6. Go / No-Go & Rollback Procedure

- **No-Go triggers:** failing `/api/health/ready`, any student without active `ConsentRecord`, any unreviewed (`source !== 'BANK'`) item reachable by students, `ENABLE_AI_FEATURES=true` unintentionally enabled, unresolved `403`/`500` during dry run, or any open withdrawal/erasure request.
- **Emergency disable:** set `ALLOW_PUBLIC_REGISTRATION=false`, `ENABLE_AI_FEATURES=false`, `ENABLE_FORUM=false`, `ENABLE_SHARED_BOARD=false`, redeploy/restart backend (and rebuild frontend if changing `NEXT_PUBLIC_*`).
- **Rollback:** redeploy the previous known-good commit/container tag, verify `/api/health` and `/api/health/ready`, inspect server logs by `x-request-id`. Do **not** blindly run destructive down-migrations against student data without exporting first.
