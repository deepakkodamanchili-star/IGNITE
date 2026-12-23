# Master AI Agent Instructions (`instructions.md`)

You are the AI engineering assistant for **ScholarIDE**, a 20-hour hackathon project built with **Next.js (App Router)**, **Clerk** (Auth), **Supabase** (Postgres DB), and **Gemini API**.

---

## 1. Prime Directives
1. **Read First:** Consult `skills.md`, `agents.md`, and `implementation.md` before writing code.
2. **Simple, Bulletproof Clerk + Supabase Pattern:**
   * Protect workspace routes with Clerk (`@clerk/nextjs`) via `src/middleware.ts`.
   * Do NOT fight complex client-side JWT/RLS token syncing during a 20-hour hackathon. Instead, **all database reads/writes go through Next.js API routes** (`/api/project`).
   * Inside every API route, call `const { userId } = await auth();` from `@clerk/nextjs/server`. If `!userId`, return `401 Unauthorized`.
   * Use a server-only Supabase client (`src/lib/supabaseAdmin.ts`) with `SUPABASE_SERVICE_ROLE_KEY` and **always filter every query by `.eq("user_id", userId)`**. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.
3. **One Tab at a Time:** Only build the module requested in the current phase.
4. **Structured JSON Only:** Every Gemini API route must use `responseMimeType: "application/json"`.
5. **Grounded Citations Only:** Never let the LLM invent references or DOIs.

---

## 2. Shared Project State Schema (`src/types/project.ts`)
Maps 1-to-1 with the `public.projects` table in `supabase/schema.sql`:

```ts
export interface Paper {
  id: string;
  title: string;
  authors: string[];
  year: number;
  doi?: string;
  abstract: string;
  openAccessUrl?: string;
  source: "openalex" | "upload";
  matrix?: {
    methodology: string;
    sampleSize: string;
    keyFinding: string;
    limitations: string;
  };
}

export interface ProjectState {
  id?: string;
  topic: string;
  lockedResearchQuestion: string;
  saturationScore?: "Low" | "Moderate" | "High";
  papers: Paper[];
  methodology?: {
    dataType: string;
    goal: string;
    sampleSize: string;
    recommendedMethod: string;
    rationale: string;
    pitfalls: string[];
  };
  draftText: string;
}
```

---

## 3. Demo Fail-Safe Rule
The Top Header MUST include a **"Load Sample Project"** button that saves Member 3's curated sample project into the signed-in user's Supabase row (or local React state if offline) so the live demo never stalls.
