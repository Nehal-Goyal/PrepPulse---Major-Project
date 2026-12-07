# Prepulse End-to-End Build Plan

You are the lead engineer building PREPULSE end to end. Quality bar: a polished, solid, interactive, responsive product that looks professionally designed, not a prototype.

## === 1. PRODUCT ===
Prepulse (formerly PrepPilot) is a web platform for college students and fresh graduates. It closes the gap between what a resume CLAIMS and what the student can EXPLAIN and PROVE. It is not a job portal or resume builder. Core loop: Claim > Understand > Demonstrate.
Module 1, Resume Knowledge Check: upload a resume, extract skills, projects, internships and certifications, quiz the student on their own claims, show weak areas.
Module 2, Experience and Evidence: log projects, internships, hackathons, certifications and activities with the student's own contribution, skills used, and evidence (links and files). Produce an evidence-backed profile.
Current state: the Phase 0 front end exists (landing, login, signup, still named PrepPilot and styled minimally). Prisma tables already exist in my Supabase Postgres. Two private Supabase Storage buckets exist: resume_evidences (evidence files) and preppilot-files (resumes).

## === 2. HARD RULES ===
- Product name is Prepulse everywhere (UI, titles, README, package name, comments).
- NO LLM or paid AI API at runtime. Everything is rule-based and deterministic: skills dictionary, pattern matching, prewritten question bank, arithmetic scoring. Never label any feature as AI.
- Must run on Vercel: no SQLite, no local disk writes, JavaScript or TypeScript only.
- Secrets only in environment variables. The Supabase service role key is server-only and never has a NEXT_PUBLIC_ name. Keep .env.example complete.
- Every query, route and file access must check that the record belongs to the logged-in user.
- Validate all input with Zod on the server, as well as in forms.
- Pure functions in /lib/parser, /lib/quiz, /lib/scoring with Vitest tests. Data lives in /data JSON files, never hard-coded in components.
- Never present fake data as real. Demo data must be clearly seeded under a demo account.
- Do not add features outside this plan. If unsure, ask.
- Do not break earlier phases. At the end of every phase run the tests and the production build, then commit and push with a clear message.

## === 3. STACK ===
Next.js (App Router) + TypeScript, Tailwind CSS, shadcn/ui, lucide-react, Recharts (lazy loaded), Prisma + Supabase Postgres, Auth.js (credentials, JWT sessions, bcrypt), Supabase Storage with signed URLs, Zod, unpdf, mammoth, Fuse.js, Vitest, Playwright (smoke test). Use the pooled connection string for DATABASE_URL and the direct one as DIRECT_URL. Build command: prisma generate && next build. Bucket names come from env: SUPABASE_EVIDENCE_BUCKET and SUPABASE_RESUME_BUCKET.

## === 4. DESIGN SYSTEM (apply to every screen from Phase 1 onward) ===
STYLE: bright, colourful, playful, friendly, with illustrations. A modern learning app feel: sticker-like cards, big rounded corners, chunky buttons, cheerful empty states. Clear and readable, never cluttered.
TOKENS (Tailwind theme tokens, never hard-code hex in components): ink #1F1B3A (text), cream #FFF8EE (page background) with white cards, violet #6C4DF6 (primary), pink #FF5C93 (accent), sun #FFC83D (accent and warning), mint #1FCB9A (success), sky #38BDF8 (info), danger #EF476F. Meanings: Strong or Evidenced = mint, Developing or Self-described = sun, Weak or None = danger. Use ink text on sun, mint and pink backgrounds. Text contrast at least 4.5:1.
TYPE: Fredoka for headings, Inter for body, via next/font.
SHAPES: rounded-2xl cards, 2px soft borders, small offset shadow for a sticker feel, pill badges, large buttons with hover lift and press feedback.
LOGO: a short heartbeat or pulse line with a small paper-plane motif plus the word Prepulse. Favicon to match.
ILLUSTRATIONS: free, openly licensed SVG (for example unDraw). Check each licence, inline the SVG files in the repo (no remote images), recolour to violet and pink. Use them on the landing hero, auth pages (desktop), every empty state, the quiz result page and the gap dashboard header.
MOTION: gentle hover and press animations, animated progress rings, a confetti burst (canvas-confetti) on a good quiz score, smooth page and list transitions. Respect prefers-reduced-motion.
LAYOUT: left sidebar with coloured icons on desktop, top bar plus bottom navigation on mobile. Content max width with generous spacing.
RESPONSIVE: mobile first. Must work at 375, 768, 1280 and 1920 px with no horizontal page scroll. Tables become stacked cards on mobile. Touch targets at least 44 px.
STATES, on every screen: skeleton loaders while loading, an empty state with illustration and a clear button, an error state with retry, toasts for success and failure, confirm dialogs for destructive actions, loading and disabled buttons while submitting, inline form validation next to the field.
ACCESSIBILITY: labels on all fields, visible focus rings, keyboard navigation, aria labels on icon buttons, colour never the only signal (badges also have text).
COPY: friendly, short, plain language. Auth pages show ONLY the title and the form, no description text (Signup: Create your Prepulse account. Login: Log in to Prepulse).

