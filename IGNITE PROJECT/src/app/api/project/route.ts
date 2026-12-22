import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { MethodologyPlan, Paper, ProjectState } from "@/types/project";

interface ProjectRow {
  id: string;
  user_id: string;
  topic: string | null;
  locked_research_question: string | null;
  saturation_score: string | null;
  papers: Paper[] | null;
  methodology: MethodologyPlan | null;
  draft_text: string | null;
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

function normalizeSaturationScore(
  value: string | null | undefined
): ProjectState["saturationScore"] {
  if (value === "Low" || value === "Moderate" || value === "High") {
    return value;
  }
  return undefined;
}

function mapRowToProject(row: ProjectRow): ProjectState {
  const saturationScore = normalizeSaturationScore(row.saturation_score);
  return {
    id: row.id,
    topic: row.topic ?? "",
    lockedResearchQuestion: row.locked_research_question ?? "",
    ...(saturationScore ? { saturationScore } : {}),
    papers: Array.isArray(row.papers) ? row.papers : [],
    ...(row.methodology ? { methodology: row.methodology } : {}),
    draftText: row.draft_text ?? "",
  };
}

async function resolveUserAndDb(): Promise<
  | { userId: string; supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>> }
  | NextResponse
> {
  if (!isClerkConfigured()) {
    return NextResponse.json(
      { error: "Clerk keys not configured in .env.local", unconfigured: true },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "Supabase keys not configured in .env.local",
        unconfigured: true,
      },
      { status: 503 }
    );
  }

  return { userId, supabase };
}

export async function GET(): Promise<NextResponse> {
  try {
    const context = await resolveUserAndDb();
    if (context instanceof NextResponse) return context;
    const { userId, supabase } = context;

    const { data: existing, error: fetchError } = await supabase
      .from("projects")
      .select(
        "id, user_id, topic, locked_research_question, saturation_score, papers, methodology, draft_text"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<ProjectRow>();

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch project: ${fetchError.message}` },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(mapRowToProject(existing));
    }

    const { data: created, error: insertError } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        topic: "",
        locked_research_question: "",
        papers: [],
        draft_text: "",
      })
      .select(
        "id, user_id, topic, locked_research_question, saturation_score, papers, methodology, draft_text"
      )
      .single<ProjectRow>();

    if (insertError || !created) {
      return NextResponse.json(
        { error: `Failed to create project: ${insertError?.message ?? "Unknown error"}` },
        { status: 500 }
      );
    }

    return NextResponse.json(mapRowToProject(created));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const context = await resolveUserAndDb();
    if (context instanceof NextResponse) return context;
    const { userId, supabase } = context;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
    }

    const input = body as Partial<ProjectState>;
    const updates: Record<string, unknown> = {};

    if (typeof input.topic === "string") {
      updates.topic = input.topic;
    }
    if (typeof input.lockedResearchQuestion === "string") {
      updates.locked_research_question = input.lockedResearchQuestion;
    }
    if (input.saturationScore !== undefined) {
      const normalized = normalizeSaturationScore(input.saturationScore);
      updates.saturation_score = normalized ?? null;
    }
    if (Array.isArray(input.papers)) {
      updates.papers = input.papers;
    }
    if (input.methodology !== undefined) {
      updates.methodology = input.methodology;
    }
    if (typeof input.draftText === "string") {
      updates.draft_text = input.draftText;
    }

    const { data: existing, error: findError } = await supabase
      .from("projects")
      .select("id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string }>();

    if (findError) {
      return NextResponse.json(
        { error: `Failed to locate project: ${findError.message}` },
        { status: 500 }
      );
    }

    if (!existing) {
      const { data: created, error: insertError } = await supabase
        .from("projects")
        .insert({
          user_id: userId,
          topic: typeof input.topic === "string" ? input.topic : "",
          locked_research_question:
            typeof input.lockedResearchQuestion === "string"
              ? input.lockedResearchQuestion
              : "",
          saturation_score: normalizeSaturationScore(input.saturationScore) ?? null,
          papers: Array.isArray(input.papers) ? input.papers : [],
          methodology: input.methodology ?? null,
          draft_text: typeof input.draftText === "string" ? input.draftText : "",
        })
        .select(
          "id, user_id, topic, locked_research_question, saturation_score, papers, methodology, draft_text"
        )
        .single<ProjectRow>();

      if (insertError || !created) {
        return NextResponse.json(
          { error: `Failed to create project: ${insertError?.message ?? "Unknown error"}` },
          { status: 500 }
        );
      }

      return NextResponse.json(mapRowToProject(created));
    }

    if (Object.keys(updates).length === 0) {
      const { data: current, error: currentError } = await supabase
        .from("projects")
        .select(
          "id, user_id, topic, locked_research_question, saturation_score, papers, methodology, draft_text"
        )
        .eq("id", existing.id)
        .eq("user_id", userId)
        .single<ProjectRow>();

      if (currentError || !current) {
        return NextResponse.json(
          { error: `Failed to fetch project: ${currentError?.message ?? "Not found"}` },
          { status: 500 }
        );
      }

      return NextResponse.json(mapRowToProject(current));
    }

    const { data: updated, error: updateError } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select(
        "id, user_id, topic, locked_research_question, saturation_score, papers, methodology, draft_text"
      )
      .single<ProjectRow>();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: `Failed to update project: ${updateError?.message ?? "Unknown error"}` },
        { status: 500 }
      );
    }

    return NextResponse.json(mapRowToProject(updated));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
