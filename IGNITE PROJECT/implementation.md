# 20-Hour Implementation Plan (`implementation.md`)

**Goal:** Ship a working, deployed, 4-tab unified research workspace (**ScholarIDE**) with real **Clerk** authentication and **Supabase** database persistence.

---

## Phase 1 (Hours 0 – 2.5): Setup, Clerk Auth, Supabase DB & App Shell
**Objective:** Users can sign in with Clerk, see the 4-tab workspace, and auto-save/load their project from Supabase.
* **Member 2 (Prompt/DB/API):** Create Clerk app, Supabase project (run `supabase/schema.sql`), and Gemini API key. Share `.env.local` values with Member 1.
* **Member 1 (Builder):** Initialize Next.js + Tailwind + `@clerk/nextjs` + `@supabase/supabase-js` + `@google/genai` + `lucide-react`. Clone the 5 skill repos. Build `middleware.ts`, `src/lib/supabaseAdmin.ts`, `src/app/api/project/route.ts` (GET/POST/PATCH), `ProjectContext.tsx`, `Header.tsx` (with Clerk `<UserButton />` + "Load Sample Project"), and `Sidebar.tsx`.
* **Member 3 (QA/Data):** Pick the demo topic and curate 4 real open-access papers.
* **Member 4 (Pitch):** Outline the 6-slide pitch deck.
* **Checkpoint:** Sign in via Clerk → edit topic → refresh page → topic reloads from Supabase.

---

## Phase 2 (Hours 2.5 – 6.5): Module 1 — Gap Scoper (Problem 1)
* **Member 1:** Build `src/lib/openalex.ts`, `/api/search-papers`, `/api/analyze-gap`, and `GapScoper.tsx`. Clicking **"Lock Research Question"** saves directly to Supabase via `ProjectContext`.
* **Member 2:** Finalize and test the Gap Analysis JSON prompt in Google AI Studio.
* **Member 3:** Verify real DOIs open valid papers and locked questions persist in Supabase across reloads.
* **Member 4:** Capture Tab 1 flow and write the Problem 1 → Module 1 narrative.

---

## Phase 3 (Hours 6.5 – 10.5): Module 2 — Literature Synthesis Matrix (Problem 2)
* **Member 1:** Build `/api/extract-matrix` and `SynthesisMatrix.tsx` (import papers from Tab 1 + upload local `.pdf`). Save extracted matrix rows into the `papers` JSONB column in Supabase.
* **Member 2:** Finalize the Matrix Extraction + Cross-Paper Conflict Summary prompt.
* **Member 3:** Test uploading 2 real PDFs and verify zero fabricated sample sizes.
* **Member 4:** Build the architecture diagram (Clerk + Supabase + OpenAlex + Gemini).

---

## Phase 4 (Hours 10.5 – 13.5): Module 3 — Methodology Advisor (Problem 3)
* **Member 1:** Build `/api/recommend-method` and `MethodAdvisor.tsx` (4-question guided wizard). Save result into the `methodology` JSONB column in Supabase.
* **Member 2:** Finalize the Methodology Advisor prompt with small-sample warnings.
* **Member 3:** Test edge cases (N=15 quantitative) and write the 2-paragraph flawed student draft.
* **Member 4:** Draft the 3-minute live demo script.

---

## Phase 5 (Hours 13.5 – 20): Modules 4 & 5 — Draft Coach, Demo Mode & Deploy (Problems 4 & 5)
* **Hours 13.5 – 17 (Build):**
  * **Member 1:** Build `src/lib/citations.ts` (APA/IEEE), `/api/audit-draft`, and `DraftCoach.tsx` (split-screen editor + 1-click verified citation inserter + Research Audit panel).
  * **Member 2:** Finalize the Integrity & Alignment Audit JSON prompt.
* **Hours 17 – 18.5 (Demo Mode & Deploy):**
  * **Member 1 + Member 3:** Wire `src/lib/sampleProject.ts` to the **"Load Sample Project"** button. Deploy to Vercel and add all 5 env vars (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) in Vercel Project Settings.
* **Hours 18.5 – 20 (Code Freeze & Rehearsal):**
  * **CODE FREEZE at Hour 18.5.** Run 3 timed rehearsals of the 3-minute pitch + live demo.
