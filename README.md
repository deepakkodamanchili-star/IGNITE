# IGNITE

# ScholarIDE

**ScholarIDE** is a unified, grounded research workspace for student researchers. It brings literature discovery, gap scoping, synthesis matrices, methodology guidance, integrity-checked drafting, and an interactive Obsidian-style knowledge graph into one Next.js application.

---

## How ScholarIDE Works

ScholarIDE guides a research project through five connected modules:

1. **Gap Scoper (`01`):**
   - Queries **5 free academic APIs in parallel** (`OpenAlex`, `Crossref`, `arXiv`, `Semantic Scholar`, and `PubMed`) via `POST /api/search-papers`.
   - Deduplicates results by DOI, normalized title, and **TF-IDF + Cosine Similarity (`≥ 50%`)**.
   - Sends real abstracts to Gemini (`POST /api/analyze-gap`) to evaluate topic saturation (`Low` / `Moderate` / `High`) and suggest 3 testable research questions.
   - Lets you **Lock a Research Question**, add papers to the **Synthesis Matrix**, or click **Add to Knowledge Graph**.

2. **Synthesis Matrix (`02`):**
   - Compares saved papers and user-added abstracts side by side via `POST /api/extract-matrix`.
   - Extracts `methodology`, `sampleSize`, `keyFinding`, `limitations`, and a cross-paper `conflictSummary` strictly from provided text.

3. **Method Advisor (`03`):**
   - Takes your locked research question, data type, goal, sample size, and tool comfort via `POST /api/recommend-method`.
   - Recommends a valid statistical or qualitative method with rationale, a step-by-step plan, and small-sample pitfalls to avoid.

4. **Draft Coach (`04`):**
   - Split-screen editor with deterministic **APA / IEEE** verified citation insertion (`src/lib/citations.ts`).
   - Runs a dual audit via `POST /api/audit-draft`:
     - Calls your optional **`ML_API_URL`** patchwriting detector (`POST` with `draft_text` and `source_abstracts`).
     - Calls **Gemini** (with automatic fallback across available models in `src/lib/gemini.ts`) for alignment score, citation verification, and academic tone feedback.

5. **Knowledge Graph (`05`):**
   - **Obsidian-style force-directed `<canvas>` graph** (`KnowledgeGraph.tsx`) with draggable nodes, pan/zoom, hover highlighting, and live **Controls** (filters, display, and physics forces).
   - **Knowledge Node mode:** Connects a central **Knowledge Node** hub to academic **Domains**, **Subdomains**, and curated papers from `docs/KNOWLEDGE_BASE.md` (`src/lib/knowledgeBase.ts`). Cross-domain similarity links are computed automatically with TF-IDF cosine similarity.
   - **Topic Search mode:** Builds a live similarity network from any search query across all 5 academic APIs.
   - **`+ Add Paper` (Drag & Drop + Spreadsheet Import):** Accepts URLs/DOIs (auto-fetches Crossref/arXiv metadata), pasted text, `.txt`/`.md`/`.pdf`, or **`.xlsx`/`.xls`/`.csv`/`.xslv`** spreadsheets. Classifies each item with `POST /api/classify-paper` (**TF-IDF Vectorizer + Cosine Similarity Nearest-Centroid Classifier**) and automatically blocks duplicates (`≥ 50%` similarity).

### Auth, Storage & Automatic Fallback
- **Clerk (`@clerk/nextjs` v7 / Core 3):** Protects private API routes (`/api/project`, `/api/analyze-gap`, `/api/extract-matrix`, `/api/recommend-method`, `/api/audit-draft`). Public OpenAlex/multi-provider search and local ML classification work without signing in.
- **Supabase (`public.projects`):** Persists per-user projects server-side via `src/lib/supabaseAdmin.ts` using `SUPABASE_SERVICE_ROLE_KEY`, scoped by Clerk's `.eq("user_id", userId)`.
- **Local Mode Fail-Safe:** If Supabase isn't configured or the user is signed out, the workspace renders immediately and saves to browser `localStorage`.

---

## Setup Guide

### Prerequisites
- **Node.js 20.9+** (required by `@clerk/nextjs` v7)
- Free accounts for **Clerk**, **Supabase**, and **Google AI Studio (Gemini)** *(optional for Local Mode)*

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the project root:

```env
# Clerk (https://dashboard.clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase (https://supabase.com/dashboard -> Project Settings -> API Keys)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_or_secret_key

# Gemini (https://aistudio.google.com)
GEMINI_API_KEY=your_gemini_api_key

# Optional: External Patchwriting ML API
ML_API_URL=https://your-ml-endpoint/predict
```

> **Security note:** Use your Supabase **Secret / `service_role`** key (not the publishable key) for `SUPABASE_SERVICE_ROLE_KEY`, and never commit `.env.local`.

### 3. Set Up the Supabase Database
Open your **Supabase SQL Editor** and run `supabase/schema.sql` once to create the `public.projects` table, index, and `updated_at` trigger.

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). Click **Load Sample Project** in the header to explore all 5 modules immediately.

### 5. Verify & Build
```bash
npm run typecheck
npm run build
npm run start
```

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── project/route.ts          # Clerk-guarded Supabase GET/PATCH
│   │   ├── search-papers/route.ts    # 5-API parallel search + TF-IDF dedup
│   │   ├── analyze-gap/route.ts      # Gemini gap scoping & RQ suggestions
│   │   ├── extract-matrix/route.ts   # Synthesis matrix & conflict summary
│   │   ├── recommend-method/route.ts # Methodology advisor
│   │   ├── audit-draft/route.ts      # Dual ML patchwriting + Gemini audit
│   │   └── classify-paper/route.ts   # TF-IDF domain classifier + dedup
│   ├── sign-in/[[...sign-in]]/
│   ├── sign-up/[[...sign-up]]/
│   ├── layout.tsx
│   └── page.tsx
├── components/                       # Header, Sidebar, Workspace, 5 modules
├── context/ProjectContext.tsx        # State + Supabase/localStorage sync
├── lib/                              # gemini, openalex, deduplicate, knowledgeBase, citations, parseSpreadsheet
├── middleware.ts
└── types/project.ts
supabase/schema.sql
docs/                                 # KNOWLEDGE_BASE.md, PITCH_DECK.md, DEMO_SCRIPT.md, QA_CHECKLIST.md
```
