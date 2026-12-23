import { deduplicatePapers } from "@/lib/deduplicate";
import type { Paper } from "@/types/project";

const USER_AGENT = "ScholarIDE/1.0 (mailto:team@scholaride.app)";
const PROVIDER_TIMEOUT_MS = 7000;

interface OpenAlexAuthorship {
  author?: {
    display_name?: string | null;
  } | null;
}

interface OpenAlexWork {
  id?: string | null;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  doi?: string | null;
  authorships?: OpenAlexAuthorship[] | null;
  abstract_inverted_index?: Record<string, number[]> | null;
  open_access?: { oa_url?: string | null } | null;
  best_oa_location?: {
    pdf_url?: string | null;
    landing_page_url?: string | null;
  } | null;
}

interface CrossrefAuthor {
  given?: string;
  family?: string;
}

interface CrossrefItem {
  DOI?: string;
  title?: string[];
  abstract?: string;
  author?: CrossrefAuthor[];
  issued?: { "date-parts"?: number[][] };
  URL?: string;
}

interface SemanticScholarPaper {
  paperId?: string;
  title?: string | null;
  abstract?: string | null;
  year?: number | null;
  authors?: Array<{ name?: string | null }> | null;
  externalIds?: { DOI?: string | null } | null;
  openAccessPdf?: { url?: string | null } | null;
  url?: string | null;
}

export function reconstructAbstract(
  invertedIndex?: Record<string, number[]> | null
): string {
  if (!invertedIndex || typeof invertedIndex !== "object") return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === "number" && pos >= 0 && Number.isInteger(pos)) {
        words[pos] = word;
      }
    }
  }
  return words.filter((w): w is string => typeof w === "string").join(" ").trim();
}

function cleanDoi(rawDoi?: string | null): string | undefined {
  if (!rawDoi) return undefined;
  const cleaned = rawDoi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return cleaned.length > 0 ? cleaned : undefined;
}

function stripXml(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? stripXml(match[1]) : "";
}

async function fetchOpenAlex(query: string): Promise<Paper[]> {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=6&filter=has_abstract:true&mailto=team@scholaride.app`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);

  const data = (await res.json()) as { results?: OpenAlexWork[] };
  return (Array.isArray(data.results) ? data.results : [])
    .map((work, index): Paper | null => {
      const abstract = reconstructAbstract(work.abstract_inverted_index);
      const title = (work.title ?? work.display_name ?? "").trim();
      if (!title || !abstract) return null;

      const authors = Array.isArray(work.authorships)
        ? work.authorships
            .map((a) => a.author?.display_name?.trim() ?? "")
            .filter(Boolean)
        : [];
      const year =
        typeof work.publication_year === "number" &&
        Number.isFinite(work.publication_year)
          ? work.publication_year
          : 0;
      const rawId = work.id?.trim() ?? "";
      const idMatch = rawId.match(/\/(W\d+)$/i);
      const doi = cleanDoi(work.doi);
      const openAccessUrl =
        work.open_access?.oa_url?.trim() ||
        work.best_oa_location?.pdf_url?.trim() ||
        work.best_oa_location?.landing_page_url?.trim() ||
        undefined;

      return {
        id: idMatch ? idMatch[1] : rawId || `openalex-${index}`,
        title,
        authors,
        year,
        ...(doi ? { doi } : {}),
        abstract,
        ...(openAccessUrl ? { openAccessUrl } : {}),
        source: "openalex",
      };
    })
    .filter((p): p is Paper => p !== null);
}

async function fetchCrossref(query: string): Promise<Paper[]> {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=6&filter=has-abstract:true&mailto=team@scholaride.app`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Crossref ${res.status}`);

  const data = (await res.json()) as { message?: { items?: CrossrefItem[] } };
  const items = Array.isArray(data.message?.items) ? data.message.items : [];
  return items
    .map((item, index): Paper | null => {
      const title = item.title?.[0]?.trim() ?? "";
      const abstract = item.abstract ? stripXml(item.abstract) : "";
      if (!title || !abstract) return null;

      const authors = Array.isArray(item.author)
        ? item.author
            .map((a) => [a.given, a.family].filter(Boolean).join(" ").trim())
            .filter(Boolean)
        : [];
      const year = item.issued?.["date-parts"]?.[0]?.[0] ?? 0;
      const doi = cleanDoi(item.DOI);

      return {
        id: doi ?? `crossref-${index}`,
        title,
        authors,
        year,
        ...(doi ? { doi } : {}),
        abstract,
        ...(item.URL ? { openAccessUrl: item.URL } : {}),
        source: "crossref",
      };
    })
    .filter((p): p is Paper => p !== null);
}

async function fetchArxiv(query: string): Promise<Paper[]> {
  const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=6`;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`arXiv ${res.status}`);

  const xml = await res.text();
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  return entries
    .map((entry, index): Paper | null => {
      const title = extractTag(entry, "title");
      const abstract = extractTag(entry, "summary");
      if (!title || !abstract) return null;

      const idUrl = extractTag(entry, "id");
      const arxivId = idUrl.split("/abs/")[1]?.trim() || `arxiv-${index}`;
      const published = extractTag(entry, "published");
      const yearMatch = published.match(/^(\d{4})/);
      const year = yearMatch ? Number(yearMatch[1]) : 0;

      const authorMatches = [...entry.matchAll(/<name[^>]*>([\s\S]*?)<\/name>/gi)];
      const authors = authorMatches.map((m) => stripXml(m[1])).filter(Boolean);
      const doi = cleanDoi(extractTag(entry, "arxiv:doi"));

      return {
        id: `arxiv:${arxivId}`,
        title,
        authors,
        year,
        ...(doi ? { doi } : {}),
        abstract,
        ...(idUrl ? { openAccessUrl: idUrl } : {}),
        source: "arxiv",
      };
    })
    .filter((p): p is Paper => p !== null);
}

