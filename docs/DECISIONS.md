# Decision log
Each entry: what was decided, why, and what evidence supports it. Add new entries at the bottom; do not rewrite old ones (add a superseding entry instead).

## D-001: Build the MVP from commit 2b7d6d1, not from `main`
- Context: `main` grew to ~1,400 files with machine-paced commits and unverifiable claims; later history arrives in very large batches.
- Decision: branch `mvp/clean` from `2b7d6d1` (learning loop engine and teacher operations), keep `main` as read-only history.
- Evidence: at that commit the backend had 29 type errors, fixed in `mvp/clean` (see `docs/TRUTH_BASELINE.md`).

## D-002: Quizzes come from a reviewed question bank; AI generation is opt-in
- Context: quizzes were generated live by an LLM, and a failure silently served placeholder questions that were graded.
- Decision: `QUESTION_SOURCE=BANK` by default; AI mode fails with an error instead of serving placeholders.
- Evidence: the original `generateQuiz` code path; behavioral tests in `backend/src/practice/practice.behavior.spec.ts`.

## D-003: The mastery update is a heuristic and is not called BKT
- Context: `BktService` defines slip/guess constants but never uses them; the update is +20% of the gap on a correct answer and -30% of current mastery on an incorrect one.
- Decision: keep it (simple, explainable to a teacher) and describe it accurately.
- Evidence: `backend/src/learning-engine/services/bkt.service.ts`, tests in `adaptive-core.behavior.spec.ts`.

## D-004: Students need an active consent record
- Decision: gate `/practice/generate` for students; `REQUIRE_CONSENT=false` is for local development only.
- Evidence: `backend/src/consent/`, tests in `consent.service.spec.ts`.

## D-005: Erasure refuses to run if data exists in tables the MVP does not use
- Decision: list those tables and delete nothing, so data is never silently left behind. A schema-reading test fails when a new user-linked table is unclassified.
- Evidence: `backend/src/consent/erasure-map.ts` and its tests.

## D-006: Claims about real-world events need an evidence file
- Context: earlier generated documents described a pilot and an evaluator that no record supports.
- Decision: CI runs `scripts/check-claims.ts`; sign-off, review and pilot claims require `[evidence: <existing file>]` on the same line.
- Evidence: `backend/src/governance/claims-check.ts` and tests.

## D-007: Student-facing AI chat is off by default, enforced on the server
- Context: the practice page embedded an AI mentor that sends typed and spoken text to Google Gemini (and, in Chrome, browser speech recognition typically sends audio to a cloud service). This contradicted the pilot premise of reviewed questions with no free text.
- Decision: `ENABLE_AI_FEATURES` (backend, default off) guards the AI mentor, learning chat/start, and `/ai/generate`; `NEXT_PUBLIC_ENABLE_AI_MENTOR` (frontend, default off) hides the sidebar. The server check matters because a hidden button does not stop a direct API call.
- Evidence: `backend/src/common/guards/ai-features.guard.ts` and its tests; `frontend/lib/practice-errors.test.mjs`.

## D-008: Endpoints that were open to the internet now require login
- Context: `POST /ai/generate` forwarded any prompt to a paid AI API with no login; `POST /edge-sync/flush` let anyone write learning and cognitive-state rows for any user id; `GET /edge-sync/curriculum/:topicId` returned every question with its correct answer.
- Decision: login required on both controllers; sync accepts only the caller's own user id; the answer-bearing curriculum pack is teacher/admin only.
- Evidence: `backend/src/edge-sync/edge-sync.spec.ts`, `backend/src/common/guards/ai-features.guard.spec.ts`. Still open: no rate limiting or login brute-force protection anywhere.

