"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  FilePlus2,
  Loader2,
  Sparkles,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import type { MatrixExtractionResult, Paper } from "@/types/project";

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const err = (payload as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

export default function SynthesisMatrix() {
  const { project, updateProject, addPaper, removePaper, setActiveTab } =
    useProject();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState("");
  const [authorsInput, setAuthorsInput] = useState("");
  const [yearInput, setYearInput] = useState(String(new Date().getFullYear()));
  const [doi, setDoi] = useState("");
  const [abstract, setAbstract] = useState("");
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileNote(null);
    setFormError(null);

    const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    if (!title.trim()) {
      setTitle(baseName);
    }

    if (file.name.toLowerCase().endsWith(".txt")) {
      try {
        const text = await file.text();
        setAbstract(text.slice(0, 6000));
        setFileNote(`Loaded text from ${file.name}. Review before adding.`);
      } catch {
        setFileNote(`Could not read ${file.name}. Paste the abstract below.`);
      }
    } else {
      setFileNote(
        `Selected ${file.name}. Browser-side PDF parsing is skipped—paste the abstract or key excerpt below.`
      );
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAddLocalPaper = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanAbstract = abstract.trim();

    if (!cleanTitle) {
      setFormError("Paper title is required.");
      return;
    }
    if (!cleanAbstract) {
      setFormError("Paste an abstract or key excerpt so the matrix can extract findings.");
      return;
    }

    const parsedYear = Number.parseInt(yearInput, 10);
    const authors = authorsInput
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);

    const newPaper: Paper = {
      id: `upload-${Date.now()}`,
      title: cleanTitle,
      authors: authors.length > 0 ? authors : ["Local Author"],
      year:
        Number.isFinite(parsedYear) && parsedYear > 1800
          ? parsedYear
          : new Date().getFullYear(),
      doi: doi.trim() || undefined,
      abstract: cleanAbstract,
      source: "upload",
    };

    addPaper(newPaper);
    setTitle("");
    setAuthorsInput("");
    setYearInput(String(new Date().getFullYear()));
    setDoi("");
    setAbstract("");
    setFileNote(null);
    setFormError(null);
    setShowAddForm(false);
  };

  const handleExtractMatrix = async () => {
    if (project.papers.length === 0) {
      setExtractError("Add at least one paper before running extraction.");
      return;
    }

    setIsExtracting(true);
    setExtractError(null);

    try {
      const response = await fetch("/api/extract-matrix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ papers: project.papers }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            data,
            `Matrix extraction failed (HTTP ${response.status}).`
          )
        );
      }

      const result = data as MatrixExtractionResult;
      const rowsById = new Map(
        (result.rows || []).map((row) => [row.paperId, row])
      );

      const updatedPapers = project.papers.map((paper) => {
        const extracted = rowsById.get(paper.id);
        if (!extracted) return paper;
        return {
          ...paper,
          matrix: {
            methodology: extracted.methodology,
            sampleSize: extracted.sampleSize,
            keyFinding: extracted.keyFinding,
            limitations: extracted.limitations,
          },
        };
      });

      updateProject({
        papers: updatedPapers,
        conflictSummary: result.conflictSummary || "",
      });
    } catch (error) {
      setExtractError(
        error instanceof Error
          ? error.message
          : "Unable to extract synthesis matrix right now."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#3730A3]">
            Step 2 · Evidence Comparison
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#18181B]">
            Synthesis Matrix
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
            Compare methods, sample sizes, key findings, and limitations side by
            side—and surface disagreements across your sources.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#18181B] transition-colors hover:border-[#3730A3]/40 hover:text-[#3730A3]"
          >
            <FilePlus2 className="h-4 w-4" />
            {showAddForm ? "Close Form" : "Add Local Paper"}
          </button>

          <button
            type="button"
            onClick={handleExtractMatrix}
            disabled={isExtracting || project.papers.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Extract Matrix & Conflicts
              </>
            )}
          </button>
        </div>
      </header>

      {extractError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{extractError}</span>
        </div>
      )}

      {/* Local Paper Upload / Paste Panel */}
      {showAddForm && (
        <section className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                Add a Local Paper or Abstract
              </h2>
              <p className="text-xs text-[#52525B]">
                Import a <code className="rounded bg-[#FAF9F6] px-1">.txt</code>{" "}
                file directly or pick a{" "}
                <code className="rounded bg-[#FAF9F6] px-1">.pdf</code> and
                paste its abstract.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.pdf"
                onChange={handleFileChange}
                className="hidden"
                id="local-paper-file"
              />
              <label
                htmlFor="local-paper-file"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:border-[#3730A3]/40 hover:bg-[#EEF2FF] hover:text-[#3730A3]"
              >
                <Upload className="h-3.5 w-3.5" />
                Choose .txt / .pdf
              </label>
            </div>
          </div>

          {fileNote && (
            <p className="mt-3 rounded-lg border border-[#3730A3]/20 bg-[#EEF2FF] px-3 py-2 text-xs text-[#3730A3]">
              {fileNote}
            </p>
          )}

          {formError && (
            <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </p>
          )}

          <form onSubmit={handleAddLocalPaper} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#18181B]">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Paper title"
                  className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#18181B]">
                  Authors (comma-separated)
                </label>
                <input
                  type="text"
                  value={authorsInput}
                  onChange={(event) => setAuthorsInput(event.target.value)}
                  placeholder="A. Smith, B. Lee"
                  className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#18181B]">
                    Year
                  </label>
                  <input
                    type="number"
                    value={yearInput}
                    onChange={(event) => setYearInput(event.target.value)}
                    min={1900}
                    max={2100}
                    className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#18181B]">
                    DOI (optional)
                  </label>
                  <input
                    type="text"
                    value={doi}
                    onChange={(event) => setDoi(event.target.value)}
                    placeholder="10.xxxx/..."
                    className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#18181B]">
                Abstract or Excerpt
              </label>
              <textarea
                rows={4}
                value={abstract}
                onChange={(event) => setAbstract(event.target.value)}
                placeholder="Paste the paper abstract or key methods/results excerpt…"
                className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-sm leading-relaxed text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#3730A3] px-4 py-2 text-xs font-medium text-white hover:bg-[#312E81]"
              >
                Save to Matrix
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Conflict Summary Callout */}
      {project.conflictSummary && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                Cross-Paper Conflicts & Tensions
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#52525B]">
                {project.conflictSummary}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Table */}
      {project.papers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-white px-6 py-16 text-center">
          <Table2 className="h-8 w-8 text-[#52525B]/60" />
          <h3 className="mt-3 font-serif text-lg font-medium text-[#18181B]">
            Your matrix is empty
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-[#52525B]">
            Add peer-reviewed papers from Gap Scoper or paste a local abstract
            to begin building your synthesis table.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("gap")}
            className="mt-5 rounded-lg bg-[#3730A3] px-4 py-2 text-xs font-medium text-white hover:bg-[#312E81]"
          >
            Go to Gap Scoper
          </button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-sm">
              <thead className="bg-[#FAF9F6]">
                <tr>
                  <th className="min-w-[260px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Paper
                  </th>
                  <th className="min-w-[160px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Methodology
                  </th>
                  <th className="min-w-[120px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Sample Size
                  </th>
                  <th className="min-w-[230px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Key Finding
                  </th>
                  <th className="min-w-[200px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Limitations
                  </th>
                  <th className="w-12 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {project.papers.map((paper) => {
                  const doiHref = paper.doi
                    ? paper.doi.startsWith("http")
                      ? paper.doi
                      : `https://doi.org/${paper.doi.replace(/^doi:\s*/i, "")}`
                    : null;
                  const authorLabel =
                    paper.authors.length > 2
                      ? `${paper.authors.slice(0, 2).join(", ")} et al.`
                      : paper.authors.join(", ");

                  return (
                    <tr
                      key={paper.id}
                      className="align-top transition-colors hover:bg-[#FAF9F6]/70"
                    >
                      <td className="px-4 py-4">
                        <p className="font-serif font-medium leading-snug text-[#18181B]">
                          {paper.title}
                        </p>
                        <p className="mt-1 text-xs text-[#52525B]">
                          {authorLabel} · {paper.year || "n.d."}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-1.5 py-0.5 text-[11px] font-medium text-[#52525B]">
                            {(
                              {
                                openalex: "OpenAlex",
                                crossref: "Crossref",
                                arxiv: "arXiv",
                                semanticscholar: "Semantic Scholar",
                                pubmed: "PubMed",
                                upload: "Local",
                              } as const
                            )[paper.source]}
                          </span>
                          {doiHref && (
                            <a
                              href={doiHref}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#3730A3] hover:underline"
                            >
                              DOI
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-[#18181B]">
                        {paper.matrix?.methodology || (
                          <span className="italic text-[#52525B]/70">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-[#18181B]">
                        {paper.matrix?.sampleSize || (
                          <span className="italic text-[#52525B]/70">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-[#18181B]">
                        {paper.matrix?.keyFinding || (
                          <span className="italic text-[#52525B]/70">
                            Run extraction to populate
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-[#52525B]">
                        {paper.matrix?.limitations || (
                          <span className="italic text-[#52525B]/70">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => removePaper(paper.id)}
                          aria-label={`Remove ${paper.title}`}
                          title="Remove from matrix"
                          className="rounded-md p-1.5 text-[#52525B] transition-colors hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
