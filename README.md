# PrepPulse

PrepPulse closes the gap between what a resume **claims** and what a student can **explain and prove**—using deterministic, rule-based parsing and scoring with zero runtime LLM/AI APIs.

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS, shadcn/ui-style components, `lucide-react`
- **Database:** PostgreSQL (Supabase) with Prisma ORM
- **Auth:** Auth.js (`next-auth` v5) Credentials provider + JWT sessions + `bcryptjs`
- **Storage:** Supabase Storage (private bucket, server-only `SUPABASE_SERVICE_ROLE_KEY`)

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
   - `SUPABASE_EVIDENCE_BUCKET` — Private bucket for evidence files (e.g., `resume_evidences`)
   - `SUPABASE_RESUME_BUCKET` — Private bucket for resume uploads (e.g., `preppilot-files`)

3. **Run the Prisma migration on Supabase**

   ```bash
   npx prisma migrate deploy
   ```

   *(Or `npx prisma migrate dev` during development if you want Prisma to create/apply migrations against your dev database.)*

4. **Seed skills and demo data (safe to run multiple times)**

   ```bash
   npx prisma db seed
   ```

   This loads ~200 student skills from `data/skills.json` into the `Skill` table and creates a demo account (`demo@prepulse.dev` / `Demo@1234`) with 5 sample experiences.

5. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in Vercel.
3. Add all environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables** (set `AUTH_URL` to your `https://<project>.vercel.app` domain).
4. **Build Command:** `npm run build` (runs `prisma generate && next build`; `postinstall` also runs `prisma generate`).
5. **Run migrations:** Before or after your first deploy, run `npx prisma migrate deploy` locally with `DATABASE_URL` and `DIRECT_URL` pointing to your Supabase project.
