# Tech Stack, File Structure & Resources (`tech-stack-and-resources.md`)

## 1. Tech Stack (Production-Ready Hackathon Setup)

| Layer | Choice | Why It Fits |
| :--- | :--- | :--- |
| **Framework** | Next.js 14/15 (App Router) + TypeScript | Unified frontend + secure server API routes. |
| **Auth & AuthZ** | **Clerk** (`@clerk/nextjs`) | Drop-in sign-in/sign-up, `<UserButton />`, and `auth()` user isolation in 10 minutes. |
| **Database** | **Supabase** (`@supabase/supabase-js`) | Managed Postgres with JSONB columns for flexible paper/matrix storage. |
| **Styling** | Tailwind CSS + Lucide React | Clean editorial UI guided by `Leonxlnx/taste-skill`. |
| **AI Model** | Gemini 2.5 Flash (`@google/genai`) | Fast, free tier, strict JSON outputs, native PDF support. |
| **Deployment** | Vercel | Seamless Next.js + Clerk + Supabase hosting. |

---

## 2. Environment Variables (`.env.local`)

```env
# Clerk (https://dashboard.clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase (https://supabase.com/dashboard -> Project Settings -> API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...

# Gemini (https://aistudio.google.com)
GEMINI_API_KEY=AIza...
```

---

## 3. Exact Project File Structure

```text
scholaride/
├── .agent/skills/
│   ├── mattpocock-skills/         # Stop writing bad code
│   ├── ponytail/                  # Short, efficient code
│   ├── humanizer/                 # Human, non-slop copy
│   ├── taste-skill/               # High-craft UI/UX
│   └── rea/                       # Research paper search & fetch
├── supabase/
│   └── schema.sql                 # Run once in Supabase SQL Editor
├── agents.md
├── skills.md
├── instructions.md
├── implementation.md
├── .env.local
└── src/
    ├── middleware.ts              # Clerk route protection
    ├── types/project.ts           # Shared TypeScript interfaces
    ├── context/ProjectContext.tsx # Loads & auto-saves ProjectState via /api/project
    ├── lib/
    │   ├── supabaseAdmin.ts       # Server-only Supabase client
    │   ├── openalex.ts            # OpenAlex search + abstract reconstructor
    │   ├── prompts.ts             # All 4 Gemini system prompts
    │   ├── citations.ts           # Deterministic APA & IEEE formatter
    │   └── sampleProject.ts       # Pre-loaded fail-safe demo project
    ├── components/
    │   ├── Header.tsx             # Topic, locked RQ, Demo Mode, Clerk <UserButton />
    │   ├── Sidebar.tsx            # 4-tab navigation
    │   ├── GapScoper.tsx          # Tab 1
    │   ├── SynthesisMatrix.tsx    # Tab 2
    │   ├── MethodAdvisor.tsx      # Tab 3
    │   └── DraftCoach.tsx         # Tab 4
    └── app/
        ├── layout.tsx             # Wrapped in <ClerkProvider>
        ├── page.tsx
        └── api/
            ├── project/route.ts   # GET & POST/PATCH user project in Supabase
            ├── search-papers/route.ts
            ├── analyze-gap/route.ts
            ├── extract-matrix/route.ts
            ├── recommend-method/route.ts
            └── audit-draft/route.ts
```

---

## 4. Free APIs & Open Resources Mapped to the 5 Problems

| Student Problem | Free API / Resource | Endpoint / Link | How ScholarIDE Uses It |
| :--- | :--- | :--- | :--- |
| **1. Topic & Gap Scoping** | **OpenAlex API** | `https://api.openalex.org/works?search={q}` | Real peer-reviewed papers, citation counts, and abstracts. |
| **2. Literature Review & Access** | **CORE / arXiv / Unpaywall** | `https://api.core.ac.uk/v3/` | Legal open-access full-text PDFs. |
| **3. Methodology & Analysis** | **Gemini JSON** + **UCLA Stats Table** | `https://stats.oarc.ucla.edu/other/mult-pkg/whatstat/` | Valid statistical & qualitative method selection. |
| **4. Academic Writing & Structure** | **IMRaD Rubric** + **Manchester Phrasebank** | `https://www.phrasebank.manchester.ac.uk/` | Section alignment and academic tone coaching. |
| **5. Citations & Integrity** | **Crossref API** | `https://api.crossref.org/works/{doi}` | Verified DOI metadata for zero-hallucination APA/IEEE citations. |
