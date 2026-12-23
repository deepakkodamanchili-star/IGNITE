"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import type { MethodologyPlan } from "@/types/project";

const DATA_TYPES = ["Quantitative", "Qualitative", "Mixed Methods"] as const;
const GOALS = [
  "Compare groups",
  "Find relationship",
  "Predict outcome",
  "Explore themes",
] as const;
const SAMPLE_SIZES = ["< 30", "30–100", "> 100"] as const;
const TOOL_COMFORTS = [
  "Excel",
  "SPSS",
  "R or Python",
  "Qualitative coding",
] as const;

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const err = (payload as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

export default function MethodAdvisor() {
  const { project, updateProject, setActiveTab } = useProject();

  const existing = project.methodology;

  const [dataType, setDataType] = useState(existing?.dataType || "Quantitative");
  const [goal, setGoal] = useState(existing?.goal || "Compare groups");
  const [samplePreset, setSamplePreset] = useState<string>(() => {
    if (!existing?.sampleSize) return "30–100";
    return SAMPLE_SIZES.includes(
      existing.sampleSize as (typeof SAMPLE_SIZES)[number]
    )
      ? existing.sampleSize
      : "custom";
  });
  const [customSample, setCustomSample] = useState(() => {
    if (!existing?.sampleSize) return "";
    return SAMPLE_SIZES.includes(
      existing.sampleSize as (typeof SAMPLE_SIZES)[number]
    )
      ? ""
      : existing.sampleSize;
  });
  const [toolComfort, setToolComfort] = useState(
    existing?.toolComfort || "Excel"
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedSampleSize =
    samplePreset === "custom" ? customSample.trim() || "Unspecified" : samplePreset;

  const handleRecommend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project.lockedResearchQuestion) {
      setError(
        "Lock a research question in Gap Scoper first so the methodology matches your question."
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/recommend-method", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lockedResearchQuestion: project.lockedResearchQuestion,
          dataType,
          goal,
          sampleSize: resolvedSampleSize,
          toolComfort,
        }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            data,
            `Methodology recommendation failed (HTTP ${response.status}).`
          )
        );
      }

      const plan = data as MethodologyPlan;
      updateProject({
        methodology: {
          ...plan,
          dataType: plan.dataType || dataType,
          goal: plan.goal || goal,
          sampleSize: plan.sampleSize || resolvedSampleSize,
          toolComfort: plan.toolComfort || toolComfort,
        },
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate a methodology plan right now."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="border-b border-[#E4E4E7] pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-[#3730A3]">
          Step 3 · Research Design
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#18181B]">
          Method Advisor
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
          Answer four practical constraints to get a defensible analysis plan,
          clear execution steps, and common pitfalls to avoid.
        </p>
      </header>

      {/* Locked RQ Callout */}
      {project.lockedResearchQuestion ? (
        <section className="rounded-xl border border-[#3730A3]/25 bg-[#EEF2FF] p-5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#3730A3]">
            <Lock className="h-3.5 w-3.5" />
            Locked Research Question
          </div>
          <p className="mt-1.5 font-serif text-lg leading-snug text-[#18181B]">
            {project.lockedResearchQuestion}
          </p>
        </section>
      ) : (
        <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#18181B]">
              No research question locked yet
            </p>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Head back to Gap Scoper to lock a question before requesting a
              methodology plan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("gap")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-amber-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Go to Gap Scoper
          </button>
        </section>
      )}

      {/* 4-Question Form */}
      <form
        onSubmit={handleRecommend}
        className="space-y-6 rounded-xl border border-[#E4E4E7] bg-white p-6"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Question 1 */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#18181B]">
              1. Data Type
            </legend>
            <div className="flex flex-wrap gap-2">
              {DATA_TYPES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDataType(option)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    dataType === option
                      ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                      : "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/30 hover:text-[#18181B]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Question 2 */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#18181B]">
              2. Research Goal
            </legend>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setGoal(option)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    goal === option
                      ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                      : "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/30 hover:text-[#18181B]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Question 3 */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#18181B]">
              3. Expected Sample Size
            </legend>
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_SIZES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSamplePreset(option)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    samplePreset === option
                      ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                      : "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/30 hover:text-[#18181B]"
                  }`}
                >
                  {option}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSamplePreset("custom")}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  samplePreset === "custom"
                    ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                    : "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/30 hover:text-[#18181B]"
                }`}
              >
                Custom
              </button>
            </div>
            {samplePreset === "custom" && (
              <input
                type="number"
                min={1}
                value={customSample}
                onChange={(event) => setCustomSample(event.target.value)}
                placeholder="Enter expected n (e.g., 65)"
                className="mt-2 w-48 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-1.5 text-sm text-[#18181B] focus:border-[#3730A3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3730A3]/15"
              />
            )}
          </fieldset>

          {/* Question 4 */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#18181B]">
              4. Tool Comfort
            </legend>
            <div className="flex flex-wrap gap-2">
              {TOOL_COMFORTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setToolComfort(option)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    toolComfort === option
                      ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                      : "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/30 hover:text-[#18181B]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-[#E4E4E7] pt-5">
          <button
            type="submit"
            disabled={isLoading || !project.lockedResearchQuestion}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building Plan…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Recommend Methodology
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output */}
      {project.methodology ? (
        <section className="space-y-5">
          <article className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#3730A3]">
              <CheckCircle2 className="h-4 w-4" />
              Recommended Method
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[#18181B]">
              {project.methodology.recommendedMethod}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
              {project.methodology.rationale}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#52525B]">
              <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1">
                {project.methodology.dataType}
              </span>
              <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1">
                Goal: {project.methodology.goal}
              </span>
              <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1">
                n = {project.methodology.sampleSize}
              </span>
              {project.methodology.toolComfort && (
                <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1">
                  Tool: {project.methodology.toolComfort}
                </span>
              )}
            </div>
          </article>

          {project.methodology.stepByStepPlan &&
            project.methodology.stepByStepPlan.length > 0 && (
              <article className="rounded-xl border border-[#E4E4E7] bg-white p-6">
                <h3 className="font-serif text-xl font-semibold text-[#18181B]">
                  Step-by-Step Analysis Plan
                </h3>
                <ol className="mt-4 space-y-3">
                  {project.methodology.stepByStepPlan.map((step, index) => (
                    <li
                      key={`${step}-${index}`}
                      className="flex items-start gap-3 text-sm leading-relaxed text-[#52525B]"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#3730A3]/25 bg-[#EEF2FF] text-xs font-semibold text-[#3730A3]">
                        {index + 1}
                      </span>
                      <span className="pt-0.5 text-[#18181B]">{step}</span>
                    </li>
                  ))}
                </ol>
              </article>
            )}

          {project.methodology.pitfalls.length > 0 && (
            <article className="rounded-xl border border-amber-300 bg-amber-50/70 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                Pitfalls to Avoid
              </div>
              <ul className="mt-3 space-y-2">
                {project.methodology.pitfalls.map((pitfall, index) => (
                  <li
                    key={`${pitfall}-${index}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#18181B]"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    <span>{pitfall}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </section>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-white px-6 py-12 text-center">
          <Compass className="h-8 w-8 text-[#52525B]/60" />
          <p className="mt-3 font-serif text-lg font-medium text-[#18181B]">
            No methodology plan generated yet
          </p>
          <p className="mt-1 max-w-md text-sm text-[#52525B]">
            Select your constraints above and run the advisor to save a tailored
            research design to this project.
          </p>
        </div>
      )}
    </div>
  );
}
