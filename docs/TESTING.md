# Manual Testing Checklist (`PrepPulse`)

| ID | Module | Input / Action | Expected Result | Actual | Status |
| --- | --- | --- | --- | --- | --- |
| TC-01 | Auth & Routing | Visit `/dashboard` while logged out | Redirects to `/login?callbackUrl=...` | | |
| TC-02 | Signup Validation | Enter weak password (`password123`) on `/signup` | Live checklist highlights unmet rules; `Create account` stays disabled | | |
| TC-03 | Duplicate Email | Submit `/signup` with already-registered email (`demo@prepulse.dev`) | Displays `Email is already registered` alert (`409`) | | |
| TC-04 | Strong Signup & Login | Sign up with valid email & strong password, log out, log back in | Redirects to `/dashboard` and shows user's name | | |
| TC-05 | Invalid Login | Submit wrong password on `/login` | Displays neutral message `Invalid email or password.` | | |
| TC-06 | Experience CRUD | Create experience with contribution `< 30` chars, then `>= 30` chars | Short contribution blocked by Zod; valid experience saved and listed | | |
| TC-07 | Evidence Links & Strength | Add 1 LINK to a `Self-described` experience | Badge updates from `Self-described` (amber) to `Evidenced` (green) | | |
| TC-08 | Private File Upload | Upload a PDF/PNG/JPG `<= 4 MB` to an experience | Badge updates to `Strong` (green + star); **Open file** uses a signed URL | | |
| TC-09 | Evidence Deletion | Delete uploaded file evidence from an experience | Evidence removed from UI, DB, and Supabase `resume_evidences` bucket | | |
| TC-10 | Cross-User Isolation | User B requests `/api/evidence/<userA_id>/signed-url` | Returns `404` / `401`; User B cannot access User A's data | | |
| TC-11 | Resume Upload & Parse | Upload `sample/sample-resume.pdf` on `/resume` | Extracts skills grouped by category, projects, internship, certifications; redacts email/phone in `rawText` | | |
| TC-12 | Scanned PDF Guard | Upload an image-only PDF with `< 40` chars of text | Rejected (`422`) with clear message that scanned PDFs are not supported | | |
| TC-13 | Review & Promote | Edit a project on `/resume`, click **Confirm & Save**, then **Add to my experiences** | Skills saved to `UserSkill`; `/experiences` opens pre-filled from claim | | |
| TC-14 | Knowledge Check Quiz | Start a 5-question quiz on `/check`, answer via `1–4` & `Enter`, refresh mid-quiz | Draft answers persist across refresh; submit saves `Attempt` & `Answer` rows | | |
| TC-15 | Gap Analysis & Retry | Complete 2 quizzes, open `/gaps` and `/skills` | `/gaps` shows confidence bar chart, trend line, retest dates, missed explanations; **Retry** starts targeted quiz | | |
| TC-16 | Account & Storage Delete | Click **Delete my account and data** on `/settings` and confirm | Deletes `User`, cascading DB rows, and files in both storage buckets; logs out | | |