async function fetchSemanticScholar(query: string): Promise<Paper[]> {
  const fields = "paperId,title,abstract,year,authors,externalIds,openAccessPdf,url";
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=6&fields=${fields}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Semantic Scholar ${res.status}`);

  const data = (await res.json()) as { data?: SemanticScholarPaper[] };
  return (Array.isArray(data.data) ? data.data : [])
    .map((item, index): Paper | null => {
      const title = item.title?.trim() ?? "";
      const abstract = item.abstract?.trim() ?? "";
      if (!title || !abstract) return null;

      const authors = Array.isArray(item.authors)
        ? item.authors.map((a) => a.name?.trim() ?? "").filter(Boolean)
        : [];
      const doi = cleanDoi(item.externalIds?.DOI);
      const openAccessUrl =
        item.openAccessPdf?.url?.trim() || item.url?.trim() || undefined;

      return {
        id: item.paperId ? `s2:${item.paperId}` : `s2-${index}`,
        title,
        authors,
        year: typeof item.year === "number" ? item.year : 0,
        ...(doi ? { doi } : {}),
        abstract,
        ...(openAccessUrl ? { openAccessUrl } : {}),
        source: "semanticscholar",
      };
    })
    .filter((p): p is Paper => p !== null);
}

async function fetchPubMed(query: string): Promise<Paper[]> {
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmax=6&retmode=json`;
  const searchRes = await fetch(searchUrl, {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!searchRes.ok) throw new Error(`PubMed search ${searchRes.status}`);

  const searchData = (await searchRes.json()) as {
    esearchresult?: { idlist?: string[] };
  };
  const ids = searchData.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const fetchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${ids.join(",")}&retmode=xml`;
  const fetchRes = await fetch(fetchUrl, {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!fetchRes.ok) throw new Error(`PubMed fetch ${fetchRes.status}`);

  const xml = await fetchRes.text();
  const articles = xml.match(/<PubmedArticle>[\s\S]*?<\/PubmedArticle>/gi) ?? [];
  return articles
    .map((article, index): Paper | null => {
      const title = extractTag(article, "ArticleTitle");
      const abstractParts = [
        ...article.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/gi),
      ].map((m) => stripXml(m[1]));
      const abstract = abstractParts.join(" ").trim();
      if (!title || !abstract) return null;

      const pmid = extractTag(article, "PMID") || `pm-${index}`;
      const yearText =
        extractTag(article, "PubDate").match(/\b(19|20)\d{2}\b/)?.[0] ?? "0";
      const doiMatch = article.match(
        /<ArticleId[^>]*IdType="doi"[^>]*>([\s\S]*?)<\/ArticleId>/i
      );
      const doi = doiMatch ? cleanDoi(stripXml(doiMatch[1])) : undefined;

      const authorMatches = [
        ...article.matchAll(/<Author[^>]*>([\s\S]*?)<\/Author>/gi),
      ];
      const authors = authorMatches
        .map((m) => {
          const fore = extractTag(m[1], "ForeName");
          const last = extractTag(m[1], "LastName");
          return [fore, last].filter(Boolean).join(" ").trim();
        })
        .filter(Boolean);

      return {
        id: `pmid:${pmid}`,
        title,
        authors,
        year: Number(yearText),
        ...(doi ? { doi } : {}),
        abstract,
        openAccessUrl: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        source: "pubmed",
      };
    })
    .filter((p): p is Paper => p !== null);
}

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export async function searchOpenAlexPapers(query: string): Promise<Paper[]> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return [];

  const settled = await Promise.allSettled([
    fetchOpenAlex(trimmedQuery),
    fetchCrossref(trimmedQuery),
    fetchArxiv(trimmedQuery),
    fetchSemanticScholar(trimmedQuery),
    fetchPubMed(trimmedQuery),
  ]);

  const combined: Paper[] = [];
  const seenDois = new Set<string>();
  const seenTitles = new Set<string>();

  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    for (const paper of result.value) {
      const doiKey = paper.doi?.toLowerCase();
      const titleKey = normalizeTitle(paper.title);
      if (doiKey && seenDois.has(doiKey)) continue;
      if (titleKey && seenTitles.has(titleKey)) continue;
      if (doiKey) seenDois.add(doiKey);
      if (titleKey) seenTitles.add(titleKey);
      combined.push(paper);
    }
  }

  const { unique } = deduplicatePapers(combined, 0.5);
  return unique.slice(0, 16);
}
