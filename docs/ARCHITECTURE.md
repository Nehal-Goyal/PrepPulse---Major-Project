# PrepPulse Architecture

## Overview
PrepPulse is a deterministic, rule-based career-readiness platform built with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, Supabase PostgreSQL, Auth.js (Credentials + JWT), and private Supabase Storage buckets. Zero LLMs or external AI APIs are used at runtime.

## Folder Structure
- `data/`: Static JSON datasets (`skills.json`, `questions.json`, `common-passwords.json`).
- `prisma/`: `schema.prisma`, PostgreSQL migrations (`migrations/0001_init`), and idempotent `seed.ts`.
- `sample/`: `sample-resume.pdf` for demos and smoke tests.
- `scripts/`: `eval-parser.ts` and `eval-data/labels.json` for parser precision/recall/F1 evaluation.
- `src/app/`: App Router pages (public `/`, `/about`, `/contact`, `/privacy`, `/login`, `/signup`; protected `(app)/*`; API routes `api/*`).
- `src/components/`: UI primitives (`ui/`), layouts (`layout/`), and feature clients (`experiences/`, `resume/`, `check/`, `gaps/`, `skills/`, `dashboard/`, `profile/`).
- `src/lib/`:
  - `auth.ts`, `auth.config.ts`, `auth/password.ts`: Auth.js v5 JWT sessions + shared password validation.
  - `prisma.ts`, `supabase.ts`, `rate-limit.ts`, `site.ts`: DB singleton, server-only Supabase Storage helpers, rate limiter, site config.
  - `parser/`: `extract-text.ts`, `redact.ts`, `split-sections.ts`, `match-skills.ts`, `parse-items.ts`, `index.ts`.
  - `quiz/`: `index.ts`, `types.ts`.
  - `scoring/`: `evidence-strength.ts`, `confidence.ts`, `claim-matching.ts`, `user-analytics.ts`.
- `tests/`: Vitest unit tests (`evidence-strength`, `password`, `parser`, `quiz`, `scoring`) and Playwright smoke test (`tests/e2e/smoke.spec.ts`).

## Routes & API Endpoints

### Public Pages
- `/` — Landing page with interactive 3-tab preview
- `/about`, `/contact`, `/privacy` — Static informational pages
- `/login`, `/signup` — Auth.js credentials login and validated signup

### Protected App Pages (redirect to `/login` when unauthenticated)
- `/dashboard` — Readiness ring, stats, weakest 3 skills, recent attempts, next actions, checklist, unmatched claims
- `/resume` — Drag-and-drop resume upload, history, and claim review screen
- `/experiences` — CRUD for projects/internships/hackathons/certifications/activities + link & file evidence
- `/skills` — Sortable/filterable Skill-to-Evidence map
- `/check`, `/check/[quizId]`, `/check/[quizId]/result` — Quiz setup, runner, and result review
- `/gaps` — Skill confidence bar chart, score trend chart, weak-skill retries, missed-question revision notes
- `/profile` — Read-only evidence-backed student profile
- `/settings` — Account & storage deletion

### API Endpoints
- `POST /api/signup`, `GET|POST /api/auth/[...nextauth]`
- `DELETE /api/account` — Deletes user files in both Supabase Storage buckets and cascades DB deletion
- `GET|POST /api/skills`
- `GET|POST /api/experiences`, `PATCH|DELETE /api/experiences/[id]`
- `POST /api/experiences/[id]/evidence`, `DELETE /api/evidence/[id]`, `GET /api/evidence/[id]/signed-url`
- `GET|POST /api/resumes`, `DELETE /api/resumes/[id]`, `GET /api/resumes/[id]/signed-url`, `PATCH /api/resumes/[id]/claims`
- `GET|POST /api/quizzes`, `POST /api/quizzes/[id]/submit`, `POST /api/questions/[id]/flag`

## Scoring Formulas (as Implemented)
1. **Evidence Strength** (`src/lib/scoring/evidence-strength.ts`):
   - `Strong`: ≥ 1 `LINK` and ≥ 1 `FILE`
   - `Evidenced`: ≥ 1 `LINK` or `FILE` (single kind)
   - `Self-described`: non-empty contribution text, 0 evidence items
   - `None`: empty contribution text, 0 evidence items
2. **Skill Confidence** (`src/lib/scoring/confidence.ts`):
   - Per attempt: `(pointsEarned / attemptedCount) * 100`
   - Latest 2 attempts weighted: `0.60 * latest + 0.40 * previous` (or `1.0 * latest` if 1 attempt)
   - Labels: `Weak` (`< 40`), `Developing` (`40–69`), `Strong` (`>= 70`)
3. **Readiness Score** (`src/lib/scoring/confidence.ts`):
   - `0.50 * avgSkillConfidence + 0.30 * evidencedResumeClaimsPct + 0.20 * skillsWithExperiencePct`
4. **Retest Schedule** (`src/lib/scoring/confidence.ts`):
   - `Weak`: `+2` days · `Developing`: `+5` days · `Strong`: `+14` days
