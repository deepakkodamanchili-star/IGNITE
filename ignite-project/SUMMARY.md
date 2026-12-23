# ScholarIDE — Complete Project Summary

> A unified, grounded AI research workspace for student researchers — built for the IGNITE Hackathon.

**Repository:** https://github.com/deepakkodamanchili-star/IGNITE (app directory: `ignite-project/`)
**Local App Path:** `d:\ignite hackathon\scholaride`
**Live Stack:** Next.js 15 + React 19 + TypeScript + Clerk (Core 3) + Supabase Postgres + Gemini API + BGE Neural Embeddings + TF-IDF Engine + 5 Free Academic APIs.

---

## 1. Problem Statement & Core Goal

Students and researchers spend substantial time reading papers across fragmented tools to compare methodologies, datasets, and findings — and to identify promising, underrepresented research directions without hallucinating citations or overclaiming discoveries.

**ScholarIDE** unifies the entire research workflow into a single persistent, grounded 5-module workspace.

---

## 2. Requirements Coverage (8 / 8)

| # | Requirement | How ScholarIDE Solves It |
| :---: | :--- | :--- |
| **01** | Accept multiple research papers in PDF format | Server-side multi-PDF extraction via `POST /api/parse-pdf` (`pdf-parse`, `50mb` body limit in local dev), automatic section excerpting (abstract, methods, results, conclusion), and deduplication. |
| **02** | Extract abstracts, methodologies, results & conclusions | `POST /api/extract-matrix` extracts `methodology`, `datasets`, `sampleSize`, `keyFinding`, `conclusions`, `limitations`, and verbatim `supportingPassages` strictly from supplied text. |
| **03** | Identify semantic similarities & differences across papers | Neural embeddings (`BAAI/bge-base-en-v1.5`, 768-dim) via `embedding_api.py`, TF-IDF + cosine similarity graph linking/deduplication, and cross-paper `conflictSummary` extraction. |
| **04** | Generate comparative tables & evidence-linked summaries | **Synthesis Matrix** table with color-coded columns (`Paper`, `Methodology`, `Datasets`, `Sample Size`, `Key Finding`, `Conclusions`, `Limitations`), source badges, and clickable DOI/open-access links. |
| **05** | Identify potentially underrepresented areas from supplied papers only | `GAP_SCOPER_PROMPT` restricts Gemini strictly to the supplied collection (search results, matrix papers, or Knowledge Base domains). |
| **06** | Never claim gaps are scientifically validated discoveries | Enforced in both prompt rules and an explicit amber disclaimer badge on every suggested gap card. |
| **07** | Pick any 2 papers side-by-side with supporting passages | **`Compare 2 Papers`** panel in **Synthesis Matrix** compares Abstract, Methodology, Datasets, Sample Size, Key Finding, Conclusions, Limitations, and quoted **Supporting Passages**. |
| **08** | State paper count & collection limits next to every gap | Every candidate gap card displays **`Based on N analysed papers · Not a scientifically validated discovery`** plus `collectionLimits`. |

---

## 3. Architecture Overview

```mermaid
flowchart LR
  User["Browser UI (Next.js App Router)"] --> Clerk["Clerk Auth (Core 3)"]
  User --> Local["localStorage Fail-Safe"]
  User --> API["Next.js Server API Routes"]
  API --> Supabase["Supabase Postgres (user_id scoped)"]
  API --> Search["5 Academic APIs (parallel)"]
  API --> Gemini["Gemini JSON + Model Fallback"]
  API --> PatchML["External Patchwriting ML API"]
  API --> BGE["BGE Neural Embeddings API (768-dim)"]
  API --> TFIDF["Built-in TF-IDF Engine (Dedup + Fallback)"]
  API --> PDF["pdf-parse (Multi-PDF Extractor)"]
```

**Security principle:** The browser never exposes API keys or talks directly to Supabase. All DB queries and AI calls run inside Next.js API routes, scoped by Clerk's `await auth()`.

---

## 4. The 5 Workspace Modules

