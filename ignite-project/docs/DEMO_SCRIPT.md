# ScholarIDE — 3-Minute Live Demo Script

Keep energy steady, speak in plain language, and avoid clicking while reading. Load the sample project **only** as a backup or after showing Tab 1 search live (if Wi-Fi is shaky, load sample immediately and narrate).

---

## 0:00–0:30 — The Hook & Problem
**Screen:** ScholarIDE landing view (Tab 1: Gap Scoper, signed in via Clerk or Local Demo mode).

> "Every student who starts a research paper runs into the same five problems: picking a question that isn't already over-studied, tracking papers that contradict each other, guessing the right statistical test, accidentally paraphrasing too closely, and losing track of citations. Right now, students juggle six browser tabs to solve that—and when they ask a generic chatbot for help, it invents DOIs. ScholarIDE puts all four research stages into one grounded workspace."

---

## 0:30–1:00 — Tab 1: Gap Scoper
**Actions:**
1. Type `AI decision support smallholder agriculture` in the search bar and click **Search**.
2. Point briefly at a returned OpenAlex paper card (real authors, year, clickable DOI, OA badge).
3. Click **Analyze Research Gap** (or switch to the pre-loaded sample project if API latency is slow).
4. Click **Lock Research Question** on one suggested question.

> "Here we're pulling real open-access papers straight from OpenAlex—no hallucinated titles, real DOIs. The Gap Scoper scores topic saturation and proposes three gap-backed questions. I'll lock one—and you can see it persist across the workspace and save straight to Supabase."

---

## 1:00–1:30 — Tabs 2 & 3: Synthesis Matrix & Method Advisor
**Actions:**
1. Click **Synthesis Matrix** in the sidebar.
2. Point to the **Conflict Summary** callout and the 4 rows (`Methodology`, `Sample Size`, `Key Finding`, `Limitations`).
3. Click **Method Advisor** in the sidebar.
4. Select `Quantitative`, `Compare groups`, sample size `< 30` (or enter `N = 18`), and click **Recommend Methodology** (or show the loaded plan).

> "In Synthesis Matrix, we turn those saved abstracts into a side-by-side table and call out where studies actually disagree—say, accuracy gains in pilots versus adoption barriers on real farms. Then in Method Advisor, notice it remembers our locked question. For a small sample of 18 farmers, it warns us not to blindly assume normality and points to a defensible non-parametric test instead."

---

## 1:30–2:30 — Tab 4: Draft Coach (The Climax)
**Actions:**
1. Click **Draft Coach** in the sidebar.
2. Point at the intentionally flawed 2-paragraph student draft on the left (mention: one off-topic tangent, one sentence lifted too closely from a paper abstract, and `(Smith et al., 2024)`).
3. Click **Run Research Audit**.
4. Walk through the 4 coaching cards on the right:
   - **Alignment Score & Feedback** — catches the off-topic drift.
   - **Patchwriting Flags** — highlights the close paraphrase and names the exact source paper.
   - **Citation Issues** — catches `(Smith et al., 2024)` because it isn't in `project.papers`.
   - **Academic Tone Suggestions** — shows a concrete before/after polish.
5. Click **Insert Verified Citation**, pick one of the real papers from the dropdown, and insert its APA in-text citation into the draft.

> "Now the student writes their own draft. Notice it has three classic mistakes: a drift paragraph about cryptocurrency, a sentence copied from a real abstract with two words swapped, and a fake citation—Smith et al., 2024. One audit catches all three, explains why, and refuses to ghostwrite. When I'm ready to fix the citation, I insert a verified APA reference straight from my saved library—formatted deterministically in code."

---

## 2:30–3:00 — Close & Transition to Q&A
**Screen:** Stay on Draft Coach showing the audit results and verified citation.

> "Under the hood, every user's workspace is isolated by Clerk auth and persisted in Supabase Postgres, grounded in OpenAlex metadata and strict JSON schemas. No fake DOIs, no ghostwriting—just a workspace that helps students do real research. Happy to take questions."

---

## Rehearsal Notes
- Run **3 timed rehearsals** after code freeze.
- Keep a **90-second backup screen recording** of the deployed Vercel app ready in case conference Wi-Fi drops.
- Pre-populate `.env.local` (and Vercel env vars) for `GEMINI_API_KEY`, Clerk, and Supabase at least 1 hour before presenting.
