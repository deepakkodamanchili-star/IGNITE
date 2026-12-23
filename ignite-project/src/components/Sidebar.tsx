"use client";

import React from "react";
import {
  Check,
  Compass,
  Database,
  FileText,
  FlaskConical,
  HardDrive,
  Network,
  RotateCcw,
  Table2,
} from "lucide-react";
import { useProject, type TabId } from "@/context/ProjectContext";

interface NavItem {
  id: TabId;
  step: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "gap",
    step: "01",
    label: "Gap Scoper",
    description: "Find literature & lock RQ",
    icon: Compass,
  },
  {
    id: "matrix",
    step: "02",
    label: "Synthesis Matrix",
    description: "Compare papers & conflicts",
    icon: Table2,
  },
  {
    id: "method",
    step: "03",
    label: "Method Advisor",
    description: "Design analysis plan",
    icon: FlaskConical,
  },
  {
    id: "draft",
    step: "04",
    label: "Draft Coach",
    description: "Audit citations & tone",
    icon: FileText,
  },
  {
    id: "graph",
    step: "05",
    label: "Knowledge Graph",
    description: "Map concepts & papers",
    icon: Network,
  },
];

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function Sidebar() {
  const { project, activeTab, setActiveTab, authMode, resetProject } =
    useProject();

  const paperCount = project.papers.length;
  const wordCount = countWords(project.draftText);
  const hasLockedRq = Boolean(project.lockedResearchQuestion.trim());
  const hasMethodology = Boolean(project.methodology?.recommendedMethod);

  function renderIndicator(id: TabId, isActive: boolean) {
    const activeBadge = isActive
      ? "bg-[#3730A3] text-[#FFFFFF]"
      : "bg-[#FAF9F6] text-[#52525B] border border-[#E4E4E7]";

    if (id === "gap") {
      if (hasLockedRq) {
        return (
          <span
            title="Research question locked"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF2FF] text-[#3730A3]"
          >
            <Check className="h-3 w-3" strokeWidth={2.5} />
          </span>
        );
      }
      if (paperCount > 0) {
        return (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${activeBadge}`}
          >
            {paperCount}
          </span>
        );
      }
      return null;
    }

    if (id === "matrix") {
      return (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${activeBadge}`}
        >
          {paperCount}
        </span>
      );
    }

    if (id === "method") {
      if (hasMethodology) {
        return (
          <span
            title="Methodology plan ready"
            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF2FF] text-[#3730A3]"
          >
            <Check className="h-3 w-3" strokeWidth={2.5} />
          </span>
        );
      }
      return null;
    }

    if (id === "draft") {
      return (
        <span className="text-[11px] font-medium tabular-nums text-[#52525B]">
          {wordCount}w
        </span>
      );
    }

    if (id === "graph" && paperCount > 0) {
      return (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${activeBadge}`}
        >
          {paperCount}
        </span>
      );
    }

    return null;
  }

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-b border-[#E4E4E7] bg-[#FFFFFF] lg:w-64 lg:border-b-0 lg:border-r">
      <div className="p-3 lg:p-4">
        <p className="mb-2.5 hidden px-2.5 text-[11px] font-medium uppercase tracking-wider text-[#52525B] lg:block">
          Research Workflow
        </p>

        <nav
          aria-label="Research workflow modules"
          className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-1.5 lg:overflow-visible"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`group flex shrink-0 items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors lg:w-full lg:px-3 lg:py-2.5 ${
                  isActive
                    ? "border-[#3730A3]/25 bg-[#EEF2FF] text-[#3730A3]"
                    : "border-transparent text-[#52525B] hover:border-[#E4E4E7] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-[#3730A3]"
                        : "text-[#52525B] group-hover:text-[#18181B]"
                    }`}
                    strokeWidth={1.8}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-medium tabular-nums ${
                          isActive ? "text-[#3730A3]/80" : "text-[#52525B]/70"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span
                        className={`truncate text-sm font-medium ${
                          isActive ? "text-[#3730A3]" : "text-[#18181B]"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <p className="hidden truncate text-[11px] text-[#52525B] lg:block">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="hidden shrink-0 lg:block">
                  {renderIndicator(item.id, isActive)}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer storage state */}
      <div className="hidden border-t border-[#E4E4E7] bg-[#FAF9F6]/60 p-4 lg:block">
        <div className="flex items-center gap-2 text-xs font-medium text-[#18181B]">
          {authMode === "clerk" ? (
            <>
              <Database className="h-3.5 w-3.5 text-[#3730A3]" />
              <span>Supabase Cloud Sync</span>
            </>
          ) : (
            <>
              <HardDrive className="h-3.5 w-3.5 text-[#52525B]" />
              <span>Local Demo Storage</span>
            </>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#52525B]">
          {authMode === "clerk"
            ? "Signed in via Clerk. Edits save automatically to your account."
            : "Running in browser storage until Clerk and Supabase keys are configured."}
        </p>

        <button
          type="button"
          onClick={resetProject}
          className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset workspace</span>
        </button>
      </div>
    </aside>
  );
}
