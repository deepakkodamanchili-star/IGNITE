import { NextRequest, NextResponse } from "next/server";
import { findDuplicatePaper } from "@/lib/deduplicate";
import {
  denseCosine,
  getDocumentEmbeddings,
  getQueryEmbedding,
} from "@/lib/embeddings";
import { KNOWLEDGE_DOMAINS } from "@/lib/knowledgeBase";

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "again", "against", "almost", "along",
  "among", "analysis", "approach", "based", "because", "before", "being",
  "between", "both", "could", "current", "data", "different", "during", "each",
  "effect", "effects", "evidence", "findings", "first", "found", "from",
  "further", "have", "however", "impact", "important", "including", "into",
  "large", "level", "literature", "many", "method", "methods", "model", "models",
  "more", "most", "multiple", "number", "other", "over", "paper", "papers",
  "potential", "present", "provide", "provided", "recent", "research", "result",
  "results", "review", "sample", "several", "should", "show", "showed", "shown",
  "shows", "significant", "since", "small", "some", "studies", "study", "such",
  "system", "systems", "than", "that", "their", "them", "then", "there", "these",
  "they", "this", "those", "through", "time", "under", "used", "using", "various",
  "very", "were", "what", "when", "where", "which", "while", "with", "within",
  "without", "work", "would", "years",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !w.includes("--"));
}

function buildTf(text: string): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokenize(text)) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  return tf;
}

function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>
): { score: number; sharedTerms: string[] } {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const shared: Array<{ term: string; weight: number }> = [];

  for (const [term, wa] of a.entries()) {
    normA += wa * wa;
    const wb = b.get(term);
    if (wb) {
      const prod = wa * wb;
      dot += prod;
      shared.push({ term, weight: prod });
    }
  }
  for (const wb of b.values()) normB += wb * wb;

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return {
    score: denom > 0 ? dot / denom : 0,
    sharedTerms: shared
      .sort((x, y) => y.weight - x.weight)
      .slice(0, 5)
      .map((s) => s.term),
  };
}

