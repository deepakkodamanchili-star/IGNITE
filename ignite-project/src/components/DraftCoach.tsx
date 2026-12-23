"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileWarning,
  Loader2,
  Quote,
  Sparkles,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import {
  formatAPA,
  formatIEEE,
  formatInTextAPA,
} from "@/lib/citations";
import type { DraftAuditResult, Paper } from "@/types/project";

type CitationStyle = "APA" | "IEEE";

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const err = (payload as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

function getScoreBarColor(score: number): string {
  if (score >= 80) return "bg-emerald-600";
  if (score >= 55) return "bg-amber-500";
  return "bg-rose-600";
}

export default function DraftCoach() {
  const { project, updateProject } = useProject();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [citationStyle, setCitationStyle] = useState<CitationStyle>("APA");
  const [selectedPaperId, setSelectedPaperId] = useState<string>("");
  const [showRefs, setShowRefs] = useState(true);

  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<DraftAuditResult | null>(null);

  const wordCount = useMemo(
    () => countWords(project.draftText || ""),
    [project.draftText]
  );

  const insertCitation = (paper: Paper, index: number) => {
    const snippet =
      citationStyle === "APA" ? formatInTextAPA(paper) : `[${index + 1}]`;
    const textarea = textareaRef.current;
    const currentText = project.draftText || "";

    if (!textarea) {
      updateProject({
        draftText: currentText ? `${currentText} ${snippet}` : snippet,
      });
      return;
    }

    const start = textarea.selectionStart ?? currentText.length;
    const end = textarea.selectionEnd ?? currentText.length;
    const needsLeadingSpace =
      start > 0 && !/[\s(]/.test(currentText.charAt(start - 1));
    const inserted = `${needsLeadingSpace ? " " : ""}${snippet}`;
    const updated =
      currentText.slice(0, start) + inserted + currentText.slice(end);

    updateProject({ draftText: updated });

    requestAnimationFrame(() => {
      textarea.focus();
      const nextCursor = start + inserted.length;
      textarea.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleCitationSelect = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const id = event.target.value;
    setSelectedPaperId("");
    if (!id) return;
    const index = project.papers.findIndex((paper) => paper.id === id);
    if (index >= 0) {
      insertCitation(project.papers[index], index);
    }
  };

  const handleRunAudit = async () => {
    if (!project.draftText.trim()) {
      setAuditError("Write or paste a draft paragraph before running an audit.");
      return;
    }

    setIsAuditing(true);
    setAuditError(null);

    try {
      const response = await fetch("/api/audit-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lockedResearchQuestion: project.lockedResearchQuestion,
          papers: project.papers,
          draftText: project.draftText,
        }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            data,
            `Research audit failed (HTTP ${response.status}).`
          )
        );
      }

      setAuditResult(data as DraftAuditResult);
    } catch (error) {
      setAuditError(
        error instanceof Error
          ? error.message
          : "Unable to audit your draft right now."
      );
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#3730A3]">
            Step 4 · Integrity & Writing
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#18181B]">
            Draft Coach
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
            Draft against your verified sources, insert accurate citations at
            the cursor, and run a grounded audit for alignment, patchwriting,
            and academic tone.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunAudit}
          disabled={isAuditing || !project.draftText.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isAuditing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Auditing Draft…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Run Research Audit
            </>
          )}
        </button>
      </header>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Draft Editor */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-4">
            {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Citation style"
                  className="inline-flex rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-0.5"
                >
                  {(["APA", "IEEE"] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setCitationStyle(style)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        citationStyle === style
                          ? "bg-white text-[#3730A3] shadow-xs"
                          : "text-[#52525B] hover:text-[#18181B]"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <select
                    value={selectedPaperId}
                    onChange={handleCitationSelect}
                    disabled={project.papers.length === 0}
                    aria-label="Insert verified citation"
                    className="max-w-[240px] rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] py-1.5 pl-3 pr-7 text-xs font-medium text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15 disabled:opacity-50"
                  >
                    <option value="">
                      {project.papers.length === 0
                        ? "No papers in matrix"
                        : "Insert Verified Citation…"}
                    </option>
                    {project.papers.map((paper, idx) => (
                      <option key={paper.id} value={paper.id}>
                        {citationStyle === "IEEE"
                          ? `[${idx + 1}] `
                          : ""}
                        {paper.authors[0]?.split(" ").slice(-1)[0] || "Source"}{" "}
                        ({paper.year || "n.d."}) —{" "}
                        {paper.title.length > 36
                          ? `${paper.title.slice(0, 36)}…`
                          : paper.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <span className="text-xs text-[#52525B]">
                {wordCount} word{wordCount === 1 ? "" : "s"}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              value={project.draftText}
              onChange={(event) =>
                updateProject({ draftText: event.target.value })
              }
              rows={16}
              placeholder="Write your literature review or methodology paragraph here. Changes save automatically."
              className="w-full resize-y rounded-lg border border-transparent bg-[#FAF9F6] p-4 font-serif text-[16px] leading-relaxed text-[#18181B] placeholder:font-sans placeholder:text-sm placeholder:text-[#52525B]/70 focus:border-[#3730A3]/30 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Collapsible Verified References */}
          <div className="rounded-xl border border-[#E4E4E7] bg-white">
            <button
              type="button"
              onClick={() => setShowRefs((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <span className="inline-flex items-center gap-2 text-sm font-medium text-[#18181B]">
                <BookMarked className="h-4 w-4 text-[#3730A3]" />
                Verified References ({project.papers.length}) · {citationStyle}
              </span>
              {showRefs ? (
                <ChevronUp className="h-4 w-4 text-[#52525B]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#52525B]" />
              )}
            </button>

            {showRefs && (
              <div className="border-t border-[#E4E4E7] px-4 py-3">
                {project.papers.length === 0 ? (
                  <p className="text-xs text-[#52525B]">
                    Add papers in Gap Scoper or Synthesis Matrix to build your
                    verified bibliography.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-xs leading-relaxed text-[#52525B]">
                    {project.papers.map((paper, idx) => (
                      <li
                        key={paper.id}
                        className="rounded-lg bg-[#FAF9F6] px-3 py-2 text-[#18181B]"
                      >
                        {citationStyle === "APA"
                          ? formatAPA(paper)
                          : formatIEEE(paper, idx)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: Coaching Cards */}
        <aside className="space-y-4 lg:col-span-5">
          {auditError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{auditError}</span>
            </div>
          )}

          {!auditResult && !isAuditing ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-white px-6 py-16 text-center">
              <Quote className="h-8 w-8 text-[#52525B]/60" />
              <h2 className="mt-3 font-serif text-lg font-medium text-[#18181B]">
                Ready to review your draft
              </h2>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#52525B]">
                Click <strong>Run Research Audit</strong> to check research
                question alignment, patchwriting risks, citation accuracy, and
                academic tone.
              </p>
            </div>
          ) : isAuditing ? (
            <div className="space-y-4">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="h-28 animate-pulse rounded-xl border border-[#E4E4E7] bg-white p-5"
                >
                  <div className="h-4 w-1/2 rounded bg-[#E4E4E7]" />
                  <div className="mt-3 h-3 w-full rounded bg-[#E4E4E7]/60" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-[#E4E4E7]/60" />
                </div>
              ))}
            </div>
          ) : auditResult ? (
            <div className="space-y-4">
              {/* 1. Alignment Score */}
              <article className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                    Alignment Score & Feedback
                  </h2>
                  <span className="font-serif text-2xl font-semibold text-[#18181B]">
                    {Math.max(0, Math.min(100, auditResult.alignmentScore))}
                    <span className="text-sm font-normal text-[#52525B]">
                      /100
                    </span>
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
                  <div
                    className={`h-full rounded-full transition-all ${getScoreBarColor(
                      auditResult.alignmentScore
                    )}`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, auditResult.alignmentScore)
                      )}%`,
                    }}
                  />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#52525B]">
                  {auditResult.alignmentFeedback}
                </p>
              </article>

              {/* 2. Patchwriting Flags */}
              <article className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#18181B]">
                    <FileWarning className="h-4 w-4 text-amber-600" />
                    Patchwriting Flags
                  </h2>
                  <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                    {auditResult.patchwritingFlags.length}
                  </span>
                </div>

                {auditResult.patchwritingFlags.length === 0 ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    No close-paraphrasing issues detected against your matrix.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {auditResult.patchwritingFlags.map((flag, idx) => (
                      <div
                        key={`${flag.sourceTitle}-${idx}`}
                        className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs leading-relaxed"
                      >
                        <blockquote className="border-l-2 border-amber-400 pl-2.5 italic text-[#18181B]">
                          “{flag.draftExcerpt}”
                        </blockquote>
                        <p className="mt-2 text-[#52525B]">
                          <span className="font-medium text-[#18181B]">
                            Close to:
                          </span>{" "}
                          {flag.sourceTitle}
                        </p>
                        <p className="mt-1 text-[#18181B]">
                          <span className="font-medium text-amber-800">
                            Tip:
                          </span>{" "}
                          {flag.coachingTip}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              {/* 3. Citation Issues */}
              <article className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#18181B]">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                    Citation Issues
                  </h2>
                  <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                    {auditResult.citationIssues.length}
                  </span>
                </div>

                {auditResult.citationIssues.length === 0 ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    All referenced claims align with verified workspace sources.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {auditResult.citationIssues.map((issue, idx) => (
                      <li
                        key={`${issue}-${idx}`}
                        className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs leading-relaxed text-rose-900"
                      >
                        {issue}
                      </li>
                    ))}
                  </ul>
                )}
              </article>

              {/* 4. Academic Tone Suggestions */}
              <article className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                    Academic Tone Suggestions
                  </h2>
                  <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                    {auditResult.toneSuggestions.length}
                  </span>
                </div>

                {auditResult.toneSuggestions.length === 0 ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Tone reads clear, measured, and appropriately academic.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {auditResult.toneSuggestions.map((suggestion, idx) => (
                      <div
                        key={`${suggestion.original}-${idx}`}
                        className="rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-3 text-xs leading-relaxed"
                      >
                        <div className="space-y-1.5">
                          <p className="text-[#52525B] line-through">
                            {suggestion.original}
                          </p>
                          <p className="flex items-start gap-1.5 font-medium text-[#18181B]">
                            <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3730A3]" />
                            <span>{suggestion.improved}</span>
                          </p>
                        </div>
                        <p className="mt-2 border-t border-[#E4E4E7] pt-1.5 text-[#52525B]">
                          {suggestion.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
