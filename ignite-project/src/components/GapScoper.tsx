"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  Network,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import { KNOWLEDGE_DOMAINS } from "@/lib/knowledgeBase";
import type { GapAnalysisResult, Paper, SuggestedQuestion } from "@/types/project";

function truncateAbstract(text: string, maxLength = 240): string {
  if (!text) return "No abstract available for this paper.";
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

function getSaturationStyles(score: "Low" | "Moderate" | "High") {
  switch (score) {
    case "Low":
      return {
        badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-600",
      };
    case "Moderate":
      return {
        badge: "border-amber-200 bg-amber-50 text-amber-800",
        dot: "bg-amber-600",
      };
    case "High":
      return {
        badge: "border-rose-200 bg-rose-50 text-rose-800",
        dot: "bg-rose-600",
      };
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const err = (payload as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

export default function GapScoper() {
  const { project, updateProject, addPaper, removePaper, setActiveTab } =
    useProject();

  const [query, setQuery] = useState(project.topic || "");
  const [results, setResults] = useState<Paper[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [suggestedQuestions, setSuggestedQuestions] = useState<
    SuggestedQuestion[]
  >([]);
  const [papersAnalyzed, setPapersAnalyzed] = useState<number | null>(null);
  const [collectionLimits, setCollectionLimits] = useState<string>("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [kbDomain, setKbDomain] = useState<string>("all");
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [kgAddingIds, setKgAddingIds] = useState<Record<string, boolean>>({});
  const [kgAddedTitles, setKgAddedTitles] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("scholaride_custom_kg_papers");
      if (!raw) return;
      const list = JSON.parse(raw) as Array<{ title?: string }>;
      if (Array.isArray(list)) {
        setKgAddedTitles(
          new Set(
            list
              .map((item) => item.title?.trim().toLowerCase())
              .filter((t): t is string => Boolean(t))
          )
        );
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleAddToKnowledgeGraph = async (paper: Paper) => {
    const titleKey = paper.title.trim().toLowerCase();
    if (kgAddedTitles.has(titleKey)) {
      setActiveTab("graph");
      return;
    }
    setKgAddingIds((prev) => ({ ...prev, [paper.id]: true }));
    try {
      const url = paper.doi
        ? paper.doi.startsWith("http")
          ? paper.doi
          : `https://doi.org/${paper.doi.replace(/^doi:\s*/i, "")}`
        : paper.openAccessUrl ?? "";
      const rawExisting = window.localStorage.getItem("scholaride_custom_kg_papers");
      const existingList = rawExisting
        ? (JSON.parse(rawExisting) as Array<{ title: string; abstract?: string }>)
        : [];
      const response = await fetch("/api/classify-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          title: paper.title,
          text: paper.abstract,
          existingPapers: Array.isArray(existingList)
            ? existingList.map((item) => ({
                title: item.title,
                abstract: item.abstract ?? "",
              }))
            : [],
        }),
      });
      const data = (await response.json()) as {
        paper?: Record<string, unknown>;
        classification?: Record<string, unknown>;
        engine?: string;
        similarSubdomains?: unknown[];
        error?: string;
      };
      if (!response.ok || !data.paper || !data.classification) {
        throw new Error(data.error ?? "Failed to classify paper");
      }
      const entry = {
        ...data.paper,
        ...data.classification,
        authors:
          paper.authors.length > 0
            ? paper.authors.slice(0, 3).join(", ")
            : (data.paper.authors as string) || "Unknown authors",
        year: paper.year || (data.paper.year as number) || new Date().getFullYear(),
        engine: data.engine ?? "TF-IDF + Cosine Similarity",
        similarSubdomains: data.similarSubdomains ?? [],
      };
      const raw = window.localStorage.getItem("scholaride_custom_kg_papers");
      const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
      window.localStorage.setItem(
        "scholaride_custom_kg_papers",
        JSON.stringify([entry, ...(Array.isArray(existing) ? existing : [])])
      );
      setKgAddedTitles((prev) => new Set(prev).add(titleKey));
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Failed to add paper to Knowledge Graph"
      );
    } finally {
      setKgAddingIds((prev) => ({ ...prev, [paper.id]: false }));
    }
  };

  const savedPaperIds = useMemo(
    () => new Set(project.papers.map((paper) => paper.id)),
    [project.papers]
  );

  const activePapers = results.length > 0 ? results : project.papers;

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchError("Enter a research topic to search OpenAlex.");
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setAnalysisError(null);
    updateProject({ topic: trimmed });

    try {
      const response = await fetch("/api/search-papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            data,
            `Paper search failed (HTTP ${response.status}).`
          )
        );
      }

      const papers =
        data &&
        typeof data === "object" &&
        "papers" in data &&
        Array.isArray((data as { papers?: unknown }).papers)
          ? ((data as { papers: Paper[] }).papers ?? [])
          : [];

      setResults(papers);
      setHasSearched(true);
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Unable to fetch papers right now."
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleAnalyzeGap = async () => {
    const topicToAnalyze = query.trim() || project.topic.trim();
    if (!topicToAnalyze) {
      setAnalysisError("Enter and search a topic before analyzing research gaps.");
      return;
    }
    if (activePapers.length === 0) {
      setAnalysisError(
        "Search for papers or add at least one paper to your matrix first."
      );
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/analyze-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicToAnalyze,
          papers: activePapers,
        }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            data,
            `Gap analysis failed (HTTP ${response.status}).`
          )
        );
      }

      const result = data as GapAnalysisResult;
      setSuggestedQuestions(
        Array.isArray(result.suggestedQuestions)
          ? result.suggestedQuestions
          : []
      );
      setPapersAnalyzed(
        typeof result.papersAnalyzed === "number"
          ? result.papersAnalyzed
          : activePapers.length
      );
      setCollectionLimits(
        typeof result.collectionLimits === "string" && result.collectionLimits.trim()
          ? result.collectionLimits.trim()
          : `Based solely on ${activePapers.length} supplied paper${activePapers.length === 1 ? "" : "s"}. May omit paywalled, non-indexed, or more recent studies.`
      );
      updateProject({
        topic: topicToAnalyze,
        saturationScore: result.saturationScore,
        saturationReason: result.saturationReason,
      });
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Unable to analyze research gaps right now."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLockQuestion = (item: SuggestedQuestion) => {
    updateProject({
      lockedResearchQuestion: item.question,
      saturationScore: project.saturationScore,
      saturationReason: project.saturationReason,
    });
  };

  const toggleMatrixPaper = (paper: Paper) => {
    if (savedPaperIds.has(paper.id)) {
      removePaper(paper.id);
    } else {
      addPaper(paper);
    }
  };

  const handleLoadKnowledgeBase = () => {
    setSearchError(null);
    setAnalysisError(null);

    const selectedDomains =
      kbDomain === "all"
        ? KNOWLEDGE_DOMAINS
        : KNOWLEDGE_DOMAINS.filter((d) => d.id === kbDomain);

    const kbPapers: Paper[] = selectedDomains.flatMap((domain) =>
      domain.subdomains.flatMap((sd) =>
        sd.papers.map((kp) => ({
          id: kp.doi ?? kp.url,
          title: kp.title,
          authors: kp.authors === "See article page" ? [kp.publisher] : [kp.authors],
          year: kp.year,
          ...(kp.doi ? { doi: kp.doi } : {}),
          abstract: `Domain: ${domain.name} · Subdomain: ${sd.name} · Published by ${kp.publisher} (${kp.year}). Keywords: ${sd.keywords.join(", ")}.`,
          openAccessUrl: kp.url,
          source: kp.url.includes("arxiv.org")
            ? ("arxiv" as const)
            : kp.url.includes("pubmed") || kp.url.includes("pmc.ncbi")
            ? ("pubmed" as const)
            : ("crossref" as const),
        }))
      )
    );

    // Also include custom papers saved to Knowledge Graph (localStorage)
    let customMatches: Paper[] = [];
    try {
      const raw = window.localStorage.getItem("scholaride_custom_kg_papers");
      if (raw) {
        const list = JSON.parse(raw) as Array<{
          id: string;
          title: string;
          authors?: string;
          year?: number;
          doi?: string;
          url?: string;
          abstract?: string;
          domainId?: string;
          domainName?: string;
          subdomainName?: string;
        }>;
        if (Array.isArray(list)) {
          customMatches = list
            .filter((item) => kbDomain === "all" || item.domainId === kbDomain)
            .map((item) => ({
              id: item.id,
              title: item.title,
              authors: [item.authors || "Added Resource"],
              year: item.year || new Date().getFullYear(),
              ...(item.doi ? { doi: item.doi } : {}),
              abstract:
                item.abstract ||
                `Domain: ${item.domainName ?? "General"} · Subdomain: ${item.subdomainName ?? "Custom"}.`,
              ...(item.url ? { openAccessUrl: item.url } : {}),
              source: "upload" as const,
            }));
        }
      }
    } catch {
      // Ignore storage errors.
    }

    const merged = [...customMatches, ...kbPapers];
    const domainLabel =
      kbDomain === "all"
        ? "All Knowledge Base Domains"
        : selectedDomains[0]?.name ?? "Knowledge Base";

    setResults(merged);
    setHasSearched(true);
    setSourceLabel(`${domainLabel} (${merged.length} resources)`);
    if (!query.trim()) {
      setQuery(domainLabel);
    }
    updateProject({ topic: query.trim() || domainLabel });
  };

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const saturationStyles = project.saturationScore
    ? getSaturationStyles(project.saturationScore)
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="border-b border-[#E4E4E7] pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-[#3730A3]">
          Step 1 · Literature Discovery
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#18181B]">
          Gap Scoper
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
          Search OpenAlex for peer-reviewed literature, assess topic saturation,
          and lock a specific, gap-backed research question to anchor your
          project.
        </p>
      </header>

      {/* Search Form */}
      <section className="rounded-xl border border-[#E4E4E7] bg-white p-5">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g., spaced repetition in undergraduate engineering courses"
              aria-label="Research topic"
              className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm text-[#18181B] placeholder:text-[#52525B]/70 focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching…
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Search Papers
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleAnalyzeGap}
              disabled={isAnalyzing || activePapers.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#3730A3]/30 bg-[#EEF2FF] px-4 py-2.5 text-sm font-medium text-[#3730A3] transition-colors hover:bg-[#3730A3]/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Research Gap
                </>
              )}
            </button>
          </div>
        </form>

        {/* Knowledge Base Source Option */}
        <div className="mt-3 flex flex-col gap-2 border-t border-[#E4E4E7] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
            <Network className="h-3.5 w-3.5 text-[#3730A3]" />
            <span className="font-medium text-[#18181B]">
              Or scope gaps from Knowledge Base:
            </span>
            <select
              value={kbDomain}
              onChange={(event) => setKbDomain(event.target.value)}
              aria-label="Knowledge Base domain"
              className="rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#3730A3] focus:outline-none"
            >
              <option value="all">All Domains</option>
              {KNOWLEDGE_DOMAINS.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleLoadKnowledgeBase}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#3730A3]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#3730A3] transition-colors hover:bg-[#EEF2FF]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Load KB Resources
            </button>
          </div>
          {sourceLabel && (
            <span className="text-[11px] font-medium text-[#3730A3]">
              Loaded: {sourceLabel}
            </span>
          )}
        </div>

        {searchError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        {analysisError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{analysisError}</span>
          </div>
        )}
      </section>

      {/* Locked Question Banner */}
      {project.lockedResearchQuestion && (
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#3730A3]/25 bg-[#EEF2FF] p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#3730A3]">
              <Lock className="h-3.5 w-3.5" />
              Locked Research Question
            </div>
            <p className="mt-1.5 font-serif text-lg leading-snug text-[#18181B]">
              {project.lockedResearchQuestion}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className="shrink-0 rounded-lg border border-[#3730A3]/30 bg-white px-3.5 py-2 text-xs font-medium text-[#3730A3] transition-colors hover:bg-[#FAF9F6]"
          >
            Continue to Matrix ({project.papers.length})
          </button>
        </section>
      )}

      {/* Gap Analysis Output */}
      {(project.saturationScore || suggestedQuestions.length > 0) && (
        <section className="space-y-4">
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-[#18181B]">
                Topic Saturation Assessment
              </h2>
              {project.saturationScore && saturationStyles && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${saturationStyles.badge}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${saturationStyles.dot}`}
                  />
                  {project.saturationScore} Saturation
                </span>
              )}
            </div>
            {project.saturationReason && (
              <p className="mt-2.5 text-sm leading-relaxed text-[#52525B]">
                {project.saturationReason}
              </p>
            )}
          </div>

          {suggestedQuestions.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {suggestedQuestions.map((item, idx) => {
                const isLocked =
                  project.lockedResearchQuestion === item.question;
                return (
                  <article
                    key={`${item.question}-${idx}`}
                    className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
                      isLocked
                        ? "border-[#3730A3] ring-1 ring-[#3730A3]/20"
                        : "border-[#E4E4E7]"
                    }`}
                  >
                    <div className="space-y-3">
                      <span className="text-xs font-medium uppercase tracking-wider text-[#52525B]">
                        Candidate Question {idx + 1}
                      </span>
                      <h3 className="font-serif text-lg font-medium leading-snug text-[#18181B]">
                        {item.question}
                      </h3>
                      <div className="space-y-2 border-t border-[#E4E4E7] pt-3 text-xs leading-relaxed text-[#52525B]">
                        <p>
                          <span className="font-medium text-[#18181B]">
                            Underrepresented area:
                          </span>{" "}
                          {item.gapIdentified}
                        </p>
                        <p>
                          <span className="font-medium text-[#18181B]">
                            Feasibility:
                          </span>{" "}
                          {item.feasibilityNote}
                        </p>
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-[11px] leading-snug text-amber-900">
                          <p className="font-medium">
                            Based on {papersAnalyzed ?? activePapers.length} analysed paper
                            {(papersAnalyzed ?? activePapers.length) === 1 ? "" : "s"} ·
                            Not a scientifically validated discovery.
                          </p>
                          <p className="mt-0.5 text-amber-800">
                            {collectionLimits ||
                              "Reflects only the supplied paper collection; missing venues, paywalled papers, or newer studies may change this."}
                          </p>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLockQuestion(item)}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                        isLocked
                          ? "bg-[#3730A3] text-white"
                          : "border border-[#E4E4E7] bg-[#FAF9F6] text-[#18181B] hover:border-[#3730A3]/40 hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                      }`}
                    >
                      {isLocked ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Locked
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Lock Research Question
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Results List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#18181B]">
            {results.length > 0
              ? `OpenAlex Results (${results.length})`
              : project.papers.length > 0
              ? `Saved Workspace Papers (${project.papers.length})`
              : "Literature Results"}
          </h2>
          <span className="text-xs text-[#52525B]">
            {project.papers.length} paper{project.papers.length === 1 ? "" : "s"}{" "}
            in matrix
          </span>
        </div>

        {isSearching ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-44 animate-pulse rounded-xl border border-[#E4E4E7] bg-white p-5"
              >
                <div className="h-4 w-3/4 rounded bg-[#E4E4E7]" />
                <div className="mt-3 h-3 w-1/2 rounded bg-[#E4E4E7]/70" />
                <div className="mt-5 space-y-2">
                  <div className="h-3 w-full rounded bg-[#E4E4E7]/60" />
                  <div className="h-3 w-5/6 rounded bg-[#E4E4E7]/60" />
                </div>
              </div>
            ))}
          </div>
        ) : activePapers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-white px-6 py-14 text-center">
            <BookOpen className="h-8 w-8 text-[#52525B]/60" />
            <h3 className="mt-3 font-serif text-lg font-medium text-[#18181B]">
              {hasSearched
                ? "No papers matched that query"
                : "Start with a literature search"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[#52525B]">
              {hasSearched
                ? "Try broadening your terms or using more general academic phrasing."
                : "Enter a topic above to retrieve real papers from OpenAlex, or load the sample project from the top bar."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activePapers.map((paper) => {
              const inMatrix = savedPaperIds.has(paper.id);
              const isExpanded = Boolean(expandedIds[paper.id]);
              const doiHref = paper.doi
                ? paper.doi.startsWith("http")
                  ? paper.doi
                  : `https://doi.org/${paper.doi.replace(/^doi:\s*/i, "")}`
                : null;
              const authorText =
                paper.authors.length > 0
                  ? paper.authors.length > 3
                    ? `${paper.authors.slice(0, 3).join(", ")} et al.`
                    : paper.authors.join(", ")
                  : "Unknown authors";
              const isLongAbstract = (paper.abstract || "").length > 240;

              return (
                <article
                  key={paper.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-5 transition-colors hover:border-[#3730A3]/30"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-lg font-medium leading-snug text-[#18181B]">
                        {paper.title}
                      </h3>
                      <span className="shrink-0 rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                        {paper.year || "n.d."}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-[#52525B]">
                      {authorText}
                    </p>

                    <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
                      {isExpanded
                        ? paper.abstract || "No abstract available for this paper."
                        : truncateAbstract(paper.abstract)}
                    </p>
                    {isLongAbstract && (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(paper.id)}
                        className="mt-1 text-xs font-medium text-[#3730A3] hover:underline"
                      >
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] pt-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {paper.openAccessUrl && (
                        <a
                          href={paper.openAccessUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                        >
                          Open Access
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {doiHref && (
                        <a
                          href={doiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#3730A3] hover:underline"
                        >
                          DOI
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddToKnowledgeGraph(paper)}
                        disabled={Boolean(kgAddingIds[paper.id])}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                          kgAddedTitles.has(paper.title.trim().toLowerCase())
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#3730A3]/40 hover:text-[#3730A3]"
                        }`}
                      >
                        {kgAddingIds[paper.id] ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Adding…
                          </>
                        ) : kgAddedTitles.has(paper.title.trim().toLowerCase()) ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            In Knowledge Graph
                          </>
                        ) : (
                          <>
                            <Network className="h-3.5 w-3.5" />
                            Add to Knowledge Graph
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleMatrixPaper(paper)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          inMatrix
                            ? "border border-[#3730A3]/30 bg-[#EEF2FF] text-[#3730A3] hover:bg-[#3730A3]/15"
                            : "border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#3730A3]/40 hover:text-[#3730A3]"
                        }`}
                      >
                        {inMatrix ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            In Matrix
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Add to Matrix
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
