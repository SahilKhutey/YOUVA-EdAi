# Truth baseline - branch mvp/clean (base 2b7d6d1)
Measured in a sandbox with Prisma types generated but no query engine. Re-run scripts/truth-baseline.sh on your machine.

| Measure | Result |
|---|---|
| Files tracked | 385 |
| Backend TypeScript errors | 0 |
| Unit test suites | 74 passed of 74 (excluding prisma.service.spec, which needs a DB engine) |
| Unit tests | 227 passed, 0 failed |
| Real behavioral tests of mastery/difficulty math | 9 (added; previously only "should be defined") |
| Schema models / migrations | 53 / 1 (PostgreSQL baseline) |

## Honest notes
- `BktService` is a heuristic (+20% of the gap on correct, -30% on incorrect), not full Bayesian Knowledge Tracing: P_SLIP and P_GUESS are defined but unused. Fine for an MVP, but do not call it BKT in user-facing claims.
- e2e tests were not run (need Postgres/Redis).
- 18 scaffold specs only assert that a class can be constructed; they now run via auto-mocking but verify little.

## Phase 2 additions (measured)
- Practice flow now serves reviewed bank questions only (QUESTION_SOURCE=BANK default); 6 behavioral tests incl. a full answer-then-harder-quiz loop on an in-memory database.
- Teacher difficulty override with audit record: 4 tests. Item-bank validation: 5 tests. JWT strategy: 2 tests.
- NOT verified here: any real Postgres run, e2e tests, HTTP-level behavior, the frontend.

