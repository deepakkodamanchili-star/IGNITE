"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  FilePlus2,
  GitCompareArrows,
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
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = event.target.files ? Array.from(event.target.files) : [];
    if (fileList.length === 0) return;

    setFileNote(null);
    setFormError(null);

    const pdfFiles = fileList.filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    if (pdfFiles.length > 0) {
      setIsParsingPdf(true);
      try {
        const fd = new FormData();
        pdfFiles.forEach((f) => fd.append("files", f));
        const res = await fetch("/api/parse-pdf", { method: "POST", body: fd });
        const data = (await res.json()) as {
          papers?: Paper[];
          duplicatesRemoved?: number;
          errors?: Array<{ file: string; error: string }>;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? "PDF parsing failed");
        const parsed = Array.isArray(data.papers) ? data.papers : [];
        parsed.forEach((p) => addPaper(p));
        const dupNote = data.duplicatesRemoved
          ? ` (${data.duplicatesRemoved} duplicate${data.duplicatesRemoved === 1 ? "" : "s"} skipped)`
          : "";
        const errNote = data.errors?.length
          ? ` · ${data.errors.length} failed`
          : "";
        setFileNote(
          `Extracted ${parsed.length} PDF paper${parsed.length === 1 ? "" : "s"} into the matrix${dupNote}${errNote}.`
        );
      } catch (err) {
        setFormError(err instanceof Error ? err.message : "Failed to parse PDFs");
      } finally {
        setIsParsingPdf(false);
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const file = fileList[0];
    const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    if (!title.trim()) {
      setTitle(baseName);
    }

    if (file.name.toLowerCase().endsWith(".txt") || file.name.toLowerCase().endsWith(".md")) {
      try {
        const text = await file.text();
        setAbstract(text.slice(0, 6000));
        setFileNote(`Loaded text from ${file.name}. Review before adding.`);
      } catch {
        setFileNote(`Could not read ${file.name}. Paste the abstract below.`);
      }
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
            datasets: extracted.datasets,
            sampleSize: extracted.sampleSize,
            keyFinding: extracted.keyFinding,
            conclusions: extracted.conclusions,
            limitations: extracted.limitations,
            supportingPassages: Array.isArray(extracted.supportingPassages)
              ? extracted.supportingPassages
              : undefined,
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
          {project.papers.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setShowCompare((prev) => {
                  const next = !prev;
                  if (next) {
                    if (!compareA) setCompareA(project.papers[0].id);
                    if (!compareB) setCompareB(project.papers[1].id);
                  }
                  return next;
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#18181B] transition-colors hover:border-[#3730A3]/40 hover:text-[#3730A3]"
            >
              <GitCompareArrows className="h-4 w-4" />
              {showCompare ? "Hide Compare" : "Compare 2 Papers"}
            </button>
          )}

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

      {showCompare && project.papers.length >= 2 && (() => {
        const paperA = project.papers.find((p) => p.id === compareA) ?? project.papers[0];
        const paperB = project.papers.find((p) => p.id === compareB) ?? project.papers[1];
        const compareRows: Array<{ label: string; a: string; b: string }> = [
          { label: "Abstract / Excerpt", a: paperA.abstract, b: paperB.abstract },
          { label: "Methodology", a: paperA.matrix?.methodology || "Run extraction to populate", b: paperB.matrix?.methodology || "Run extraction to populate" },
          { label: "Datasets", a: paperA.matrix?.datasets || "Not specified in supplied text", b: paperB.matrix?.datasets || "Not specified in supplied text" },
          { label: "Sample Size", a: paperA.matrix?.sampleSize || "Not extracted", b: paperB.matrix?.sampleSize || "Not extracted" },
          { label: "Key Finding / Results", a: paperA.matrix?.keyFinding || "Not extracted", b: paperB.matrix?.keyFinding || "Not extracted" },
          { label: "Conclusions", a: paperA.matrix?.conclusions || "Not specified in supplied text", b: paperB.matrix?.conclusions || "Not specified in supplied text" },
          { label: "Limitations", a: paperA.matrix?.limitations || "Not extracted", b: paperB.matrix?.limitations || "Not extracted" },
        ];
        return (
          <section className="rounded-xl border border-[#3730A3]/25 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                  Side-by-Side Comparison
                </h2>
                <p className="text-xs text-[#52525B]">
                  Compare any two papers directly with their extracted fields and supporting passages.
                </p>
              </div>
              {isParsingPdf && (
                <span className="inline-flex items-center gap-1 text-xs text-[#3730A3]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Parsing PDFs…
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <select
                value={paperA.id}
                onChange={(e) => setCompareA(e.target.value)}
                aria-label="Select first paper"
                className="rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B]"
              >
                {project.papers.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <select
                value={paperB.id}
                onChange={(e) => setCompareB(e.target.value)}
                aria-label="Select second paper"
                className="rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B]"
              >
                {project.papers.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            <div className="divide-y divide-[#E4E4E7] rounded-lg border border-[#E4E4E7]">
              {compareRows.map((row) => (
                <div key={row.label} className="grid grid-cols-1 md:grid-cols-2">
                  <div className="p-3 md:border-r md:border-[#E4E4E7]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#52525B]">
                      {row.label} · A
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#18181B]">
                      {row.a}
                    </p>
                  </div>
                  <div className="border-t border-[#E4E4E7] p-3 md:border-t-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#52525B]">
                      {row.label} · B
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#18181B]">
                      {row.b}
                    </p>
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-1 md:grid-cols-2 bg-[#FAF9F6]">
                <div className="p-3 md:border-r md:border-[#E4E4E7]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3730A3]">
                    Supporting Passages · A
                  </p>
                  {paperA.matrix?.supportingPassages?.length ? (
                    <ul className="mt-1.5 space-y-1.5 text-xs italic text-[#18181B]">
                      {paperA.matrix.supportingPassages.map((q, i) => (
                        <li key={i} className="border-l-2 border-[#3730A3]/40 pl-2">&ldquo;{q}&rdquo;</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-[#52525B]">Run extraction to quote passages.</p>
                  )}
                </div>
                <div className="border-t border-[#E4E4E7] p-3 md:border-t-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3730A3]">
                    Supporting Passages · B
                  </p>
                  {paperB.matrix?.supportingPassages?.length ? (
                    <ul className="mt-1.5 space-y-1.5 text-xs italic text-[#18181B]">
                      {paperB.matrix.supportingPassages.map((q, i) => (
                        <li key={i} className="border-l-2 border-[#3730A3]/40 pl-2">&ldquo;{q}&rdquo;</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-[#52525B]">Run extraction to quote passages.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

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
                accept=".txt,.md,.pdf"
                multiple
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
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-100/90 dark:bg-slate-900">
                <tr>
                  <th className="min-w-[260px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Paper
                  </th>
                  <th className="min-w-[160px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Methodology
                  </th>
                  <th className="min-w-[140px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Datasets
                  </th>
                  <th className="min-w-[120px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Sample Size
                  </th>
                  <th className="min-w-[230px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Key Finding
                  </th>
                  <th className="min-w-[180px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    Conclusions
                  </th>
                  <th className="min-w-[200px] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Limitations
                  </th>
                  <th className="w-12 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {project.papers.map((paper, rowIndex) => {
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
                      className={`align-top transition-colors hover:bg-indigo-50/40 dark:hover:bg-slate-900/80 ${
                        rowIndex % 2 === 1
                          ? "bg-slate-50/70 dark:bg-slate-900/40"
                          : "bg-white dark:bg-slate-950"
                      }`}
                    >
                      <td className="px-4 py-4">
                        <p className="font-serif font-medium leading-snug text-slate-900 dark:text-slate-100">
                          {paper.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {authorLabel} · {paper.year || "n.d."}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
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
                              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
                            >
                              DOI
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {paper.matrix?.methodology || (
                          <span className="italic text-slate-400">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {paper.matrix?.datasets || (
                          <span className="italic text-slate-400">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                        {paper.matrix?.sampleSize || (
                          <span className="italic font-normal text-slate-400">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {paper.matrix?.keyFinding || (
                          <span className="italic text-slate-400">
                            Run extraction to populate
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {paper.matrix?.conclusions || (
                          <span className="italic text-slate-400">
                            Not extracted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {paper.matrix?.limitations || (
                          <span className="italic text-slate-400">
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
