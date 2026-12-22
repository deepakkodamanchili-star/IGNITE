import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateStructuredJson } from "@/lib/gemini";
import { DRAFT_AUDIT_PROMPT } from "@/lib/prompts";
import type { DraftAuditResult, Paper } from "@/types/project";

function isClerkConfigured(): boolean {
  const publishable = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const secret = process.env.CLERK_SECRET_KEY ?? "";
  return (
    publishable.length > 0 &&
    !publishable.includes("replace_me") &&
    secret.length > 0 &&
    !secret.includes("replace_me")
  );
}

function parseJsonResponse(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

function isPatchwritingFlag(
  item: unknown
): item is DraftAuditResult["patchwritingFlags"][number] {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.draftExcerpt === "string" &&
    typeof candidate.sourceTitle === "string" &&
    typeof candidate.coachingTip === "string"
  );
}

function isToneSuggestion(
  item: unknown
): item is DraftAuditResult["toneSuggestions"][number] {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.original === "string" &&
    typeof candidate.improved === "string" &&
    typeof candidate.reason === "string"
  );
}

interface MlPatchwritingFlag {
  draft_sentence: string;
  matched_source: string;
  patchwriting_probability: number;
}

interface MlAuditResponse {
  flagged_count?: number;
  flags?: MlPatchwritingFlag[];
}

function findSourceTitle(matchedSource: string, papers: Paper[]): string {
  const needle = matchedSource.trim().toLowerCase().slice(0, 60);
  if (!needle) return "Saved source paper";
  const match = papers.find((p) => p.abstract.toLowerCase().includes(needle));
  return match ? `${match.title} (${match.year})` : "Saved source paper";
}

async function runMlPatchwritingCheck(
  mlApiUrl: string,
  draftText: string,
  papers: Paper[]
): Promise<DraftAuditResult["patchwritingFlags"]> {
  const sourceAbstracts = papers.map((p) => p.abstract).filter(Boolean);
  if (sourceAbstracts.length === 0) return [];

  const res = await fetch(mlApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    },
    body: JSON.stringify({
      draft_text: draftText,
      source_abstracts: sourceAbstracts,
    }),
  });

  if (!res.ok) {
    throw new Error(`ML API returned ${res.status}`);
  }

  const data = (await res.json()) as MlAuditResponse;
  const flags = Array.isArray(data.flags) ? data.flags : [];

  return flags.map((flag) => ({
    draftExcerpt: flag.draft_sentence,
    sourceTitle: findSourceTitle(flag.matched_source, papers),
    coachingTip: `${flag.patchwriting_probability.toFixed(1)}% patchwriting similarity detected by ML model. Paraphrase the core idea in your own sentence structure and keep a verified citation.`,
  }));
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    if (isClerkConfigured()) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const apiKey = process.env.GEMINI_API_KEY ?? "";
    const hasGemini = Boolean(apiKey && !apiKey.includes("replace_me"));
    const mlApiUrl = process.env.ML_API_URL?.trim() ?? "";

    if (!hasGemini && !mlApiUrl) {
      return NextResponse.json(
        { error: "Neither GEMINI_API_KEY nor ML_API_URL is configured in .env.local" },
        { status: 503 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const { lockedResearchQuestion, papers, draftText } = body as {
      lockedResearchQuestion?: unknown;
      papers?: unknown;
      draftText?: unknown;
    };

    const questionText =
      typeof lockedResearchQuestion === "string" ? lockedResearchQuestion.trim() : "";
    const draft = typeof draftText === "string" ? draftText.trim() : "";
    const paperList = Array.isArray(papers) ? (papers as Paper[]) : [];

    if (!draft) {
      return NextResponse.json(
        { error: "Draft text is required for auditing" },
        { status: 400 }
      );
    }

    let mlFlags: DraftAuditResult["patchwritingFlags"] = [];
    let mlError: string | null = null;
    const mlPromise = mlApiUrl
      ? runMlPatchwritingCheck(mlApiUrl, draft, paperList)
          .then((flags) => {
            mlFlags = flags;
          })
          .catch((err: unknown) => {
            mlError = err instanceof Error ? err.message : "ML patchwriting check failed";
          })
      : Promise.resolve();

    if (!hasGemini) {
      await mlPromise;
      if (mlError) {
        return NextResponse.json({ error: mlError }, { status: 502 });
      }
      const fallbackResult: DraftAuditResult = {
        alignmentScore: 0,
        alignmentFeedback:
          "ML patchwriting check completed. Add GEMINI_API_KEY to .env.local to also run alignment, citation, and academic tone feedback.",
        patchwritingFlags: mlFlags,
        citationIssues: [],
        toneSuggestions: [],
      };
      return NextResponse.json(fallbackResult);
    }

    const savedPapersPayload = paperList.map((paper) => ({
      id: paper.id,
      title: paper.title,
      authors: paper.authors,
      year: paper.year,
      abstract: paper.abstract,
    }));

    const [{ text: rawText }] = await Promise.all([
      generateStructuredJson({
        apiKey,
        systemInstruction: DRAFT_AUDIT_PROMPT,
        contents: JSON.stringify({
          lockedResearchQuestion: questionText,
          savedPapers: savedPapersPayload,
          draftText: draft,
        }),
      }),
      mlPromise,
    ]);
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    const parsed = parseJsonResponse(rawText) as Partial<DraftAuditResult>;
    const score =
      typeof parsed.alignmentScore === "number" && Number.isFinite(parsed.alignmentScore)
        ? Math.max(0, Math.min(100, Math.round(parsed.alignmentScore)))
        : 0;

    const geminiFlags = Array.isArray(parsed.patchwritingFlags)
      ? parsed.patchwritingFlags.filter(isPatchwritingFlag)
      : [];

    const result: DraftAuditResult = {
      alignmentScore: score,
      alignmentFeedback:
        typeof parsed.alignmentFeedback === "string" ? parsed.alignmentFeedback : "",
      // Prefer ML model flags when available; fall back to Gemini if ML returned none or failed.
      patchwritingFlags: mlApiUrl && !mlError ? mlFlags : geminiFlags,
      citationIssues: Array.isArray(parsed.citationIssues)
        ? parsed.citationIssues.filter((item): item is string => typeof item === "string")
        : [],
      toneSuggestions: Array.isArray(parsed.toneSuggestions)
        ? parsed.toneSuggestions.filter(isToneSuggestion)
        : [],
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Draft audit failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
