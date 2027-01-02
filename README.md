# YOUVA EdAI

An early-stage prototype of an adaptive practice tool for school students, built to be used **with a teacher**, not instead of one. It is a work in progress and has not yet been used by real students. Current measured status is in [`docs/TRUTH_BASELINE.md`](docs/TRUTH_BASELINE.md); the scope of the first pilot is in [`MVP_SCOPE.md`](MVP_SCOPE.md).

## What works today (checked by code, not by this README)
- A student logs in, sees whether parent/guardian consent is active, picks a topic, and takes a short multiple-choice quiz drawn from a **teacher-reviewed question bank**. After each answer the system updates a simple mastery estimate and a target difficulty, and the next quiz favours unseen questions near that difficulty.
- A teacher can create classes, enroll/remove student accounts by email, and delete classes (`/dashboard/teacher/classes`); create subjects/topics and author or bulk-import reviewed questions (`/dashboard/teacher/question-bank`); inspect live session numbers and answer-key flags (`/dashboard/teacher/pilot-report`); view enrolled student results (`/dashboard/teacher/analytics`); and set a student's target difficulty for any topic with a recorded reason and override history (`/dashboard/teacher/analytics/student/[id]`).
- A student cannot start a quiz without an active parent/guardian consent record. Teachers can record, export, and revoke consent from the student detail page, and an admin can erase the student's practice data from the same page (confirmation required).
- A public `/health` endpoint reports server readiness and key pilot flags without exposing secrets; `/health/ready` checks PostgreSQL connectivity. Every HTTP response carries an `x-request-id` correlation header, unexpected 500 errors return a sanitized JSON envelope (`AllExceptionsFilter`), and logins are rate limited (20 per minute per address) with in-memory account lockout (5 consecutive failed attempts lock the email for 15 minutes per server process).

Run the checks yourself: `cd backend && npx tsc --noEmit && npx jest --testPathIgnorePatterns=e2e && npm run test:e2e && npx ts-node scripts/check-claims.ts`.

## Run with Docker Compose
```bash
docker compose up --build
```
`docker-compose.yml` starts `postgres:16-alpine`, `backend` (running `prisma migrate deploy` on boot), and `frontend` with pilot-safe flags off and local-dev-only placeholder secrets (never use those defaults in production). See `backend/.env.example` and `frontend/.env.example` for all configuration variables.

## What it does not do
No distress or content detection (a supervising adult is required), no persistent cross-restart/distributed account lockout (lockout state lives in memory), no spreadsheet-to-JSON importer (the UI supports a form and `.json` upload/paste), no UI for the richer `/learning-loop/*` endpoints, and no measured learning outcomes. The mastery update is a simple rule, not a full Bayesian model. Several other modules exist in the code (forum, scheduling, credentials, AI mentor, and more) that are **not part of the pilot** and have not been reviewed for it.

## Stack
Backend: NestJS 11, Prisma 5 with PostgreSQL. Frontend: Next.js 16, React 19, Tailwind 4. Quiz questions never come from an AI unless `QUESTION_SOURCE=AI`. The AI mentor and learning-chat endpoints, where a student's typed or spoken text reaches Google Gemini, are **switched off by default** (`ENABLE_AI_FEATURES`). Other modules (content generation, revision, assessment) can also call Gemini and are outside the pilot.

## Run locally
```bash
# 1. Backend  (needs a PostgreSQL database)
cd backend
cp .env.example .env          # set DATABASE_URL and JWT_SECRET (the server will not start without JWT_SECRET)
npm ci
npx prisma generate
npx prisma migrate deploy     # applies the PostgreSQL baseline migration (20261020000000_init_postgresql_baseline)
PORT=3001 npm run start:dev

# 2. Frontend (in another terminal)
cd frontend
npm ci
NEXT_PUBLIC_API_URL=http://localhost:3001 npm run dev
```

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Required. Long random string used to sign login tokens |
| `QUESTION_SOURCE` | `BANK` (default): only teacher-reviewed items. `AI`: generate at runtime (not for pilots) |
| `REQUIRE_CONSENT` | Default on. Set `false` only on a local development database |
| `ENABLE_AI_FEATURES` | Default off. `true` lets student free text and voice reach the AI mentor. Keep off for pilots |
| `NEXT_PUBLIC_ENABLE_AI_MENTOR` | Frontend. Default off. `true` shows the AI mentor sidebar on practice and learn pages |
| `GEMINI_API_KEY` | Only needed for AI features or `QUESTION_SOURCE=AI` |
| `ALLOW_PUBLIC_REGISTRATION` | Default `true` (creates student accounts only). `false` closes public sign-up; create accounts with `npm run create:user` |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API (for example your frontend's URL). Default: `http://localhost:3000` only |
| `TRUST_PROXY_HOPS` | Number of reverse proxies in front of the server (0 to 3). Set `1` on Render or behind nginx, or rate limiting will treat everyone as one user |
| `ENABLE_FORUM` | Default off. The forum shows every logged-in student every post and author name. Set `true` only if that is intended. The frontend link is shown only when `NEXT_PUBLIC_ENABLE_FORUM=true` |
| `NEXT_PUBLIC_SHOW_DEMO_LOGINS` | Frontend. Default off. `true` shows preset demo login buttons on the sign-in and registration pages. Keep off for pilots |
| `ENABLE_SHARED_BOARD` | Default off. The shared whiteboard uses one room for every user, so it stays off for pilots; when on, a login token is still required |
| `API_PREFIX` | Optional URL prefix for every route, for example `api`. `render.yaml` sets `api` because the deployed frontend calls `https://<backend>/api/...`. Locally leave unset and set `NEXT_PUBLIC_API_URL` without `/api` |
| `FRONTEND_URL` | Used as the allowed browser origin when `CORS_ORIGINS` is not set |
| `ENABLE_SWAGGER` | API docs are served at `/docs` outside production; set `true` to serve them in production |
| `STRIPE_WEBHOOK_SECRET` | Billing webhook is disabled unless this is set |

## Add questions
Write items in the format of `backend/content/item-bank/one-step-equations.SAMPLE.json` (the sample is an unreviewed draft), then `npm run import:items -- <file>`. The importer refuses items that are not marked reviewed by a named person.

## Pilot documents
`docs/pilot/`: consent form template, safety protocol, data handling, runbook, success-measures example. `npm run pilot:report` builds the numbers part of a pilot report.

## Working on this repo
Read [`AGENTS.md`](AGENTS.md) (rules for people and AI tools alike), [`docs/MVP_EXIT_CRITERIA.md`](docs/MVP_EXIT_CRITERIA.md) and [`docs/DECISIONS.md`](docs/DECISIONS.md). CI runs type checks, tests, and a claims check that rejects unevidenced statements.
