# ScholarIDE — 20-Hour Hackathon AI Agent Starter Kit (Supabase + Clerk Edition)

**Project:** ScholarIDE (Unified Research Workspace for Student Researchers)
**Team:** 4 Members (Non-Coders using AI Coding Agents)
**Timeline:** 20 Hours | 5 Phases
**Core Stack:** Next.js (App Router) + Tailwind CSS + **Clerk** (Auth) + **Supabase** (Postgres DB) + **Gemini API** + **OpenAlex API**.

---

## Kit Contents

| File | Purpose |
| :--- | :--- |
| `agents.md` | 4-role team orchestration, single-writer code ownership, and handoff rules. |
| `skills.md` | Mandatory GitHub skill repositories (`mattpocock/skills`, `DietrichGebert/ponytail`, `blader/humanizer`, `Leonxlnx/taste-skill`, `morluto/rea`). |
| `instructions.md` | Master AI agent rules, Clerk + Supabase server-side security pattern, and shared schema. |
| `implementation.md` | Hour-by-hour 5-phase build plan with Clerk & Supabase wired in Phase 1. |
| `tech-stack-and-resources.md` | Full stack, exact file tree, `.env.local` template, and free academic APIs. |
| `supabase/schema.sql` | Copy-paste SQL schema for the Supabase SQL Editor. |
| `prompts/` | Copy-pasteable 5-phase prompts for all 4 roles. |

---

## 10-Minute Quickstart (Hour 0)

1. **Install the 5 Agent Skills** (run in your project root):
   ```bash
   mkdir -p .agent/skills && \
   git clone https://github.com/mattpocock/skills.git .agent/skills/mattpocock-skills && \
   git clone https://github.com/DietrichGebert/ponytail.git .agent/skills/ponytail && \
   git clone https://github.com/blader/humanizer.git .agent/skills/humanizer && \
   git clone https://github.com/Leonxlnx/taste-skill.git .agent/skills/taste-skill && \
   git clone https://github.com/morluto/rea.git .agent/skills/rea
   ```
2. **Create Free Accounts & Keys (5 mins):**
   * **Clerk** (`https://clerk.com`): Create an app → copy `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
   * **Supabase** (`https://supabase.com`): Create a project → run `supabase/schema.sql` in the SQL Editor → copy `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   * **Gemini** (Google AI Studio): Copy `GEMINI_API_KEY`.
3. **Start Phase 1:** Member 1 pastes `prompts/00_master_scaffold_prompt.md` into the AI coding agent.