function stripXml(text: string): string {
  return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

async function fetchMetadataFromUrl(rawUrl: string): Promise<{
  title?: string;
  authors?: string;
  year?: number;
  doi?: string;
  abstract?: string;
  publisher?: string;
}> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return {};

  // Match arXiv ID
  const arxivMatch = trimmed.match(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})/i);
  if (arxivMatch) {
    try {
      const res = await fetch(
        `https://export.arxiv.org/api/query?id_list=${arxivMatch[1]}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (res.ok) {
        const xml = await res.text();
        const title = xml.match(/<entry>[\s\S]*?<title>([\s\S]*?)<\/title>/i)?.[1];
        const summary = xml.match(/<summary>([\s\S]*?)<\/summary>/i)?.[1];
        const published = xml.match(/<published>(\d{4})/i)?.[1];
        const authors = [...xml.matchAll(/<name>([\s\S]*?)<\/name>/gi)]
          .map((m) => stripXml(m[1]))
          .slice(0, 3)
          .join(", ");
        return {
          title: title ? stripXml(title) : undefined,
          abstract: summary ? stripXml(summary) : undefined,
          year: published ? Number(published) : new Date().getFullYear(),
          authors: authors || "arXiv preprint",
          publisher: "arXiv",
        };
      }
    } catch {
      // Fall back to user-provided text.
    }
  }

  // Match DOI
  const doiMatch = trimmed.match(/(10\.\d{4,9}\/[^\s]+)/i);
  if (doiMatch) {
    const doi = doiMatch[1].replace(/[.,;)]+$/, "");
    try {
      const res = await fetch(
        `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=team@scholaride.app`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          message?: {
            title?: string[];
            abstract?: string;
            author?: Array<{ given?: string; family?: string }>;
            issued?: { "date-parts"?: number[][] };
            publisher?: string;
          };
        };
        const m = json.message;
        return {
          doi,
          title: m?.title?.[0]?.trim(),
          abstract: m?.abstract ? stripXml(m.abstract) : undefined,
          year: m?.issued?.["date-parts"]?.[0]?.[0] ?? new Date().getFullYear(),
          authors: Array.isArray(m?.author)
            ? m.author
                .slice(0, 3)
                .map((a) => [a.given, a.family].filter(Boolean).join(" "))
                .join(", ")
            : undefined,
          publisher: m?.publisher || "Crossref",
        };
      }
    } catch {
      // Fall back to user-provided text.
    }
  }

  return {};
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as {
      url?: string;
      title?: string;
      text?: string;
      existingPapers?: Array<{ title: string; abstract?: string }>;
    };

    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    const userTitle = typeof body.title === "string" ? body.title.trim() : "";
    const userText = typeof body.text === "string" ? body.text.trim() : "";
    const existingPapers = Array.isArray(body.existingPapers)
      ? body.existingPapers
      : [];

    if (!rawUrl && !userTitle && !userText) {
      return NextResponse.json(
        { error: "Provide a paper URL/DOI, title, or abstract text." },
        { status: 400 }
      );
    }

    const fetched = await fetchMetadataFromUrl(rawUrl);
    const title = userTitle || fetched.title || rawUrl || "Untitled Paper";
    const abstract = userText || fetched.abstract || "";

    if (existingPapers.length > 0) {
      const dup = findDuplicatePaper({ title, abstract }, existingPapers, 0.5);
      if (dup) {
        return NextResponse.json(
          {
            duplicate: true,
            originalTitle: dup.originalTitle,
            similarity: dup.similarity,
            error: `Duplicate detected (${dup.similarity}% similar to "${dup.originalTitle}")`,
          },
          { status: 409 }
        );
      }
    }
    const queryDoc = `${title} ${title} ${title} ${abstract} ${rawUrl}`;

    // Build corpus of all subdomains in KNOWLEDGE_DOMAINS for TF-IDF centroid classification
    const corpusEntries = KNOWLEDGE_DOMAINS.flatMap((domain) =>
      domain.subdomains.map((sd) => ({
        domainId: domain.id,
        domainName: domain.name,
        domainShort: domain.shortName,
        domainColor: domain.color,
        subdomainId: sd.id,
        subdomainName: sd.name,
        text: `${sd.name} ${sd.name} ${sd.keywords.join(" ")} ${sd.keywords.join(" ")} ${domain.name} ${sd.papers.map((p) => p.title).join(" ")}`,
      }))
    );

    const docFreq = new Map<string, number>();
    const corpusTfs = corpusEntries.map((entry) => {
      const tf = buildTf(entry.text);
      for (const term of tf.keys()) {
        docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
      }
      return tf;
    });

    const n = corpusEntries.length + 1;
    const toTfIdf = (tf: Map<string, number>) => {
      const vec = new Map<string, number>();
      for (const [term, count] of tf.entries()) {
        const df = docFreq.get(term) ?? 0;
        const idf = Math.log((n + 1) / (df + 1)) + 1;
        vec.set(term, count * idf);
      }
      return vec;
    };

    const queryVec = toTfIdf(buildTf(queryDoc));
    const tfidfScored = corpusEntries.map((entry, idx) => {
      const sim = cosineSimilarity(queryVec, toTfIdf(corpusTfs[idx]));
      return {
        ...entry,
        score: sim.score,
        sharedTerms: sim.sharedTerms,
      };
    });

    // Prefer neural embeddings (BAAI/bge-base-en-v1.5) when embedding_api.py is running.
    let engine = "TF-IDF Vectorizer + Cosine Similarity Nearest-Centroid Classifier";
    let scored = [...tfidfScored].sort((a, b) => b.score - a.score);

    const [queryEmb, docEmbs] = await Promise.all([
      getQueryEmbedding(queryDoc),
      getDocumentEmbeddings(corpusEntries.map((e) => e.text)),
    ]);

    if (queryEmb && docEmbs && docEmbs.embeddings.length === corpusEntries.length) {
      engine = `${queryEmb.model} (Neural Embeddings API)`;
      scored = corpusEntries
        .map((entry, idx) => ({
          ...entry,
          score: denseCosine(queryEmb.embedding, docEmbs.embeddings[idx]),
          sharedTerms: tfidfScored[idx].sharedTerms,
        }))
        .sort((a, b) => b.score - a.score);
    }

    const best = scored[0];
    const similarSubdomains = scored
      .filter((s) => s.score > 0.02)
      .slice(0, 6)
      .map((s) => ({
        subdomainId: s.subdomainId,
        subdomainName: s.subdomainName,
        domainId: s.domainId,
        domainName: s.domainName,
        domainShort: s.domainShort,
        score: Number(s.score.toFixed(4)),
        sharedTerms: s.sharedTerms,
      }));

    return NextResponse.json({
      engine,
      paper: {
        id: `custom:${Date.now()}`,
        title,
        authors: fetched.authors || "User Submitted",
        year: fetched.year || new Date().getFullYear(),
        publisher: fetched.publisher || "Added Resource",
        doi: fetched.doi,
        url: rawUrl || undefined,
        abstract: abstract || `Classified into ${best.domainName} → ${best.subdomainName}.`,
      },
      classification: {
        domainId: best.domainId,
        domainName: best.domainName,
        domainShort: best.domainShort,
        domainColor: best.domainColor,
        subdomainId: best.subdomainId,
        subdomainName: best.subdomainName,
        confidence: Math.min(99, Math.round(best.score * 220)),
        rawScore: Number(best.score.toFixed(4)),
        sharedTerms: best.sharedTerms,
      },
      similarSubdomains,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Classification failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
