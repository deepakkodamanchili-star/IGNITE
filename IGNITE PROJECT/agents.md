# Agents & Team Orchestration (`agents.md`)

This file defines the **4-Role Human + AI Agent Architecture** for building **ScholarIDE** in 20 hours with Clerk (Auth) and Supabase (Database).

---

## Core Rule: Single-Writer Codebase
Only **Member 1 (Lead AI Builder)** edits application code. Members 2, 3, and 4 manage cloud setup (Supabase/Clerk/Gemini keys), prompts, JSON fixtures, QA testing, and the pitch deck.

---

## Role Roster & Agent Responsibilities

### 1. Lead AI Builder (`@builder-agent`) — Member 1
* **Primary Tool:** Cursor / Windsurf / Replit Agent / Bolt.new
* **Ownership:** `src/app/`, `src/components/`, `src/lib/`, `src/middleware.ts`
* **Active Skills:** `mattpocock/skills`, `DietrichGebert/ponytail`, `Leonxlnx/taste-skill`
* **Responsibilities:**
  * Scaffolds Next.js + Clerk middleware + Supabase server client.
  * Implements one tab per phase, saving and loading `ProjectState` via `/api/project`.
  * Commits/saves a working checkpoint at the end of every phase.

### 2. Prompt, DB & API Engineer (`@research-api-agent`) — Member 2
* **Primary Tool:** Supabase Dashboard, Clerk Dashboard, Google AI Studio
* **Ownership:** `supabase/schema.sql`, `.env.local` keys, `src/lib/prompts.ts` drafts.
* **Active Skills:** `morluto/rea`, `blader/humanizer`
* **Responsibilities:**
  * Sets up the Clerk app, Supabase project (runs `supabase/schema.sql`), and Gemini API key in Hour 0.
  * Tests OpenAlex API queries and engineers strict JSON-output prompts for all 4 modules.

### 3. QA Tester & Demo Data Curator (`@qa-curator-agent`) — Member 3
* **Primary Tool:** ScholarIDE preview URL + OpenAlex / arXiv
* **Ownership:** `src/lib/sampleProject.ts`, QA bug log, Auth/DB persistence checks.
* **Active Skills:** `blader/humanizer`, `morluto/rea`
* **Responsibilities:**
  * Curates 4 real open-access papers and writes the intentionally flawed 2-paragraph student draft.
  * Tests sign-up/sign-in via Clerk and verifies that refreshing the page or logging in on another browser restores the project from Supabase.

### 4. Pitch & Product Lead (`@product-pitch-agent`) — Member 4
* **Primary Tool:** Slides / Figma / Canva + Screen Recorder
* **Ownership:** Pitch deck, 3-minute live demo script, architecture visual, judge Q&A sheet.
* **Active Skills:** `blader/humanizer`, `Leonxlnx/taste-skill`
* **Responsibilities:**
  * Highlights production-readiness (real Clerk auth + Supabase persistence + zero-hallucination OpenAlex grounding).
  * Scripts and times the 3-minute live demo.