## === 5. DATA MODEL (Prisma, already migrated) ===
User, Resume, Skill, UserSkill(source RESUME or MANUAL, confidence), Experience(type PROJECT, INTERNSHIP, HACKATHON, CERTIFICATION, EXTRACURRICULAR, OTHER; contribution required), ExperienceSkill, Evidence(kind LINK or FILE), ResumeClaim(claimType SKILL, PROJECT, INTERNSHIP, CERTIFICATION, ACHIEVEMENT; optional skillId and experienceId), Quiz, Question(format MCQ or SELF_RATED), Attempt, Answer. Cascade deletes on user-owned data. Add migrations for any schema change and tell me.

## === 6. PHASE PROTOCOL ===
At the end of EVERY phase: run tests and the production build, commit and push, then reply with: (a) what works, (b) how I test it, step by step, (c) what I must do or prepare before the next phase, (d) limitations I should mention in my report. Then STOP.

## === PHASE 0: FOUNDATION CHECK (small) ===
1. Confirm the app uses my Supabase database through the pooled DATABASE_URL and DIRECT_URL, and that sessions are JWT.
2. Rename PrepPilot to Prepulse everywhere. Make the auth pages title and form only.
3. Route protection: logged-out users go to /login for all app routes.
4. Settings page: Delete my account and data removes the user, all related rows and all their files in both storage buckets.
5. Complete .env.example and README setup steps. Confirm the Vercel build script works.
DONE WHEN: signup, login, logout and delete account work; protected routes redirect; build passes.

## === PHASE 1: DESIGN FOUNDATION + EXPERIENCE AND EVIDENCE ===
1A. Design foundation: implement the full design system. Tokens, fonts, logo and favicon, app shell (sidebar and mobile nav), shared components (PageHeader, EmptyState, StatCard, StatusBadge, ProgressRing, Toast, ConfirmDialog, Skeleton, FileDropzone, SkillChip). Rebuild the landing page: hero with illustration and two buttons, three feature cards, a How it works strip with 3 steps, a sample readiness card, footer. Restyle login and signup (title and form, illustration on desktop). Add 404 and error pages.
1B. /data/skills.json: about 250 popular skills for students (languages, web, data, ML, databases, cloud, DevOps, core CS, tools, soft skills), each { name, category, aliases }. Idempotent seed script.
1C. Experience CRUD at /experiences: card list with type filter and title search; create and edit form with type, title, organisation, start and end dates, description, My contribution (required, first person, minimum 30 characters, with a live character counter), outcome (optional); skills multi-select with search and add new; delete with confirmation.
1D. Evidence: add LINK evidence (label and validated URL) and FILE evidence (PDF, PNG, JPG, max 4 MB, checked on the server) to the private evidence bucket via signed URLs. Drag and drop upload, progress, preview or open, delete (also deletes the file).
1E. Evidence strength as a pure function: None = no evidence and no contribution text; Self-described = contribution but no link or file; Evidenced = at least one link or file; Strong = two or more evidence items of different kinds. Coloured badge with a tooltip that explains the rule. Vitest tests for all levels.
1F. /profile: clean read-only evidence-based profile, experiences grouped by type with skills and evidence badges.
1G. Seed script: a demo user with 5 sample experiences and evidence links.
DONE WHEN: experiences and evidence work end to end, files are private, badges update live, the new design looks consistent on landing, auth, shell, experiences and profile at all four widths, tests and build pass.

