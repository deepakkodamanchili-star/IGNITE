// TypeScript port of sklearn's TfidfVectorizer(stop_words='english') + cosine_similarity deduplication.
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "he",
  "in", "is", "it", "its", "of", "on", "or", "that", "the", "to", "was", "were",
  "will", "with", "this", "these", "those", "their", "they", "them", "there",
  "been", "being", "but", "can", "could", "did", "do", "does", "had", "have",
  "into", "may", "might", "more", "most", "no", "not", "only", "other", "our",
  "out", "over", "should", "some", "such", "than", "then", "through", "under",
  "up", "used", "using", "very", "what", "when", "where", "which", "while",
  "who", "will", "would", "applied", "helps",
]);

export const DEFAULT_DEDUP_THRESHOLD = 0.5;

export interface DuplicateMatch {
  duplicateTitle: string;
  originalTitle: string;
  similarity: number; // Percentage rounded to 2 decimal places (0..100)
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function buildTfIdfVectors(texts: string[]): Map<string, number>[] {
  const docFreq = new Map<string, number>();
  const tfs = texts.map((text) => {
    const tf = new Map<string, number>();
    for (const token of tokenize(text)) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    for (const term of tf.keys()) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
    return tf;
  });

  const n = texts.length;
  return tfs.map((tf) => {
    const vec = new Map<string, number>();
    for (const [term, count] of tf.entries()) {
      const df = docFreq.get(term) ?? 0;
      // Smooth IDF matching scikit-learn default (smooth_idf=True)
      const idf = Math.log((1 + n) / (1 + df)) + 1;
      vec.set(term, count * idf);
    }
    return vec;
  });
}

function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>
): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, wa] of a.entries()) {
    normA += wa * wa;
    const wb = b.get(term);
    if (wb) dot += wa * wb;
  }
  for (const wb of b.values()) normB += wb * wb;
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export function deduplicatePapers<
  T extends { title: string; abstract?: string }
>(
  papers: T[],
  threshold = DEFAULT_DEDUP_THRESHOLD
): { unique: T[]; duplicates: DuplicateMatch[] } {
  if (papers.length <= 1) return { unique: [...papers], duplicates: [] };

  const texts = papers.map((p) =>
    (p.abstract && p.abstract.trim().length > 0 ? p.abstract : p.title).trim()
  );
  const vectors = buildTfIdfVectors(texts);

  const uniqueIndices: number[] = [];
  const duplicates: DuplicateMatch[] = [];

  for (let i = 0; i < papers.length; i++) {
    let isDuplicate = false;
    for (const j of uniqueIndices) {
      const sim = cosineSimilarity(vectors[i], vectors[j]);
      if (sim >= threshold) {
        duplicates.push({
          duplicateTitle: papers[i].title,
          originalTitle: papers[j].title,
          similarity: Math.round(sim * 10000) / 100,
        });
        isDuplicate = true;
        break;
      }
    }
    if (!isDuplicate) uniqueIndices.push(i);
  }

  return {
    unique: uniqueIndices.map((idx) => papers[idx]),
    duplicates,
  };
}

export function findDuplicatePaper(
  candidate: { title: string; abstract?: string },
  existing: Array<{ title: string; abstract?: string }>,
  threshold = DEFAULT_DEDUP_THRESHOLD
): DuplicateMatch | null {
  if (existing.length === 0) return null;
  const result = deduplicatePapers([...existing, candidate], threshold);
  return (
    result.duplicates.find((d) => d.duplicateTitle === candidate.title) ?? null
  );
}