1. **`01` Gap Scoper (`src/components/GapScoper.tsx`)**
   - Parallel search across **5 free academic APIs**: `OpenAlex`, `Crossref`, `arXiv`, `Semantic Scholar`, and `PubMed`.
   - **`Load KB Resources`** option to scope gaps directly from any Knowledge Base domain (plus custom saved graph additions).
   - Evaluates topic saturation (`Low` / `Moderate` / `High`) and proposes 3 focused research questions with explicit non-validated disclaimers, `papersAnalyzed` count, and `collectionLimits`.
   - One-click **Lock Research Question**, **Add to Matrix**, and **Add to Knowledge Graph** buttons.

2. **`02` Synthesis Matrix (`src/components/SynthesisMatrix.tsx`)**
   - Color-coded comparative table for light & dark mode: `Paper`, `Methodology`, `Datasets`, `Sample Size`, `Key Finding`, `Conclusions`, `Limitations`.
   - Multi-PDF upload (`multiple` files via `/api/parse-pdf`), `.txt`/`.md` loading, and manual abstract paste.
   - **`Compare 2 Papers`** side-by-side comparison view with verbatim quoted **Supporting Passages**.

3. **`03` Method Advisor (`src/components/MethodAdvisor.tsx`)**
   - Guided 4-question selector: **Data Type**, **Research Goal**, **Sample Size**, and **Tool Comfort** (tailors recommendations to Excel, SPSS, R/Python, or qualitative coding).
   - Outputs recommended method, rationale, step-by-step plan, and small-sample pitfalls to avoid.

4. **`04` Draft Coach (`src/components/DraftCoach.tsx`)**
   - Split-screen editor with deterministic **APA / IEEE** verified citation insertion (`src/lib/citations.ts`).
   - Dual audit via `POST /api/audit-draft`:
     - External **Patchwriting ML API** (`ML_API_URL` `/predict`).
     - **Gemini** alignment score, citation verification, and academic tone coaching.

5. **`05` Knowledge Graph (`src/components/KnowledgeGraph.tsx`)**
   - **Obsidian-style 60fps HTML5 `<canvas>` force-directed graph** with draggable nodes, pan/zoom, hover dimming, dashed cross-domain similarity links, and floating **Controls** panel (`Filters`, `Display`, `Forces`).
   - **Knowledge Node mode:** Central hub connected to **11 domains**, **36 subdomains**, and **89+ curated paper links** extracted from `docs/KNOWLEDGE_BASE.md` (including the Brain Tumor MRI & Human Brain Development spreadsheets).
   - **Topic Search mode:** Builds a live similarity network from any search query across all 5 APIs.
   - **`+ Add Paper` (Drag & Drop + Spreadsheet Import):** Accepts URLs/DOIs (auto-fetches Crossref/arXiv metadata), pasted text, `.txt`/`.md`/`.pdf`, and `.xlsx`/`.csv`/`.xslv` spreadsheets (`read-excel-file/browser`). Classifies using **`BAAI/bge-base-en-v1.5`** (with automatic TF-IDF fallback) and blocks duplicates (`≥ 50%` similarity).

---

## 5. API Routes (`src/app/api/`)

| Route | Method | Auth | Purpose |
| :--- | :---: | :---: | :--- |
| `/api/project` | `GET`, `PATCH` | Clerk `auth()` | Load/save `ProjectState` in Supabase `public.projects` scoped by `user_id` |
| `/api/search-papers` | `POST` | Public | Query 5 academic APIs in parallel + deduplicate (DOI, title, TF-IDF `≥ 50%`) |
| `/api/analyze-gap` | `POST` | Clerk `auth()` | Gemini JSON gap analysis with `papersAnalyzed` & `collectionLimits` |
| `/api/extract-matrix` | `POST` | Clerk `auth()` | Extract methodology, datasets, sample size, findings, conclusions, limitations & passages |
| `/api/recommend-method` | `POST` | Clerk `auth()` | Recommend valid methodology + pitfalls tailored to Tool Comfort |
| `/api/audit-draft` | `POST` | Clerk `auth()` | Parallel external patchwriting ML check + Gemini integrity/alignment audit |
| `/api/classify-paper` | `POST` | Public | Classify & link paper to domain/subdomain (BGE embeddings or TF-IDF fallback) + `409` dedup |
| `/api/parse-pdf` | `POST` | Public | Multi-PDF server text extraction (`pdf-parse`) + section excerpting + dedup |
| `/api/embeddings` | `GET`, `POST` | Public | Proxy health check & embeddings request to `EMBEDDINGS_API_URL` |

