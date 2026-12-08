# SpendWise — PROGRESS

## Phase 1 (Foundation) — files written, NOT yet tested against a real Supabase project
Done: schema.sql, policies.sql (RLS), config/supabase/auth JS, signup, login, forgot/reset password, protected dashboard shell, base CSS (light/dark vars).
Not done: landing page, onboarding, transactions CRUD, analytics, budget, savings, settings, about, docs, deployment.
Database setup: not run yet. Deployment: not done.
Known gaps: reset-password does not yet verify a recovery session; dashboard numbers are placeholders (0.00).

## Next steps
1. Create Supabase project, run supabase/schema.sql then supabase/policies.sql.
2. Paste URL + anon key into js/config.js.
3. Test signup/login locally, then Phase 2: transactions.html + js/transactions.js.

## Continuation prompt
"I'm building SpendWise (HTML/CSS/vanilla JS + Supabase + Vercel). Phase 1 is in the repo (see PROGRESS.md). Continue with Phase 2: transactions CRUD, dashboard totals, search/filter. Don't rewrite finished files."
