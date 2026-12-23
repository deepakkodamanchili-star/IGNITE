import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateStructuredJson } from "@/lib/gemini";
import { SYNTHESIS_MATRIX_PROMPT } from "@/lib/prompts";
import type { MatrixExtractionResult, Paper } from "@/types/project";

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

function isMatrixRow(item: unknown): item is MatrixExtractionResult["rows"][number] {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.paperId === "string" &&
    typeof candidate.methodology === "string" &&
    typeof candidate.sampleSize === "string" &&
    typeof candidate.keyFinding === "string" &&
    typeof candidate.limitations === "string"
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

    const { papers } = body as { papers?: unknown };
    const paperList = Array.isArray(papers) ? (papers as Paper[]) : [];

    if (paperList.length === 0) {
      return NextResponse.json(
        { error: "At least one paper is required for matrix extraction" },
        { status: 400 }
      );
    }

    const payload = paperList.map((paper) => ({
      paperId: paper.id,
      title: paper.title,
      authors: paper.authors,
      year: paper.year,
      abstract: paper.abstract,
    }));

    const { text: rawText } = await generateStructuredJson({
      apiKey,
      systemInstruction: SYNTHESIS_MATRIX_PROMPT,
      contents: JSON.stringify({ papers: payload }),
    });
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    const parsed = parseJsonResponse(rawText) as Partial<MatrixExtractionResult>;
    const result: MatrixExtractionResult = {
      conflictSummary:
        typeof parsed.conflictSummary === "string" ? parsed.conflictSummary : "",
      rows: Array.isArray(parsed.rows) ? parsed.rows.filter(isMatrixRow) : [],
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Matrix extraction failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