## === PHASE 2: RESUME UPLOAD AND PARSING ===
2A. /resume with a drag-and-drop zone, PDF or DOCX up to 4 MB (type and size checked on the server), upload to the resume bucket, staged progress (Uploading, Reading, Finding skills, Done). Resume history list with replace and delete (delete removes the file).
2B. /lib/parser pure functions: extractText (unpdf, mammoth, whitespace normalised, handle two-column layouts as well as possible); detect scanned or image-only PDFs and show a clear message that scanned resumes are not supported; splitSections (case-insensitive headings and many synonyms: Education, Skills, Technical Skills, Projects, Academic Projects, Experience, Internships, Work Experience, Certifications, Courses, Achievements, Awards, Extracurricular, Positions of Responsibility); matchSkills (exact word-boundary match on names and aliases first, then strict Fuse.js fuzzy match; return the section found in and the count); parseProjects and parseExperience (split by bullets, blank lines and date patterns; title, tech skills, description); parseCertifications.
2C. Privacy: redact email addresses and phone numbers from rawText before saving.
2D. Save ResumeClaim rows and UserSkill rows with source RESUME.
2E. Review screen (the most important screen): skill chips grouped by category with a note on where each was found, removable, with an Add skill input; projects, internships and certifications as editable cards; a Confirm button; if little was found, a friendly message and manual add. Each project or internship has Add to my experiences, which prefills the experience form.
2F. Tests with at least 3 realistic text fixtures plus edge cases (no headings, scanned text, multiple columns). Same input must always give the same output.
DONE WHEN: the sample resume extracts sensible items, the review screen is smooth on mobile, tests and build pass. List resume layouts where the parser is likely to fail.

## === PHASE 3: KNOWLEDGE CHECK ===
3A. /data/questions.json: prewritten MCQs for these 20 skills: Python, Java, JavaScript, TypeScript, React, Node.js, SQL, MongoDB, Git, HTML, CSS, DSA, OOP, Machine Learning, Pandas, REST APIs, Docker, Linux, Flask, Django. For each, 8 questions: 4 BASIC and 4 INTERMEDIATE. Each question { id, skill, difficulty, prompt, options (4), correctIndex, explanation (1 or 2 lines), reviewed: false }. Questions must be factually correct, unambiguous, test understanding not trivia, and have one clearly correct option. Seed script. Create /docs/QUESTION_REVIEW.md with counts per skill so I can review.
3B. Quiz setup at /check: scope (whole resume, one skill, one project), difficulty (Basic, Intermediate, Mixed), number of questions (5, 10, 15). Show which claimed skills are covered and mark others as Not covered yet.
3C. /lib/quiz pure functions: buildQuiz (questions from skills the user actually claims, spread across skills, no repeats, option order shuffled); buildProjectPrompts (templates such as Why did you choose {tech} in {project}? and What exactly was your role in {internship}?, as SELF_RATED questions); gradeMcq.
3D. Quiz runner at /check/[quizId]: one question at a time, progress bar, previous and next, keyboard shortcuts (1 to 4 and Enter), progress saved so a refresh does not lose answers, a review step before submit. Self-rated questions use three big buttons: I can explain this (1), Partly (0.5), Not yet (0). Each question shows its source, for example From your skill: React.
3E. Result page: score ring, per-skill bars, every question with your answer, the correct answer and the explanation, confetti for 70 percent or more, and a Retry weak skills button. Save Attempt and Answer rows. Attempt history list.
3F. Report a bad question flag.
3G. Tests for buildQuiz, buildProjectPrompts and gradeMcq.
DONE WHEN: I can take a quiz from my resume skills, see explanations, and view history; tests and build pass.