## D-009: Public sign-up creates students only, and can be closed
- Context: `POST /auth/register` wrote the request body straight into the user table, so an anonymous caller could register as ADMIN or TEACHER (and set any other user field), and the response returned the password hash.
- Decision: a validated request type accepts only email, password (8 to 72 characters), name and grade level; the role is always STUDENT; the hash is never returned; `ALLOW_PUBLIC_REGISTRATION=false` closes sign-up. Staff accounts are created with `npm run create:user`.
- Evidence: `backend/src/auth/auth.http.spec.ts` (real controller, service and validation; a mutation that re-allowed the role made the test fail).

## D-010: The billing webhook is disabled without a signing secret
- Context: with no `STRIPE_WEBHOOK_SECRET` the handler used a dummy secret and, when the signature check failed, trusted the unsigned JSON, so anyone could mark any user as premium.
- Decision: no secret means the webhook returns 503; an invalid signature returns 400 and grants nothing.
- Evidence: `backend/src/subscription/webhook.security.spec.ts`.

## D-011: Rate limiting, and deployment settings read from the environment
- Decision: a global limit of 120 requests per minute per address, 20 for login and 10 for sign-up (`@nestjs/throttler`). `TRUST_PROXY_HOPS` makes the limiter see real client addresses behind a proxy; `CORS_ORIGINS` replaces the hardcoded localhost origin (a deployed frontend would otherwise be blocked by the browser); API docs are off in production unless `ENABLE_SWAGGER=true`.
- Evidence: `backend/src/auth/auth.http.spec.ts` (the 21st login and 11th sign-up in a minute return 429), `backend/src/security/http-config.spec.ts`.
- Limits: the limit is per address, not per account, so many students behind one school address share it; there is no account lockout.

## D-012: Content search and engagement require login and use the logged-in user
- Context: `/content/search` and `/content/engage` were open and trusted a `userId` sent by the caller.
- Evidence: `backend/src/content-intelligence/content-auth.spec.ts`.

## D-013: Correction to D-008 about edge sync
- `EdgeSyncModule` is imported in `app.module.ts` but never listed in the module's `imports`, so in this branch its routes do not exist at runtime. D-008 described them as open to the internet; that was true of the code, not of the running application here. The login and own-data checks stay as protection in case the module is registered later. A test now lists any controller that exists but is not registered.

## D-014: Classroom routes check the role and who owns the item
- Context: any logged-in user, including a student, could publish any teacher's lesson plan or worksheet, read any worksheet (with its answer key) or any submission by id, start a classroom session naming any other student (which also blocks that student's erasure), and read both users' full records, password hashes included, from a session id.
- Decision: teacher tools need TEACHER or ADMIN; drafts are visible only to their owner or an admin; students see published worksheets without the answer key; a submission is visible to its student, the worksheet's teacher, or an admin; a session starts only with a student in the teacher's scope and is visible only to its two participants or an admin, returning names only. Worksheet submissions must be to a published worksheet, for its own questions, once each.
- Evidence: `backend/src/classroom/classroom-access.spec.ts` (mutation-checked: removing the owner check on publishing made a test fail).

## D-015: Websocket gateways need a login token; the shared board is off by default
- Context: the classroom gateway accepted any client from any origin: anyone knowing a session id could join its room, receive the whiteboard and video-call signalling, send events into it, and change the saved lesson step. The shared board used one hardcoded room for all users.
- Decision: a valid login token is required to connect; a client can join, send to and hear from a session only as its teacher, its student, or an admin; only the teacher or an admin changes the step; allowed origins come from `CORS_ORIGINS`. The board gateway is off unless `ENABLE_SHARED_BOARD=true` and then still needs a token. The frontend now sends the token on both connections.
- Evidence: `backend/src/classroom/gateways.security.spec.ts` (mutation-checked).
- Limit: the allowed-origin list is read when the application starts, so set `CORS_ORIGINS` in the real environment, not only in a `.env` file loaded later.

## D-016: Content generation, project assignment and evaluation are restricted
- Decision: content generation and publishing are teacher/admin only and only the author can publish a draft; assigning a project needs teacher/admin and a student in scope; evaluating a project needs its student, their teacher, or an admin, and is off unless `ENABLE_AI_FEATURES=true`; free-text worksheet answers are not sent to an AI unless that switch is on (they wait for the teacher).
- Evidence: `backend/src/content-gen/ownership.spec.ts`, `backend/src/security/route-coverage.spec.ts`.

