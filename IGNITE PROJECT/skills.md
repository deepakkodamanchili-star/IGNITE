# Mandatory Agent Skills (`skills.md`)

All AI coding agents working on **ScholarIDE** MUST load and enforce these 5 external skill repositories.

---

## 1. Skill Registry

| Skill Domain | Repository URL | Local Path | Primary Purpose |
| :--- | :--- | :--- | :--- |
| **Stop Writing Bad Code** | `https://github.com/mattpocock/skills.git` | `.agent/skills/mattpocock-skills` | Strict TypeScript, clean architecture, zero `any` hacks. |
| **Efficient, Short Code** | `https://github.com/DietrichGebert/ponytail.git` | `.agent/skills/ponytail` | Minimal, fast, non-bloated code without premature abstractions. |
| **Non-AI-Slop Copy & Thinking** | `https://github.com/blader/humanizer.git` | `.agent/skills/humanizer` | Removes robotic AI phrasing from UI copy, coaching feedback, and pitch text. |
| **Non-AI-Slop UI/UX & Taste** | `https://github.com/Leonxlnx/taste-skill.git` | `.agent/skills/taste-skill` | High-craft editorial academic UI; bans generic purple-gradient AI slop. |
| **Research Paper Search & Fetch** | `https://github.com/morluto/rea.git` | `.agent/skills/rea` | Reliable academic paper search, metadata extraction, and DOI grounding. |

---

## 2. One-Command Skill Installation

```bash
mkdir -p .agent/skills && \
git clone https://github.com/mattpocock/skills.git .agent/skills/mattpocock-skills && \
git clone https://github.com/DietrichGebert/ponytail.git .agent/skills/ponytail && \
git clone https://github.com/blader/humanizer.git .agent/skills/humanizer && \
git clone https://github.com/Leonxlnx/taste-skill.git .agent/skills/taste-skill && \
git clone https://github.com/morluto/rea.git .agent/skills/rea
```

---

## 3. Enforcement Rules for AI Agents
1. **Code Quality (`mattpocock/skills` + `ponytail`):** Strict TypeScript interfaces in `src/types/project.ts`. Keep Supabase queries inside `src/app/api/project/route.ts`—never scatter raw DB queries across UI components.
2. **UI/UX (`taste-skill` + `humanizer`):** Editorial academic aesthetic—warm off-white canvas (`#FAF9F6`), deep charcoal ink (`#18181B`), crisp hairline borders (`#E4E4E7`), serif headings, single deep indigo accent (`#3730A3`). No purple SaaS gradients or buzzwords.
3. **Research Retrieval (`morluto/rea`):** Always fetch real metadata (Title, Authors, Year, DOI, Abstract) from OpenAlex/Crossref. Never fabricate citations.