---

## 6. Tech Stack & Key Rationale

| Layer | Choice | Why Not Alternatives |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) + TypeScript | Unified UI + secure server API routes; avoids separate backend/CORS overhead |
| **Auth** | Clerk (`@clerk/nextjs` v7 / Core 3) | Drop-in auth + server `await auth()`; faster & safer than custom JWTs |
| **Database** | Supabase Postgres (`JSONB`) + `localStorage` fail-safe | Flexible schema matching `ProjectState`, strict server-side `user_id` isolation, offline demo safety |
| **LLM** | Gemini API (`gemini-3.5-flash-lite` → `3.8-flash` fallback) | Free tier, strict JSON mode, automatic fallback on `404`/`429`/`503`, injects `skills.md` + `agents.md` |
| **Embeddings / ML** | `BAAI/bge-base-en-v1.5` (FastAPI) + TF-IDF TS fallback | Semantic matching when Python server is up; instant zero-cost explainable fallback when offline |
| **Literature APIs** | OpenAlex + Crossref + arXiv + Semantic Scholar + PubMed | Free, no API keys, survives individual `429` rate limits |
| **Parsing** | `pdf-parse@1.1.1` + `read-excel-file/browser` | Pure JS, lightweight, zero-CVE spreadsheet parsing |
| **Graph UI** | Custom HTML5 `<canvas>` force simulation | 60fps Obsidian-style UX with zero heavy graph library dependencies |
| **Design** | Tailwind CSS v4 + `12pt` Times New Roman + Sage Green + Dark Mode | Editorial academic feel, pre-paint zero-flash theme toggle, custom scroll logo |

---

## 7. Security & Quality Status

- **`npm audit --omit=dev`:** **`found 0 vulnerabilities`** (replaced `xlsx` with `read-excel-file/browser`; added `postcss` override `^8.5.23`).
- **`npm run typecheck`:** **`0` errors**.
- **Live API & auth suite:** **`13 / 13` passed** (all private routes return `401` when unauthenticated; validation returns `400`; dedup returns `409`).
- **Static secret scan:** `0` hardcoded keys, `0` client-side secret references, `0` tracked `.env*` or `EMBEDDINGS/` files in Git.

---

## 8. Setup & Deployment Guide

### Environment Variables (`.env.local` & Vercel)
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
GEMINI_API_KEY=your_gemini_api_key
ML_API_URL=https://your-ml-endpoint/predict
EMBEDDINGS_API_URL=http://127.0.0.1:8000
```

### Local Commands
```bash
npm install
# Run supabase/schema.sql once in Supabase SQL Editor
npm run dev            # http://localhost:3000
npm run typecheck      # tsc --noEmit
npm run build          # production build
```

### Optional BGE Embeddings Server (`IGNITE/EMBEDDINGS`)
```powershell
.\.venv\Scripts\python.exe -m uvicorn embedding_api:app --host 127.0.0.1 --port 8000
```

### Vercel Deployment
- Import `https://github.com/deepakkodamanchili-star/IGNITE`
- Set **Root Directory** to `ignite-project`
- Add the environment variables above in Vercel Project Settings and deploy.

---

## 9. Known Limits & Future Improvements

- **`pdf-parse`:** Extracts text-embedded PDFs only; scanned image-only PDFs need OCR (e.g., Tesseract / Gemini Vision).
- **Serverless body limit:** Vercel Hobby caps request bodies at ~4.5 MB per upload (local dev uses `50mb`).
- **Custom Knowledge Graph additions:** Stored in browser `localStorage` (`scholaride_custom_kg_papers`) rather than synced to Supabase.
- **External ML tunnels:** Free ngrok URLs can go offline (`502`); host Python ML/embedding services on a persistent container (Render/Railway/Fly.io) for 24/7 production use.
- **Local `.env.local.example`:** Reset to placeholders on disk (already gitignored, never pushed).
