import { NextRequest, NextResponse } from "next/server";
import { searchOpenAlexPapers } from "@/lib/openalex";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const query =
      body && typeof body === "object" && "query" in body && typeof body.query === "string"
        ? body.query.trim()
        : "";

    if (!query) {
      return NextResponse.json({ error: "A non-empty search query is required" }, { status: 400 });
    }

    const papers = await searchOpenAlexPapers(query);
    return NextResponse.json({ papers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to search OpenAlex";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