## D-017: A teacher reads a student's audit trail only within their own scope
- Context: the route blocked other students but let any teacher read any student's trail.
- Decision: teachers need the student in their class or assignment (admins unchanged).
- Evidence: `backend/src/learning-loop/learning-loop.controller.spec.ts`.

## D-018: Dependency security fixes
- Context: `npm audit` on production dependencies reported 26 vulnerabilities in the backend (2 critical, 18 high) and 30 in the frontend (including a critical in Next.js), at the time of the check (the advisory database changes daily).
- Decision: apply non-breaking fixes in both; upgrade `bcrypt` to 6 (clears the install-time tooling chain; hash format unchanged); upgrade Next.js 16.1.6 to 16.4.2 (same major) as its own commit so it can be dropped. Result: backend 2 moderate, frontend 10 (0 critical; 6 high from the PWA plugin's build tooling, where the suggested fix is a downgrade because 10.2.9 is already the latest).
- Evidence: backend type check and all tests pass after the upgrades and hashing round-trips; frontend type check passes. The frontend production build could not be completed in the sandbox (Google Fonts blocked), so the Next.js upgrade needs a real build before you rely on it.

## D-019: Security headers, API prefix and origin fallback live in one tested function
- Decision: `configureApp` (used by the real server and by tests) sets helmet headers, CORS from `CORS_ORIGINS` or `FRONTEND_URL`, validation, trust-proxy and an optional `API_PREFIX`; invalid settings stop startup. API docs moved to `/docs`.
- Evidence: `backend/src/security/configure-app.spec.ts` (mutation-checked: removing the headers, and removing the prefix, each failed a test).

## D-020: The deployment blueprint matches the code and keeps pilot settings
- Context: `render.yaml` set the frontend API URL to end in `/api` while the backend served routes at the root, so every call from a deployed frontend would have returned 404; it also deployed with `--accept-data-loss`, lacked the pilot-safe settings, and set `FRONTEND_URL` while the CORS code read another name.
- Decision: `API_PREFIX=api` to match the frontend; no `--accept-data-loss`; pilot-safe settings added; a test guards these.
- Evidence: `backend/src/security/render-config.spec.ts` (mutation-checked).

## D-021: Teacher views are limited to the teacher's own students
- Context: the teacher analytics student list, cohort overview, student detail and CSV export returned every student in the system to any teacher; teachers could also read any student's learning-loop context and gate status, and resolve any student's safety escalation.
- Decision: use the existing scope check (class, assignment, session or worksheet link; admins see all). A teacher with no students sees an empty list, so students must be enrolled in a class (Phase 3 Step 3.5).
- Evidence: `backend/src/teacher-analytics/scope.spec.ts`, `backend/src/learning-loop/scope.spec.ts` (mutation-checked on the student detail check).

## D-022: Secrets scan
- Result: no secret-like strings in the current tree or in the history of this branch beyond regex fixtures in a test; no `.env` file was ever committed (only `.env.example`). Scan patterns cover cloud, payment, chat and git-hosting tokens, private keys and connection strings with passwords. A scan cannot prove absence: still rotate any key that has ever been pasted anywhere else.


## D-023: PostgreSQL migration baseline
- Context: `prisma/migrations` contained obsolete SQLite-dialect migrations with `migration_lock.toml` set to `sqlite`, which prevented `prisma migrate deploy` on PostgreSQL databases.
- Decision: generated a clean initial PostgreSQL baseline migration (`20261020000000_init_postgresql_baseline`) using `prisma migrate diff` matching `schema.prisma`, updated `migration_lock.toml` to `postgresql`, and archived legacy SQLite migration folders.
- Evidence: `npx prisma validate` passes.

## D-024: Global unknown field stripping via ValidationPipe whitelist
- Context: requests containing extraneous or unexpected fields could bypass DTO definitions if controllers did not explicitly strip them.
- Decision: enabled `whitelist: true` and `transform: true` in the application's global `ValidationPipe` inside `configureApp`.
- Evidence: `backend/src/security/configure-app.spec.ts` test verifying unknown fields are stripped on submission.

## D-025: Account lockout protection against credential brute-force
- Context: per-IP rate limiting protected endpoints generally, but targeted brute-force attacks against a specific user email across distributed IPs were not locked out.
- Decision: implemented account lockout in `AuthService` (5 consecutive failed attempts lock the targeted email for 15 minutes; cleared upon valid authentication).
- Evidence: `backend/src/auth/auth.service.spec.ts` and `backend/src/auth/auth.http.spec.ts`.

## D-026: Forum input validation and foreign key integrity
- Context: forum endpoints lacked structured class-validator DTOs and did not check if the referenced topic exists before inserting posts, allowing unhandled 500 errors on invalid foreign keys.
- Decision: introduced `CreatePostDto` and `CreateReplyDto` with string length bounds, added topic existence validation, and mapped `req.user.id || req.user.userId`.
- Evidence: `backend/src/forum/forum.spec.ts` (7 tests).

## D-027: The leaderboard shows classmates only, by display name
- Context: it returned the top 50 users system-wide, including each person's email address (when no name was set), user id, and teachers and admins, to any logged-in student.
- Decision: students see themselves and students who share a class; teachers see their own students; admins see all students. Only display names; no emails or ids; a student without a name shows as "Student".
- Evidence: `backend/src/gamification/leaderboard.spec.ts` (mutation-checked: selecting the email again made a test fail).

## D-028: The discussion forum is off by default
- Context: every logged-in student could read every post and every author's name across the whole system, which is peer contact the pilot is designed to avoid.
- Decision: `ENABLE_FORUM` (backend) and `NEXT_PUBLIC_ENABLE_FORUM` (frontend link) default off; `render.yaml` sets both to false.
- Evidence: `backend/src/forum/forum-flag.spec.ts`; the route test checks every forum route carries the guard.

## D-029: Chat text is escaped before display, and the floating AI widget is gated
- Context: the "study buddy" widget on every page inserted chat text as raw HTML, so a message or AI reply containing a tag with a script handler would run in a page that holds the login token. It also showed an AI chat bubble everywhere, though the AI endpoints are off.
- Decision: escape `& < > " '` first, then format bold and italic; show the widget only when `NEXT_PUBLIC_ENABLE_AI_MENTOR=true`.
- Evidence: `frontend/lib/safety.test.mjs` (mutation-checked: removing the escaping failed two tests).

## D-030: Page security headers, without a content-security-policy
- Decision: `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and a `Permissions-Policy` that keeps camera and microphone for this site (the live classroom needs them) and turns geolocation off. A content-security-policy is deliberately not set: it needs testing in a real browser against the video call and the PWA.
- Evidence: `frontend/lib/safety.test.mjs` (tests the header list; the headers are served by `next.config.ts`, which I could not run in a real build here).

## D-031: Route review completed for login-only routes with id-like inputs
- Result: see `docs/ROUTE_REVIEW.md`. Open: routes that use only the caller's own identity and take no id-like input were not read line by line.

## D-032: Omit password hash on `GET /users/me` and validate profile/practice/onboarding DTOs
- Context: `UsersService.findById` returned the full Prisma `User` record (including the bcrypt `password` hash) on every `/users/me` call. `PATCH /users/profile`, `POST /practice/generate`, `POST /practice/submit`, and `PATCH /auth/complete-onboarding` used inline TypeScript object types without `class-validator` metadata.
- Decision: use `SAFE_USER_SELECT` for `findById` and `updateProfile`; add `UpdateProfileDto`, `GenerateQuizDto`, `SubmitQuizDto`, and `CompleteOnboardingDto`.
- Evidence: `backend/src/users/users.service.spec.ts`, `backend/test/mvp-flow.e2e-spec.ts`.

## D-033: Guard remaining AI-sending routes and stop hardcoded fallback data
- Context: `GET /analytics/ai-report` and `POST /assessment/start` invoked Gemini without `AiFeaturesGuard`. `AnalyticsService.getUpcomingTests` and `getRecommendations` returned hardcoded placeholder Physics/Math/Calculus items.
- Decision: apply `AiFeaturesGuard` to both routes; return empty arrays instead of fake tests or fallback recommendations.
- Evidence: `backend/src/security/route-coverage.spec.ts`, `backend/src/analytics/analytics.service.spec.ts`, `backend/test/mvp-flow.e2e-spec.ts`.

## D-034: Restrict class enrollment to `STUDENT` accounts and verify override targets
- Context: `POST /teacher/classes/:id/enroll` did not verify the role of enrolled IDs (allowing non-student IDs into a teacher's class scope) and only accepted UUIDs; `TeacherDifficultyOverrideService.override` did not verify that the topic and student existed.
- Decision: accept optional `emails` and/or `studentIds`, verify every entry matches an existing `STUDENT`, and check student/topic existence on overrides.
- Evidence: `backend/src/teacher-ops/enroll.spec.ts`, `backend/src/teacher-ops/difficulty-override.spec.ts`.

## D-035: Align frontend MVP auth, practice, and teacher workflows with backend contracts
- Context: `/auth/register` posted twice (causing 409 errors) and displayed a non-functional Teacher toggle; login hid lockout/429 messages and exposed hardcoded demo buttons; `MobileDrawer` hid `<Sidebar />` (`hidden md:flex`); student-detail read `targetDifficulty` while the backend returned `difficultyState` and lacked revoke/erase/unpracticed-topic controls; no teacher class/enrollment UI existed.
- Decision: fix double-POST registration, gate demo logins behind `NEXT_PUBLIC_SHOW_DEMO_LOGINS` (default off), hide AI-only navigation links when `NEXT_PUBLIC_ENABLE_AI_MENTOR` is off, map `targetDifficulty` in `TeacherAnalyticsService`, add revoke/admin-erase/any-topic override controls and `/dashboard/teacher/classes`.
- Evidence: `backend/src/teacher-analytics/scope.spec.ts`, `frontend/lib/safety.test.mjs`, `frontend` typecheck/tests/build.

## D-036: Upgrade Next.js to 16.5.3 and apply non-breaking dependency patches
- Context: `next build` on `16.4.2` exited with `SecurityFatalError` citing a known Next.js vulnerability; `npm audit` reported 25 production vulnerabilities in the backend (incl. 1 critical `cross-spawn`) and 32 in the frontend (incl. 1 critical).
- Decision: upgrade `next` and `eslint-config-next` to `16.5.3` and run non-breaking `npm audit fix` (no `--force` downgrades) in both packages. Remaining advisories: backend 12 (0 critical; `cheerio` scraping + dev-only `@nestjs/cli`), frontend 11 (0 critical; build-time `@ducanh2912/next-pwa` + dev-only `shadcn`).
- Evidence: `frontend` `npm run build` exits 0 (35/35 static pages); backend unit/e2e/build pass.

## D-037: Teacher Question Bank, Curriculum, Pilot Report, and Class Management UIs
- Context: creating subjects/topics, importing reviewed questions, viewing pilot report metrics, and removing students/classes required CLI scripts or direct API calls.
- Decision: add teacher/admin-guarded APIs reusing `item-bank.ts` validation (`reviewed: true` + `reviewedBy` required; deletion blocked with 409 once answered) and `pilot-metrics.ts` pure helpers; build `/dashboard/teacher/question-bank`, `/dashboard/teacher/pilot-report`, and remove/delete controls on `/dashboard/teacher/classes`.
- Evidence: `backend/src/practice/practice-bank.spec.ts`, `backend/src/subjects/subjects.service.spec.ts`, `backend/src/security/route-coverage.spec.ts`, `backend/src/teacher-analytics/scope.spec.ts`, `backend/src/teacher-ops/enroll.spec.ts`, `backend/test/mvp-flow.e2e-spec.ts`.

## D-038: Readiness healthcheck, student consent visibility, and silence off-mode Gemini warning
- Context: production hosts need a public healthcheck path; students had no way to see consent status before starting a quiz; `AiService` logged a `GEMINI_API_KEY` warning even when `ENABLE_AI_FEATURES=false`.
- Decision: add `GET /health` (configured in `render.yaml` as `healthCheckPath: /api/health`), add `GET /consent/me` (caller status only, no guardian contact info), and emit the missing-key warning only when `ENABLE_AI_FEATURES=true`.
- Evidence: `backend/src/consent/consent.service.spec.ts`, `backend/src/security/route-coverage.spec.ts`, `backend/test/mvp-flow.e2e-spec.ts`.

## D-039: Remove dead UI controls and bring MVP frontend files to 0 ESLint errors/warnings
- Context: `Settings` had fake non-interactive notification/animation toggles and stale `AuthContext` state; `Profile` lacked `MainLayout`; `Recent Sessions` loaded empty AI `/learning/history` with a dead Resume button; `Navbar` search input was inert; `GlobalSearch` linked to a missing `/dashboard/learn` route; landing page over-emphasized AI over reviewed practice; ESLint reported 28 errors/warnings across MVP files.
- Decision: add `refreshUser()` to `AuthContext`, replace fake settings switches with real role/consent status, point `Sessions` to `/analytics/recent-sessions`, wire `Navbar` search to `⌘K` and avatar to `/dashboard/profile`, fix `GlobalSearch` routes, align landing copy, and clean all ESLint errors and warnings across the 24 MVP frontend files.
- Evidence: `npx eslint` on all 24 MVP frontend files returns 0 errors and 0 warnings; `next build` exits 0.

## D-040: Backend runtime framework (env validation, exception filter, request IDs, shutdown hooks, readiness)
- Context: `validateEnvironment` and `AllExceptionsFilter` existed but were not wired into the app (and `AllExceptionsFilter` leaked raw exception objects on 500s); `PrismaService` lacked `onModuleDestroy()`; `main.ts` lacked shutdown hooks; no request correlation IDs or DB readiness probe existed; `seed.ts` created demo `password123` accounts unconditionally.
- Decision: wire hardened `validateEnvironment` into `ConfigModule.forRoot`, register sanitized `AllExceptionsFilter` and `requestContextMiddleware` (`x-request-id` + metadata-only access log) in `configureApp`, add `PrismaService.onModuleDestroy`/`ping`, add `GET /health/ready`, enable shutdown hooks in `main.ts`, remove unused `EdgeSyncModule` import from `app.module.ts`, and skip demo account seeding when `NODE_ENV=production`.
- Evidence: `backend/src/config/env.validation.spec.ts`, `backend/src/http-exception.filter.spec.ts`, `backend/src/security/request-context.middleware.spec.ts`, `backend/src/app.controller.spec.ts`, `backend/src/security/configure-app.spec.ts`, `backend/test/mvp-flow.e2e-spec.ts`.

## D-041: Frontend runtime framework (route-level auth guards, 401 expiry handling, error/404 boundaries)
- Context: dashboard pages duplicated auth checks inconsistently (several omitted redirects); `axios.ts` accessed `localStorage` without an SSR guard, had no timeout, and ignored `401` token expiry; no `not-found.tsx` existed; `layout.tsx` registered `/sw.js` in development.
- Decision: add SSR-safe `axios.ts` with 15s timeout and 401 session-expiry handler (`lib/api-error.mjs`), cross-tab storage logout sync in `AuthContext`, `RequireAuth` wrappers in `app/dashboard/layout.tsx` and `app/dashboard/teacher/layout.tsx`, `?expired=1` login banner wrapped in `<Suspense>`, styled `not-found.tsx` / `error.tsx` / `dashboard/error.tsx`, and prod-only SW registration.
- Evidence: `frontend/lib/api-error.test.mjs`, `frontend` `tsc`, `eslint`, and `next build` (exit 0, 35/35 static pages).

## D-042: Containerization and local full-stack configuration templates
- Context: no `Dockerfile`, `docker-compose.yml`, or `frontend/.env.example` existed for reproducible local or containerized runs.
- Decision: add multi-stage non-root `backend/Dockerfile` and `frontend/Dockerfile` with `.dockerignore` files, `docker-compose.yml` (`postgres:16-alpine` + backend running `prisma migrate deploy` + frontend with pilot-safe defaults and dev-only placeholder secrets), and `frontend/.env.example`.
- Evidence: files committed in repository. **Not built/started with Docker in this environment (Docker is not installed here).**

## D-043: Unified application UI/UX framework (tokens, navigation, shared primitives, responsive shell)
- Context: `globals.css` lacked `--muted`/`--surface-subtle` tokens, `ThemeContext` deferred rendering the provider until mount, `MainLayout` and `Navbar` rendered duplicate overlapping mobile hamburger buttons, the 14-item sidebar was ungrouped, `GlobalSearch` duplicated route lists separately, `useKeyboardShortcuts` pointed `G L` to a missing `/dashboard/learn` route, teacher screens lacked unified `MainLayout`/breadcrumbs/confirm dialogs, `ProgressCard` showed a hardcoded `+2.4h vs last week` delta, and the landing page hardcoded light-only `bg-white`/`bg-gray-50` classes.
- Decision:
  - Define light and dark `--muted`/`--surface-subtle` tokens and dark-mode-safe shadows in `globals.css`; always render `ThemeContext.Provider`.
  - Add shared UI primitives in `frontend/components/ui/` (`page-header`, `status-badge`, `stat-card`, `empty-state`, `confirm-dialog`) and dark-mode-safe loading skeletons (`Skeleton`, `app/loading.tsx`, `app/dashboard/loading.tsx`).
  - Centralize navigation in `frontend/lib/navigation.mjs` (`getNavSections`, `getBottomNavItems`, `getSearchItems`) powering grouped `Sidebar`, single-trigger `Navbar`, `MobileDrawer`, `< md` `MobileBottomNav`, and `GlobalSearch`, and update `useKeyboardShortcuts.ts` to match live routes.
  - Adopt `MainLayout`, `PageHeader` with breadcrumbs, `StatCard`, `StatusBadge`, `EmptyState`, and `ConfirmDialog` across teacher (`announcements`, `classes`, `analytics`, `analytics/student/[id]`, `question-bank`, `pilot-report`) and student (`subjects`, `subjects/[id]`, `mock-tests`, `sessions`, `weak-topics`) screens.
  - Add a sticky focus top bar with progress indicator on `dashboard/practice/[topicId]`, replace the hardcoded delta in `ProgressCard` with `"Logged this week"` (and avoid redundant `/gamification/stats` fetch when props are passed), and switch `app/page.tsx`, `HeroSection`, and `FeaturesSection` to semantic theme tokens.
- Evidence: `frontend/lib/navigation.test.mjs`, `frontend` `tsc --noEmit` (0 errors), `npm test` (14/14 passed), `eslint` across all 33 edited/new UI/UX files (0 errors, 0 warnings), and `next build` (exit 0, 35/35 static pages). **Not visually walked in a live browser in this environment.**

## D-044: Application verification package, UI/UX contract tests, smoke-check fixes, and launch checklist
- Context: 10 backend services/controllers lacked direct unit test specs (`ScopeAuthorizationService` class/ID-set methods, `ConsentController`, `TeacherAnalyticsService`, `TeacherAnalyticsController`, `TeacherOpsController`, `AnnouncementService`, `GoalService`, `NotificationService`, `FeedbackService`, `SchedulerService`); the frontend had no automated contract tests checking route integrity, token parity, or accessibility semantics; live browser smoke check on `127.0.0.1:3000` caught a blank `ThemeToggle` icon in `system` mode and nested `<main>` landmarks on `/`.
- Decision:
  - Add 10 focused backend unit spec files (without modifying frozen module production code) covering auth scoping, consent controller scope guards, pilot report/CSV/analytics logic, teacher ops class management, and supporting services.
  - Add `frontend/lib/ui-framework.test.mjs` verifying real routes (`navigation.mjs` + `NAV_MAP`), light/dark token parity, accessibility attributes, `ThemeToggle`, single `<main>`, and absence of `window.confirm`/`alert`/light-only shells/`+2.4h` fake delta across upgraded MVP screens.
  - Fix `ThemeToggle.tsx` to drive Sun/Moon icon visibility via CSS `dark:` classes (and add `aria-label`) and change `HeroSection.tsx`'s inner `<main>` to a `<div>`.
  - Add `docs/LAUNCH_CHECKLIST.md` separating executed automated checks from manual/Postgres/Docker/human sign-off gates.
- Evidence: backend `prisma validate`, `tsc --noEmit`, `nest build`, **89/89 unit suites (285/285 tests)**, **2/2 e2e suites (mock DB)**, `check-claims.ts`; frontend `tsc --noEmit`, **19/19 tests**, `eslint`, `next build`, and unauthenticated live browser smoke check on `http://127.0.0.1:3000`.

## D-045: Full 44-page UI shell, dark-mode, dead-route, and hook cleanup
- Context: auditing all 44 `frontend/app/**/page.tsx` routes found 18 pages under `/dashboard` missing `<MainLayout>`, 15 pages with hardcoded light-only `bg-white`/`bg-gray-50` classes, 8 pages still using `alert()`, placeholder `href="#"` links and `"Youva-EdAi"` branding on auth pages, dead redirects (`lesson-builder`/`worksheet-builder` → `/dashboard/teacher/sessions`, `worksheet/result` → `/dashboard/student`, `classroom` → `/dashboard/teacher` & `/dashboard/student`), hardcoded fake stats in `revision/page.tsx`, and a Rules-of-Hooks bug (`useEffect` after early `return`) in `workspace/classroom/[sessionId]/page.tsx`.
- Decision:
  - Wrap all non-focus/non-print dashboard pages in `<MainLayout>` + `<PageHeader>` + breadcrumbs (`goals`, `schedule`, `discussion`, `discussion/[topicId]`, `discussion/post/[postId]`, `report`, `revision`, `credentials`, `subscription`, `assessment/project`, `student/worksheet/[id]`, `student/worksheet/result/[submissionId]`, `teacher/content-gen`, `teacher/content-gen/review/[draftId]`, `teacher/lesson-builder`, `teacher/worksheet-builder`).
  - Migrate auth pages (`/auth/login`, `/auth/register`) and remaining screens to semantic light/dark tokens, consistent `"Youva EdAi"` branding, `ThemeToggle`, `api` client, and inline error banners; remove dead `href="#"` links and hardcoded fake revision stats.
  - Fix dead route redirects to live paths (`/dashboard/teacher/classes`, `/dashboard/teacher/analytics`, `/dashboard`) and move the socket `useEffect` above the early return in `workspace/classroom/[sessionId]/page.tsx`.
  - Expand `frontend/lib/ui-framework.test.mjs` to enforce zero `alert`/`window.confirm`, zero light-only `bg-white`/`bg-gray-50`/`bg-gray-100` surfaces, and zero dead dashboard redirects across **all 44 pages**.
- Evidence: `frontend` `npm test` (19/19 passed), `eslint` across all 22 modified pages + test file (0 errors, 0 warnings), `next build` (exit 0, 35/35 static pages), `check-claims.ts` passed (17 files scanned). **Authenticated DB-backed screens still require a running backend API and PostgreSQL database.**
