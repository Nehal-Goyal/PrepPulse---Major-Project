# PrepPulse

PrepPulse closes the gap between what a resume **claims** and what a student can **explain and prove**—using deterministic, rule-based parsing and scoring with zero runtime LLM/AI APIs.

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS, shadcn/ui-style components, `lucide-react`, Recharts
- **Database:** PostgreSQL (Supabase) with Prisma ORM
- **Auth:** Auth.js (`next-auth` v5) Credentials provider + JWT sessions + `bcryptjs`
- **Parsing & Matching:** `unpdf`, `mammoth`, `fuse.js`
- **Storage:** Private Supabase Storage buckets (`SUPABASE_EVIDENCE_BUCKET`, `SUPABASE_RESUME_BUCKET`) via server-only signed URLs
- **Testing:** Vitest (unit tests) + Playwright (E2E smoke test)

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your values:

   ```bash
   cp .env.example .env
   ```

   Required variables:
   - `DATABASE_URL` — Supabase **pooled** connection string (port `6543`, `?pgbouncer=true`)
   - `DIRECT_URL` — Supabase **direct** connection string (port `5432`, used for Prisma migrations)
   - `AUTH_SECRET` — Random 32+ character secret (`npx auth secret`)
   - `AUTH_URL` — `http://localhost:3000` locally, or your Vercel URL in production
   - `SUPABASE_URL` — Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase service role key (never prefix with `NEXT_PUBLIC_`)
   - `SUPABASE_EVIDENCE_BUCKET` — Private bucket for evidence files (`resume_evidences`)
   - `SUPABASE_RESUME_BUCKET` — Private bucket for resume uploads (`preppilot-files`)

3. **Run the Prisma migration on Supabase**

   ```bash
   npx prisma migrate deploy
   ```

4. **Seed skills and demo data (idempotent — safe to re-run anytime to reset demo data)**

   ```bash
   npm run seed
   ```

   This loads ~200 student skills from `data/skills.json` and seeds `demo@prepulse.dev` / `Demo@1234` with 5 experiences, 1 confirmed resume, and 2 quiz attempts.

5. **Start the development server**

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start local dev server
- `npm run build` — Run `prisma generate && next build`
- `npm run lint` — Run ESLint
- `npm test` — Run all Vitest unit tests
- `npm run test:e2e` — Run Playwright smoke test (against `http://localhost:3000`)
- `npm run seed` — Seed/reset demo data idempotently
- `npm run eval:parser` — Evaluate parser precision/recall/F1 and output `scripts/eval-results.csv`

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/TESTING.md](docs/TESTING.md)
- [docs/LIMITATIONS.md](docs/LIMITATIONS.md)
- [docs/SCREENS.md](docs/SCREENS.md)
- [docs/QUESTION_REVIEW.md](docs/QUESTION_REVIEW.md)
