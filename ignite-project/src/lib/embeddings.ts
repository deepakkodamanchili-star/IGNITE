const DEFAULT_TIMEOUT_MS = 8000;

export function getEmbeddingsApiUrl(): string {
  return (process.env.EMBEDDINGS_API_URL ?? "http://127.0.0.1:8000").replace(
    /\/+$/,
    ""
  );
}

const NGROK_HEADERS = { "ngrok-skip-browser-warning": "true" };

export async function getEmbeddingsHealth(): Promise<{
  available: boolean;
  url: string;
  model?: string;
  dimension?: number;
  error?: string;
}> {
  const url = getEmbeddingsApiUrl();
  try {
    const res = await fetch(`${url}/health`, {
      headers: NGROK_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return { available: false, url, error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as {
      status?: string;
      model?: string;
      dimension?: number;
    };
    return {
      available: data.status === "ok",
      url,
      model: data.model,
      dimension: data.dimension,
    };
  } catch (err) {
    return {
      available: false,
      url,
      error: err instanceof Error ? err.message : "Embeddings API unreachable",
    };
  }
}

export async function getDocumentEmbeddings(
  texts: string[]
): Promise<{ model: string; dimension: number; embeddings: number[][] } | null> {
  if (texts.length === 0) return null;
  try {
    const res = await fetch(`${getEmbeddingsApiUrl()}/v1/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...NGROK_HEADERS },
      body: JSON.stringify({ texts }),
      cache: "no-store",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      model?: string;
      dimension?: number;
      embeddings?: number[][];
    };
    if (!Array.isArray(data.embeddings) || data.embeddings.length !== texts.length) {
      return null;
    }
    return {
      model: data.model ?? "BAAI/bge-base-en-v1.5",
      dimension: data.dimension ?? (data.embeddings[0]?.length ?? 0),
      embeddings: data.embeddings,
    };
  } catch {
    return null;
  }
}

export async function getQueryEmbedding(
  query: string
): Promise<{ model: string; dimension: number; embedding: number[] } | null> {
  if (!query.trim()) return null;
  try {
    const res = await fetch(`${getEmbeddingsApiUrl()}/v1/embeddings/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...NGROK_HEADERS },
      body: JSON.stringify({ query }),
      cache: "no-store",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      model?: string;
      dimension?: number;
      embedding?: number[];
    };
    if (!Array.isArray(data.embedding)) return null;
    return {
      model: data.model ?? "BAAI/bge-base-en-v1.5",
      dimension: data.dimension ?? data.embedding.length,
      embedding: data.embedding,
    };
  } catch {
    return null;
  }
}

export function denseCosine(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}