## Known defects found in Phase 2 (status)
- FIXED: JwtStrategy returned `userId` but 47 call sites read `req.user.id` (teacher, learning-loop, assessment endpoints would receive undefined).
- FIXED: hardcoded 'defaultSecret' JWT fallback.
- FIXED: quizzes were LLM-generated per session with a silent fallback to fake questions ("speed of light (Mock)"); submissions could grade foreign questions, repeat, or score only answered items.
- FIXED: migrations baseline generated for PostgreSQL (lock file now postgresql; initial migration generated from schema.prisma).
- OPEN: the frontend calls /practice/*; nothing calls /learning-loop/* (the richer intervention/gate flow).
- OPEN: a teacher override sets the starting difficulty; later answers move it again (no pin).

## Phase 3 additions (measured)
- Consent records (`ConsentRecord`), a gate on `/practice/generate` for students, revocation, and withdraw-and-erase (12 tests; in-memory database).
- A guardrail test reads the Prisma schema and fails if any table holding a user/student/teacher id is not classified in `src/consent/erasure-map.ts`.
- Pilot documents in `docs/pilot/`: consent form template, safety protocol, data handling, runbook.
- NOT verified: erasure and consent against a real Postgres, HTTP-level behavior, the frontend, any legal review.
- Known gaps: no consent screen in the UI; no automated wellbeing/content detection (supervision is the safeguard); `cognitiveLevel` and `onboardingComplete` remain on an anonymised account; YouTube embeds in the frontend.

## Phase 4 additions (measured)
- Pilot metrics as pure functions (9 tests, expected values hand-computed): completion, per-student first/last change, improvement share, item analysis with answer-key and difficulty flags, overrides, comparison against targets written before the pilot.
- `npm run pilot:report` builds the numbers from the database (typechecked, NOT run against a real database). It cannot describe what happened in the room.
- `durationSeconds` is now recorded on submit. Parent data-access export added (2 tests).
- NOT verified: the report script against a real Postgres; any real pilot data exists yet.

## Phase 5 additions (measured)
- Whole-application boot test (dependency graph with a stubbed database): fails when a provider is missing (checked by removing one), passes when restored.
- Claims check (6 tests) runs over README, docs, MVP_SCOPE and AGENTS; it passes on the current repo and caught a wrongly worded sentence in the new README while it was being written.
- Frontend: `tsc --noEmit` reports 0 errors. A production build was verified cleanly with Webpack (32 routes compiled).
- Route usage (static grep of `api.*` calls): the existing UI calls forum, scheduling, goals, announcements, credentials, AI mentor and more; it does not call the teacher override, consent, or learning-loop endpoints. Notifications and feedback use `fetch` and are not counted by that grep.
- NOT verified: real Postgres runtime; real pilot data.

## Phase 6 additions (measured)
- Found by reading the code: the practice page embedded a voice/text AI sidebar; `/ai/generate` required no login; `/edge-sync/*` required no login, accepted writes for any user id, and returned the correct answers for a whole topic. All fixed with tests (7 tests).
- Frontend: practice page now shows plain-language errors (consent missing, no questions, already submitted, no connection) instead of a blank page; 4 Node tests for the message helper and AI switch (`npm test` in `frontend/`); `tsc` 0 errors.

## Phase 7 additions (measured)
- A route inventory built from the real decorator metadata (`npm run` script `scripts/route-audit.ts`; output in `docs/ROUTE_AUDIT.generated.md`): 132 routes at the time of writing, 5 without login, all reviewed. A test fails if a new route is added without login unless it is added to a short reviewed list.
- Found and fixed (with tests, 18 new): anonymous registration as ADMIN or TEACHER and mass assignment of any user field; password hash returned on registration; forged billing webhooks accepted when no secret was set; content search/engage open and trusting a caller-supplied user id; no rate limiting; CORS hardcoded to localhost; API docs public in production.
- Classroom routes checked role and ownership (publish teacher plans, read student submissions, session lookups); websocket gateways authenticated; shared board scoped; AI-graded text guarded.

## Phase 8 additions (measured)
- `npm audit` (production dependencies): backend 26 to 2 (moderate), frontend 30 to 10 (none critical) after non-breaking fixes, `bcrypt` 6 and Next.js 16.4.2.
- Secrets scan of the tree and branch history: clean.
- Render blueprint: fixed API route prefix (`API_PREFIX=api`), removed `--accept-data-loss`, added pilot-safe settings; guarded by 12 tests.
- Security headers (helmet), CORS fallback cascade, and API prefix tested over HTTP (7 tests); teacher analytics and learning-loop scoping (7 tests).

## MVP Finalization & Hardening (measured)
- PostgreSQL migration baseline generated (`20261020000000_init_postgresql_baseline`) and locked to `postgresql`, retiring legacy SQLite migrations.
- Global `ValidationPipe` unknown field stripping enabled (`whitelist: true`, `transform: true`), preventing mass-assignment vulnerability vectors across all endpoints.
- Account lockout protection implemented in `AuthService` (5 consecutive failed login attempts lock account for 15 minutes).
- Forum endpoints hardened with `CreatePostDto`, `CreateReplyDto`, topic existence validation, and author identification; 7 unit tests added in `src/forum/forum.spec.ts`.
- Measured baseline: 227 passing unit tests across 74 test suites in backend; 8 passing unit tests in frontend; 0 TypeScript errors in both frontend and backend.

## Phase 9 additions (measured)
- Scoped classmates-only leaderboard (`GamificationService.getLeaderboard` filtered to shared class enrollments, returning only name, points, rank; no email or user IDs exposed). Unit tests in `src/gamification/leaderboard.spec.ts` (3 tests).
- Seed badges endpoint guarded with `@Roles(Role.ADMIN)`.
- Forum feature switch (`ForumFeatureGuard`) disabling discussion forum endpoints when `ENABLE_FORUM="false"` (default) returning HTTP 403. Unit tests in `src/forum/forum-flag.spec.ts` (2 tests).
- Chat text escaping and markdown sanitization in frontend (`renderChatMarkdown` and `escapeHtml` in `frontend/lib/chat-text.mjs`) preventing HTML injection / XSS in `StudyBuddyWidget`.
- Floating `StudyBuddyWidget` gated by `NEXT_PUBLIC_ENABLE_AI_MENTOR` and Sidebar discussion link gated by `NEXT_PUBLIC_ENABLE_FORUM` via `frontend/lib/features.mjs`.
- HTTP security headers in Next.js (`frontend/next.config.ts` via `frontend/lib/security-headers.mjs`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- Frontend safety unit tests in `frontend/lib/safety.test.mjs` (4 tests). Total frontend tests: 8 passed.
- Route audit script and inventory updated with "Knows caller" verification column. Route review log documented in `docs/ROUTE_REVIEW.md`.

## Launch MVP hardening (`feat/mvp-launch-readiness`, measured)
- Fixed `GET /users/me` password hash leak (`SAFE_USER_SELECT` in `UsersService`) and added `UpdateProfileDto`, `GenerateQuizDto`, `SubmitQuizDto`, and `CompleteOnboardingDto`.
- Guarded `GET /analytics/ai-report` and `POST /assessment/start` with `AiFeaturesGuard` (verified by `route-coverage.spec.ts` and e2e); removed hardcoded fake upcoming tests and fallback recommendations from `AnalyticsService`.
- Fixed `PracticeService.getTests` to count reviewed `BANK` questions by default and mark empty topics `'No Questions'`.
- Restricted `POST /teacher/classes/:id/enroll` to existing `STUDENT` accounts (supporting `emails` and/or `studentIds`) and added student/topic existence checks in `TeacherDifficultyOverrideService`.
- Fixed `TeacherAnalyticsService.getStudentDetail` to map `difficultyState` to `targetDifficulty`.
- Fixed frontend `/auth/register` double-POST bug and misleading teacher toggle; gated demo logins behind `NEXT_PUBLIC_SHOW_DEMO_LOGINS` (default off); improved login lockout/429 messaging; fixed `MobileDrawer` visibility; hid AI links (`AI Progress Report`, `AI Content Studio`, `Lesson Tutor`) when `NEXT_PUBLIC_ENABLE_AI_MENTOR` is off; replaced practice `alert()` with inline validation; added teacher `/dashboard/teacher/classes` UI and revoke / admin-erase / any-topic override controls on `/dashboard/teacher/analytics/student/[id]`.
- Added `backend/test/mvp-flow.e2e-spec.ts` (passes against in-memory DB stand-in; supports `RUN_REAL_DB_E2E=true` against PostgreSQL in `.github/workflows/verify.yml`).
- Measured locally (no PostgreSQL instance available here): backend `prisma validate` passed (with dummy `DATABASE_URL`), `tsc --noEmit` 0 errors, `nest build` passed, unit tests 75/75 suites (236/236 tests), e2e tests 2/2 suites (2/2 tests, mock DB); frontend `tsc --noEmit` 0 errors, `npm test` 8/8 passed. `next build` compiled all routes and generated 33/33 static pages (including `/dashboard/teacher/classes`), then exited with `SecurityFatalError` flagging a known vulnerability in Next.js 16.4.2 (upgrade pending user approval).
- NOT verified here: real PostgreSQL `prisma migrate deploy` or `RUN_REAL_DB_E2E=true`, live browser walk-through, real deployment, or any real pilot data.

## Full product build & polish (`feat/mvp-launch-readiness`, measured)
- Upgraded `next` and `eslint-config-next` from `16.4.2` to `16.5.3` and ran non-breaking `npm audit fix` in both backend and frontend. Remaining audit counts (no `--force` downgrades): backend 12 (4 moderate, 8 high, 0 critical: `cheerio` scraping + dev-only `@nestjs/cli`); frontend 11 (8 moderate, 3 high, 0 critical: build-time `@ducanh2912/next-pwa` + dev-only `shadcn`).
- Added `GET /health` (`render.yaml` `healthCheckPath: /api/health`), `GET /consent/me`, `POST /subjects`, `POST /subjects/:id/topics`, `GET/POST /practice/bank/:topicId`, `POST /practice/bank/import`, `DELETE /practice/bank/questions/:questionId`, `DELETE /teacher/classes/:id/students/:studentId`, `DELETE /teacher/classes/:id`, and `GET /teacher-analytics/pilot-report/:topicId`.
- Added `/dashboard/teacher/question-bank` and `/dashboard/teacher/pilot-report`, remove/delete controls on `/dashboard/teacher/classes`, override history on `/dashboard/teacher/analytics/student/[id]`, student consent notice on `/dashboard` + `/dashboard/settings` + `/dashboard/profile`, real practice history on `/dashboard/sessions`, wired `Navbar` search + avatar, fixed `GlobalSearch` links, aligned landing copy, silenced `GEMINI_API_KEY` warning when AI is off.
- Measured locally (no PostgreSQL instance available here):
  - Backend: `prisma validate` valid (dummy `DATABASE_URL`), `tsc --noEmit` 0 errors, `nest build` passed, unit tests **76/76 suites (245/245 tests)**, e2e tests **2/2 suites (2/2 tests, mock DB)** with zero `GEMINI_API_KEY` warnings.
  - Frontend: `tsc --noEmit` 0 errors, `npm test` **8/8 passed**, `eslint` across all 24 MVP files **0 errors, 0 warnings**, `next build` (Next.js `16.5.3` Turbopack) **exit 0, 35/35 static pages generated**.
- NOT verified here: real PostgreSQL `prisma migrate deploy` or `RUN_REAL_DB_E2E=true`, live browser click-through, deployment environment, or real pilot data.

## Complete application framework (`feat/mvp-launch-readiness`, measured)
- Backend runtime: wired hardened `validateEnvironment` into `ConfigModule.forRoot`, registered sanitized `AllExceptionsFilter` and `requestContextMiddleware` (`x-request-id` + non-PII access log) in `configureApp`, added `PrismaService.onModuleDestroy`/`ping`, added `GET /health/ready`, enabled shutdown hooks in `main.ts`, removed unused `EdgeSyncModule` import, guarded `seed.ts` demo users out of production.
- Frontend runtime: added `frontend/lib/api-error.mjs`, SSR-safe `axios.ts` (15s timeout + 401 expiry callback), cross-tab storage logout sync in `AuthContext`, `RequireAuth` in `app/dashboard/layout.tsx` and `app/dashboard/teacher/layout.tsx`, `?expired=1` login banner (`<Suspense>`), `not-found.tsx`, dark-mode-safe `error.tsx` & `dashboard/error.tsx`, accurate metadata and prod-only SW registration in `app/layout.tsx`.
- Packaging/config: added `backend/Dockerfile`, `frontend/Dockerfile`, `.dockerignore` files, `docker-compose.yml`, and `frontend/.env.example`.
- Measured locally (no PostgreSQL or Docker installed here):
  - Backend: `prisma validate` valid (dummy `DATABASE_URL`), `tsc --noEmit` 0 errors, `nest build` passed, unit tests **79/79 suites (256/256 tests)**, e2e tests **2/2 suites (2/2 tests, mock DB)**.
  - Frontend: `tsc --noEmit` 0 errors, `npm test` **10/10 passed**, `eslint` on framework files **0 errors, 0 warnings**, `next build` (`16.5.3` Turbopack) **exit 0, 35/35 static pages generated**.
- NOT verified here: Docker image builds / `docker compose up`, live PostgreSQL `prisma migrate deploy` or `RUN_REAL_DB_E2E=true`, live browser click-through, deployed env, or real pilot data.

## Unified application UI/UX framework (`feat/mvp-launch-readiness`, measured)
- Design system: added missing light/dark `--muted` and `--surface-subtle` CSS tokens and dark-mode-safe shadows in `frontend/app/globals.css`; removed global `p { font-size: 16px }` override; updated `ThemeContext` to always provide context immediately; updated `Skeleton`, `app/loading.tsx`, and `app/dashboard/loading.tsx`.
- Shared primitives: added `page-header.tsx`, `status-badge.tsx`, `stat-card.tsx`, `empty-state.tsx`, and `confirm-dialog.tsx` under `frontend/components/ui/`.
- Navigation shell: added single-source-of-truth `frontend/lib/navigation.mjs` + `navigation.test.mjs`; updated grouped `Sidebar`, single-trigger `Navbar` (removed duplicate overlapping mobile hamburger), `MainLayout` (`pb-24 md:pb-6`), `MobileDrawer` (Escape-to-close), `< md` 5-tab `MobileBottomNav`, `GlobalSearch`, and `useKeyboardShortcuts.ts` (fixed dead `G L` route).
- Screens: updated teacher screens (`announcements`, `classes`, `analytics`, `analytics/student/[id]`, `question-bank`, `pilot-report`) and student screens (`subjects`, `subjects/[id]`, `mock-tests`, `sessions`, `weak-topics`), added sticky focus progress header to `dashboard/practice/[topicId]`, removed hardcoded `+2.4h vs last week` in `ProgressCard`, and converted `app/page.tsx`, `HeroSection`, and `FeaturesSection` to semantic light/dark theme tokens.
- Measured locally (no backend files modified in this change; backend results above are from the previous commit `1e156ba`):
  - Frontend: `tsc --noEmit` 0 errors, `npm test` **14/14 passed**, `eslint` across all 33 edited/new UI/UX files **0 errors, 0 warnings**, `next build` (`16.5.3` Turbopack) **exit 0, 35/35 static pages generated**.
- NOT verified here: live browser visual/responsive inspection (desktop/tablet/mobile, light/dark rendering), hydration console check, PostgreSQL, or Docker.

## Complete application test & launch package (`feat/mvp-launch-readiness`, measured)
- Added 10 backend unit module specs: `auth/services/scope-authorization.service.spec.ts`, `consent/consent.controller.spec.ts`, `teacher-analytics/teacher-analytics.service.spec.ts`, `teacher-analytics/teacher-analytics.controller.spec.ts`, `teacher-ops/teacher-ops.controller.spec.ts`, `announcement/announcement.service.spec.ts`, `goal/goal.service.spec.ts`, `notification/notification.service.spec.ts`, `feedback/feedback.service.spec.ts`, and `scheduler/scheduler.service.spec.ts` (zero edits to frozen module production code).
- Added `frontend/lib/ui-framework.test.mjs` verifying navigation/search/shortcut route existence, light/dark CSS token parity (`:root`, `.dark`, `@theme inline`), accessibility roles/labels, `ThemeToggle` icon rendering, single `<main>` landmark, `<MainLayout>` + `<PageHeader>` on all 6 teacher pages, and absence of `window.confirm`/`alert`/light-only shells/`+2.4h` fake delta.
- Live browser smoke check (unauthenticated Next.js production server at `http://127.0.0.1:3000`): passed landing desktop (`1280x800`) + mobile (`390x844`), dark mode toggle, single mobile hamburger, no horizontal overflow, **0** console errors, **0** hydration warnings, `/auth/login?expired=1` banner, `/auth/register` student-only form, `/dashboard` redirect to `/auth/login`, and custom HTTP `404` page. Fixed two defects surfaced by the smoke check: `ThemeToggle.tsx` blank icon in initial `system` mode and nested `<main>` in `HeroSection.tsx`.
- Added `docs/LAUNCH_CHECKLIST.md` consolidating automated gates, DB/CI/Docker checks, env/security pre-flight, authenticated QA, human pilot exit gates, and rollback procedure.
- Measured locally (no PostgreSQL or Docker installed here):
  - Backend: `prisma validate` valid (dummy `DATABASE_URL`), `tsc --noEmit` 0 errors, `nest build` passed, unit tests **89/89 suites (285/285 tests)**, e2e tests **2/2 suites (2/2 tests, mock DB stand-in)**, `check-claims.ts` passed (`16 files scanned`).
  - Frontend: `tsc --noEmit` 0 errors, `npm test` **19/19 passed**, `eslint` on modified/new files **0 errors, 0 warnings**, `next build` (`16.5.3` Turbopack) rebuilt after UI smoke-check fixes.
- NOT verified here: real PostgreSQL `prisma migrate deploy` or `RUN_REAL_DB_E2E=true`, Docker builds / `docker compose up`, authenticated browser click-through against live backend + DB, post-fix browser re-check of `ThemeToggle`/single `<main>`, live deployment env, or any human pilot data/sign-offs.

## Full 44-page UI/UX cleanup (`feat/mvp-launch-readiness`, measured)
- Audited all 44 `frontend/app/**/page.tsx` routes and fixed 22 pages: wrapped non-focus/non-print dashboard pages in `<MainLayout>` + `<PageHeader>`, migrated `/auth/login`, `/auth/register`, and remaining screens to semantic light/dark theme tokens, replaced all `alert()` calls with inline error banners, fixed dead redirects (`/dashboard/teacher/sessions` → `/dashboard/teacher/classes`, `/dashboard/student` → `/dashboard`, `/dashboard/teacher` → `/dashboard/teacher/analytics`), removed placeholder `#` auth links and hardcoded fake stats in `revision/page.tsx`, and moved the socket `useEffect` above the early return in `workspace/classroom/[sessionId]/page.tsx`.
- Expanded `frontend/lib/ui-framework.test.mjs` to enforce zero `alert`/`window.confirm`, zero light-only `bg-white`/`bg-gray-50`/`bg-gray-100`, and zero dead redirects across **all 44 pages**.
- Measured locally:
  - Frontend: `npm test` **19/19 passed**, `eslint` across all 22 updated pages + test file **0 errors, 0 warnings**, `next build` (`16.5.3` Turbopack) **exit 0, 35/35 static pages generated**; `check-claims.ts` passed (`17 files scanned`).
  - Live browser check (`http://127.0.0.1:3000`): `/` confirmed single `<main>`, visible `ThemeToggle` icon on initial light load, dark/light toggle working, **0** console errors / **0** hydration warnings; `/auth/login` and `/auth/register` both confirmed `"Youva EdAi"` branding, zero `href="#"` links, readable dark/light mode contrast, and student-only registration (no Teacher toggle).
- Remaining environment limits: authenticated `/dashboard/*` screens require a running backend API (`3001`) + PostgreSQL database (neither is running locally here).