## === PHASE 4: GAP ANALYSIS AND DASHBOARD ===
4A. /lib/scoring pure functions with tests: skillConfidence (per skill 0 to 100 = (correct MCQ + self-rating points) divided by attempted, times 100; latest 2 attempts weighted 60 percent latest and 40 percent previous; labels Weak below 40, Developing 40 to 69, Strong 70 and above); readinessScore (50 percent average skill confidence + 30 percent share of resume claims that have evidence + 20 percent share of skills with at least one experience, returning the three parts); suggestRetestDate (Weak 2 days, Developing 5, Strong 14).
4B. /gaps: bar chart of confidence by skill, weakest first, coloured by label; score trend line chart; ranked list of weak skills with score, questions attempted, retest date and a Retry this skill button; Retry all weak areas; revision cards showing the explanations of the questions the student missed, grouped by skill (stored text only, nothing generated).
4C. /skills: skill-to-evidence table with columns Skill, Experiences using it, Evidence count, Quiz confidence, Status (Claimed only, Has experience, Evidenced, Evidenced and strong). Sortable and filterable; stacked cards on mobile.
4D. Claim matching: a pure function that matches resume claims to experiences (skill overlap plus Fuse.js title similarity) with tests. Unmatched claims appear as Claimed but not documented with an Add experience button that prefills the form.
4E. /dashboard: friendly greeting, readiness ring with the three parts and a How is this calculated? drawer, stat cards, weakest 3 skills, recent attempts, rule-based Next best actions (for example Add evidence to 2 resume claims), and an onboarding checklist for new users (upload resume, review it, take a quiz, add an experience, add evidence).
DONE WHEN: after two quizzes every number can be checked by hand against the formulas, retry buttons start the right quiz, and all screens match the design system at all four widths.

## === PHASE 5: FINAL TOUCH-UP AND REVIEW (no new features) ===
5A. Design QA: audit every page against the design system, list inconsistencies, fix them all. Consistent spacing, tokens, fonts, icons, illustrations and copy.
5B. Responsive QA at 375, 768, 1280 and 1920 px: no horizontal scroll, readable text, usable tables, thumb-friendly buttons.
5C. Interaction QA: every button and link has hover, focus, loading and disabled states; every form has clear validation; toasts and confirm dialogs are consistent; 404 and 500 pages; friendly handling of network errors; full keyboard navigation.
5D. Accessibility: run Lighthouse and fix to 90 or above. Performance: Lighthouse performance 90 or above on the landing page; lazy load charts; no oversized assets.
5E. Security review: ownership checks on every route and file access, rate limits on auth and upload, password rules, security headers, no secrets in the client bundle, npm audit with fixes where safe.
5F. Tests: all Vitest tests pass; add a Playwright smoke test (sign up, add an experience, upload the sample resume, take a quiz, view the gap page). Create /docs/TESTING.md with 15 or more manual test cases (ID, module, input, expected result, empty Actual and Status columns).
5G. Demo data: a polished seed that creates a demo account with a realistic profile, a parsed resume, several experiences with evidence and two quiz attempts of different quality, plus a one-line reset command.
5H. Evaluation tool: scripts/eval-parser that takes a folder of resumes and a labels.json of true skills, runs the real parser, and writes a CSV with TP, FP, FN, precision, recall and F1 per resume and the average.
5I. Docs generated from the REAL code: README (setup, env, scripts), /docs/ARCHITECTURE.md (folders, routes, API endpoints, schema, modules, and every formula as implemented), /docs/LIMITATIONS.md (real limitations found), /docs/SCREENS.md (the 15 screens with URLs for screenshots).
5J. Final production deploy on Vercel with an env variable checklist, then verify signup, login, upload and a quiz on the live URL.
5K. Final review report: what was built versus this plan, known issues, and any deviation from the plan, so my report matches reality.
DONE WHEN: the live site is stable, polished and consistent, all tests pass, and the docs match the code.
