import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateStructuredJson } from "@/lib/gemini";
import { GAP_SCOPER_PROMPT } from "@/lib/prompts";
import type { GapAnalysisResult, Paper, SuggestedQuestion } from "@/types/project";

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

function isSuggestedQuestion(item: unknown): item is SuggestedQuestion {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.question === "string" &&
    typeof candidate.gapIdentified === "string" &&
    typeof candidate.feasibilityNote === "string"
  );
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
    if (!apiKey || apiKey.includes("replace_me")) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured in .env.local" },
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

    const { topic, papers } = body as { topic?: unknown; papers?: unknown };
    const topicText = typeof topic === "string" ? topic.trim() : "";
    const paperList = Array.isArray(papers) ? (papers as Paper[]) : [];

    if (!topicText) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }

    if (paperList.length === 0) {
      return NextResponse.json(
        { error: "At least one paper is required for gap analysis" },
        { status: 400 }
      );
    }

    const abstractsPayload = paperList.map((paper, index) => ({
      index: index + 1,
      id: paper.id,
      title: paper.title,
      year: paper.year,
      authors: paper.authors,
      abstract: paper.abstract,
    }));

    const { text: rawText } = await generateStructuredJson({
      apiKey,
      systemInstruction: GAP_SCOPER_PROMPT,
      contents: JSON.stringify({
        topic: topicText,
        papers: abstractsPayload,
      }),
    });
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    const parsed = parseJsonResponse(rawText) as Partial<GapAnalysisResult>;
    const saturationScore: GapAnalysisResult["saturationScore"] =
      parsed.saturationScore === "Low" ||
      parsed.saturationScore === "Moderate" ||
      parsed.saturationScore === "High"
        ? parsed.saturationScore
        : "Moderate";

    const result: GapAnalysisResult = {
      saturationScore,
      saturationReason:
        typeof parsed.saturationReason === "string" ? parsed.saturationReason : "",
      papersAnalyzed: paperList.length,
      collectionLimits:
        typeof parsed.collectionLimits === "string" && parsed.collectionLimits.trim()
          ? parsed.collectionLimits.trim()
          : `Based solely on ${paperList.length} supplied paper${paperList.length === 1 ? "" : "s"}. May omit paywalled, non-indexed, or more recent studies.`,
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions)
        ? parsed.suggestedQuestions.filter(isSuggestedQuestion)
        : [],
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gap analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
