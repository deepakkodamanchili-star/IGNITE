import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateStructuredJson } from "@/lib/gemini";
import { METHOD_ADVISOR_PROMPT } from "@/lib/prompts";
import type { MethodologyPlan } from "@/types/project";

interface RawMethodResponse {
  recommendedMethod?: unknown;
  rationale?: unknown;
  stepByStepPlan?: unknown;
  pitfallsToAvoid?: unknown;
  pitfalls?: unknown;
}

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

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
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

    const input = body as {
      lockedResearchQuestion?: unknown;
      dataType?: unknown;
      goal?: unknown;
      sampleSize?: unknown;
      toolComfort?: unknown;
    };

    const lockedResearchQuestion =
      typeof input.lockedResearchQuestion === "string"
        ? input.lockedResearchQuestion.trim()
        : "";
    const dataType = typeof input.dataType === "string" ? input.dataType.trim() : "";
    const goal = typeof input.goal === "string" ? input.goal.trim() : "";
    const sampleSize =
      typeof input.sampleSize === "string" ? input.sampleSize.trim() : "";
    const toolComfort =
      typeof input.toolComfort === "string" ? input.toolComfort.trim() : "";

    if (!lockedResearchQuestion) {
      return NextResponse.json(
        { error: "Locked research question is required" },
        { status: 400 }
      );
    }

    const { text: rawText } = await generateStructuredJson({
      apiKey,
      systemInstruction: METHOD_ADVISOR_PROMPT,
      contents: JSON.stringify({
        lockedResearchQuestion,
        dataType,
        goal,
        sampleSize,
        toolComfort,
      }),
    });
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    const parsed = parseJsonResponse(rawText) as RawMethodResponse;
    const pitfalls = toStringArray(parsed.pitfallsToAvoid ?? parsed.pitfalls);
    const stepByStepPlan = toStringArray(parsed.stepByStepPlan);

    const plan: MethodologyPlan & { pitfallsToAvoid: string[] } = {
      dataType,
      goal,
      sampleSize,
      ...(toolComfort ? { toolComfort } : {}),
      recommendedMethod:
        typeof parsed.recommendedMethod === "string" ? parsed.recommendedMethod : "",
      rationale: typeof parsed.rationale === "string" ? parsed.rationale : "",
      stepByStepPlan,
      pitfalls,
      pitfallsToAvoid: pitfalls,
    };

    return NextResponse.json(plan);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Methodology recommendation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
