# ScholarIDE — QA Checklist

End-to-end verification checklist covering auth, persistence, user isolation, Tabs 1–4, and production deploy.

---

## 1. Environment & Auth (Clerk)
- [ ] `.env.local` has valid `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` (no `replace_me` placeholders).
- [ ] Missing keys fallback: app still boots cleanly in **Local Demo** mode (`localStorage`) without crashing or rendering `<UserButton />` outside `<ClerkProvider>`.
- [ ] Sign up with Test Account A via Clerk → confirm session stays active after hard browser refresh (`Ctrl+Shift+R`).
- [ ] Confirm a row for Account A appears in Supabase `public.projects` with matching `user_id`.
- [ ] Unauthenticated API requests to `/api/project`, `/api/analyze-gap`, `/api/extract-matrix`, `/api/recommend-method`, and `/api/audit-draft` return `401` when Clerk keys are configured.

---

## 2. Persistence & User Isolation (Supabase)
- [ ] Edit topic / lock research question as Account A → wait for `Saved to Supabase` status → refresh browser → confirm exact values reload.
- [ ] Sign out of Account A and sign in with Test Account B (different email).
- [ ] Confirm Account A's topic, locked research question, papers, matrix, methodology, and draft are **not** visible to Account B.
- [ ] Confirm `PATCH /api/project` only updates rows scoped by `.eq("user_id", userId)`.

---

## 3. Tab 1 — Gap Scoper
- [ ] Search `AI decision support smallholder agriculture` → real OpenAlex papers appear with accurate authors, years, and clickable `https://doi.org/...` links.
- [ ] Papers show open-access badge/link when `openAccessUrl` is available.
- [ ] Clicking **Add to Matrix** adds the paper to `project.papers` and updates the sidebar badge count; clicking again toggles it off.
- [ ] Clicking **Analyze Research Gap** displays `saturationScore` (`Low` / `Moderate` / `High`), `saturationReason`, and 3 gap-backed suggested questions.
- [ ] Clicking **Lock Research Question** updates the header pill and persists to Supabase (or `localStorage` in local mode).
- [ ] Missing `GEMINI_API_KEY` displays a clear, non-crashing error banner.

---

## 4. Tab 2 — Synthesis Matrix
- [ ] Saved papers from Tab 1 appear immediately in the table.
- [ ] Local paper/abstract form (and `.txt`/`.pdf` picker) allows adding a custom source without breaking the table.
- [ ] Clicking **Extract Matrix & Conflicts** populates `methodology`, `sampleSize`, `keyFinding`, and `limitations` plus a `conflictSummary` callout.
- [ ] Verify **zero hallucinated sample sizes**: if an abstract omits sample size, the cell states it is not reported rather than inventing a number.
- [ ] Refresh browser → verify matrix cells and `conflictSummary` reload intact.
- [ ] Remove action deletes the paper from `project.papers` cleanly.

---

## 5. Tab 3 — Method Advisor
- [ ] Locked Research Question displays at the top (with quick link back to Gap Scoper if empty).
- [ ] Test with `Quantitative`, `Compare groups`, and `N = 18` (`< 30`) → confirm the output warns against blindly assuming normality and recommends a valid test (e.g., Mann-Whitney U / Wilcoxon / non-parametric alternative).
- [ ] Test with `Qualitative` and `Explore themes` → confirm appropriate qualitative method recommendation.
- [ ] Recommended method, rationale, numbered `stepByStepPlan`, and amber **Pitfalls to Avoid** box persist across browser refresh.

---

## 6. Tab 4 — Draft Coach
- [ ] Click **Load Sample Project** → verify flawed 2-paragraph draft loads with:
  1. One off-topic paragraph/sentence (alignment drift).
  2. One sentence closely copied from a sample abstract with 2 words swapped (patchwriting).
  3. One fake citation `(Smith et al., 2024)` not in `project.papers`.
- [ ] Click **Run Research Audit** → verify all 4 coaching cards render:
  - Alignment score (0–100 bar) and drift feedback.
  - Patchwriting flag citing the matching source paper title.
  - Citation issue flagging `(Smith et al., 2024)`.
  - Tone suggestions with `original → improved` and reason.
- [ ] Toggle citation style `APA` / `IEEE` → insert verified citation from dropdown → confirm citation appears in the draft at cursor with zero hallucinated fields.
- [ ] Expand Verified References → verify bibliography matches `project.papers` deterministically.

---

## 7. Production Deployment (Vercel)
- [ ] `npm run build` succeeds locally with zero TypeScript or ESLint errors.
- [ ] All environment variables are set in Vercel project settings (Production & Preview).
- [ ] Open the live Vercel URL in an **Incognito** window.
- [ ] Walk from Clerk sign-in through Tabs 1 → 2 → 3 → 4, refresh mid-flow, and confirm persistence works on the deployed URL.
- [ ] Confirm mobile/narrow-screen layout stacks Tab 4 split-screen cleanly without horizontal overflow.
- [ ] Confirm 90-second backup demo video is recorded and saved locally.
