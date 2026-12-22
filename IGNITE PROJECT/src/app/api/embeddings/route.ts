import { NextRequest, NextResponse } from "next/server";
import {
  getDocumentEmbeddings,
  getEmbeddingsHealth,
  getQueryEmbedding,
} from "@/lib/embeddings";

export async function GET(): Promise<NextResponse> {
  const health = await getEmbeddingsHealth();
  return NextResponse.json(health, { status: health.available ? 200 : 503 });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as {
      texts?: unknown;
      query?: unknown;
    };

    if (typeof body.query === "string" && body.query.trim()) {
      const result = await getQueryEmbedding(body.query.trim());
      if (!result) {
        return NextResponse.json(
          { error: "Embeddings API unavailable. Start embedding_api.py on EMBEDDINGS_API_URL." },
          { status: 503 }
        );
      }
      return NextResponse.json(result);
    }

    if (Array.isArray(body.texts)) {
      const texts = body.texts.filter(
        (t): t is string => typeof t === "string" && t.trim().length > 0
      );
      if (texts.length === 0) {
        return NextResponse.json(
          { error: "Provide at least one non-empty string in 'texts'." },
          { status: 400 }
        );
      }
      const result = await getDocumentEmbeddings(texts);
      if (!result) {
        return NextResponse.json(
          { error: "Embeddings API unavailable. Start embedding_api.py on EMBEDDINGS_API_URL." },
          { status: 503 }
        );
      }
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: "Provide either { query: string } or { texts: string[] }." },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Embedding request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
