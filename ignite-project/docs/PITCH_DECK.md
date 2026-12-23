# ScholarIDE — Pitch Deck & Judge Cheat Sheet

Sharp, plain-spoken 6-slide outline for the IGNITE Hackathon.

---

## Slide 1: Title
**ScholarIDE**  
The guided workspace for student researchers.

*One place to go from a vague topic to a defended, properly cited draft—without bouncing across six tabs or letting an AI write the paper for you.*

---

## Slide 2: The Problem
Students don't fail research because they can't write. They stall on five unglamorous bottlenecks:

1. **Blank-page scoping** — Picking a research question that is too broad or already over-studied.
2. **Literature sprawl** — Reading PDFs in folders and losing track of which paper disagreed with which.
3. **Methodology guesswork** — Choosing a statistical test (or qualitative method) that doesn't match the sample size or data type.
4. **Accidental patchwriting** — Paraphrasing a source abstract too closely without realizing it.
5. **Broken citations** — Dropping in placeholder or hallucinated references that aren't in the reading list.

---

## Slide 3: Why Existing Tools Fail
- **Fragmentation:** Search happens in Google Scholar, reading in Zotero, notes in Notion, stats in Excel, and drafting in Word. Context dies at every copy-paste.
- **Hallucination & over-automation:** Generic chat tools invent DOIs, fabricate sample sizes, and gladly rewrite paragraphs until the student can no longer defend their own work.

---

## Slide 4: The Solution
One persistent workspace (Clerk auth + Supabase Postgres) with four grounded modules:

1. **Gap Scoper** — Searches real OpenAlex papers, estimates topic saturation, and locks a defensible research question.
2. **Synthesis Matrix** — Extracts methodology, sample size, key findings, and limitations from real abstracts, highlighting contradictions across papers.
3. **Method Advisor** — Matches the locked question, data type, sample size, and tool comfort to a valid method and flags common pitfalls.
4. **Draft Coach** — Audits a student's own draft for alignment drift, patchwriting against saved abstracts, unverified citations, and tone—then inserts verified APA/IEEE citations.

---

## Slide 5: Live Demo (2 Minutes)
1. **Tab 1 — Gap Scoper:** Search a topic → pull real OpenAlex papers → lock a research question (persists to Supabase).
2. **Tab 2 — Synthesis Matrix:** Compare 4 real papers → spot where findings conflict.
3. **Tab 3 — Method Advisor:** Run `N = 18` quantitative input → see the non-parametric warning against assuming normality.
4. **Tab 4 — Draft Coach:** Run Research Audit on the flawed student draft → catch alignment drift, patchwriting, and `(Smith et al., 2024)` live → insert a verified APA citation from the saved library.

---

## Slide 6: Architecture & Academic Integrity

```mermaid
flowchart LR
    U[Student Browser] --> C[Clerk Auth]
    C --> N[Next.js Workspace & API Routes]
    N <--> S[(Supabase Postgres\npublic.projects)]
    N --> O[OpenAlex API\nReal OA Papers]
    N --> G[Gemini 2.5 Flash\nStrict JSON Schemas]
```

**Why judges can trust it:**
- **Real user isolation:** Clerk authenticates every request; server routes scope every Supabase query with `.eq("user_id", userId)`.
- **No fabricated papers:** Literature search comes straight from OpenAlex with real DOIs and open-access links.
- **Deterministic citations:** APA and IEEE citations are formatted in TypeScript (`src/lib/citations.ts`), never hallucinated by an LLM.
- **Coach, not ghostwriter:** Draft Coach flags issues and teaches fixes; it refuses to invent missing data or rewrite the thesis from scratch.

---

## Judge Q&A Cheat Sheet

**Q: "How do you handle paywalled papers?"**  
A: We search legal open-access metadata via OpenAlex (`has_abstract:true`, linking `open_access.oa_url` / PDF links). Students can also paste or upload text from PDFs they legally accessed through their university library.

**Q: "Isn't this just another AI essay writer?"**  
A: No. There is no "write my paper" button. The app locks the student's question, compares real papers, recommends a defensible method, and audits *their* draft for drift, close paraphrasing, and fake citations.

**Q: "How do you stop the LLM from hallucinating citations?"**  
A: Two guardrails. First, citations are only pulled from `project.papers` and formatted deterministically in TypeScript. Second, Draft Coach checks every in-text citation against the saved paper list and flags anything missing—like `(Smith et al., 2024)`.

**Q: "Is user data isolated?"**  
A: Yes. Clerk handles authentication, and every `/api/project` route verifies `userId` on the server via `auth()` before reading or updating Supabase rows filtered by `.eq("user_id", userId)`. When Clerk/Supabase keys aren't configured locally, the workspace safely degrades to browser `localStorage` so reviewers can still explore the app.

**Q: "What happens if an abstract is missing a sample size or limitation?"**  
A: The extraction prompt forbids guessing. It records what the abstract states and flags missing details instead of inventing numbers.

**Q: "Why OpenAlex instead of scraping Google Scholar?"**  
A: Google Scholar has no official public API and blocks scraping. OpenAlex is free, legal, open-access, and returns structured metadata (DOIs, authors, years, inverted-index abstracts, and OA links).
