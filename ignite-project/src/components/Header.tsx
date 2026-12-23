"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import {
  AlertCircle,
  CheckCircle2,
  HardDrive,
  Loader2,
  Lock,
  Moon,
  Sun,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";

interface HeaderProps {
  clerkEnabled: boolean;
}

export function Header({ clerkEnabled }: HeaderProps) {
  const { project, updateProject, loadSampleProject, saveStatus } =
    useProject();
  const [isEditingTopic, setIsEditingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState(project.topic);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    setIsDark(next);
    try {
      window.localStorage.setItem("scholaride_theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors.
    }
  }

  useEffect(() => {
    setTopicDraft(project.topic);
  }, [project.topic]);

  function commitTopic() {
    setIsEditingTopic(false);
    const trimmed = topicDraft.trim();
    if (trimmed !== project.topic) {
      updateProject({ topic: trimmed });
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FFFFFF]">
      <div className="flex h-14 items-center justify-between gap-4 px-5">
        {/* Left: Wordmark + Editable Topic */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center gap-2">
            <img
              src="/logo.jpg"
              alt="ScholarIDE"
              className="h-9 w-9 rounded-md border border-[#E4E4E7] bg-white object-contain p-0.5"
            />
            <span className="font-serif text-lg font-semibold tracking-tight text-[#18181B]">
              ScholarIDE
            </span>
          </div>

          <span className="hidden h-4 w-px bg-[#E4E4E7] sm:block" />

          <div className="hidden min-w-0 sm:block">
            {isEditingTopic ? (
              <input
                type="text"
                autoFocus
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                onBlur={commitTopic}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitTopic();
                  if (e.key === "Escape") {
                    setTopicDraft(project.topic);
                    setIsEditingTopic(false);
                  }
                }}
                placeholder="Enter research topic..."
                className="w-56 rounded border border-[#3730A3] bg-[#FFFFFF] px-2 py-0.5 text-sm text-[#18181B] outline-none lg:w-72"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTopic(true)}
                title="Click to edit research topic"
                className="max-w-[200px] truncate rounded px-1.5 py-0.5 text-left text-sm text-[#52525B] transition-colors hover:bg-[#FAF9F6] hover:text-[#18181B] lg:max-w-[260px]"
              >
                {project.topic || "Untitled research project"}
              </button>
            )}
          </div>
        </div>

        {/* Center: Locked Research Question Pill */}
        {project.lockedResearchQuestion ? (
          <div
            title={project.lockedResearchQuestion}
            className="hidden min-w-0 max-w-md items-center gap-1.5 rounded-full border border-[#3730A3]/20 bg-[#EEF2FF] px-3 py-1 text-xs font-medium text-[#3730A3] xl:flex"
          >
            <Lock className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span className="truncate">
              RQ: {project.lockedResearchQuestion}
            </span>
          </div>
        ) : null}

        {/* Right: Status, Sample Button, Auth Control */}
        <div className="flex shrink-0 items-center gap-2.5">
          <SaveIndicator saveStatus={saveStatus} />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] transition-colors hover:border-[#3730A3]/40 hover:bg-[#EEF2FF] hover:text-[#3730A3]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={loadSampleProject}
            className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:border-[#3730A3]/40 hover:bg-[#EEF2FF] hover:text-[#3730A3]"
          >
            Load Sample Project
          </button>

          {clerkEnabled ? (
            <>
              <Show when="signed-in">
                <div className="flex items-center pl-1">
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "h-7 w-7",
                      },
                    }}
                  />
                </div>
              </Show>
              <Show when="signed-out">
                <Link
                  href="/sign-in"
                  className="rounded-md bg-[#3730A3] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#312E81]"
                >
                  Sign in
                </Link>
              </Show>
            </>
          ) : (
            <span
              title="Add Clerk keys to .env.local to enable accounts"
              className="rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#52525B]"
            >
              Configure Clerk
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

function SaveIndicator({
  saveStatus,
}: {
  saveStatus: "idle" | "saving" | "saved" | "local" | "error";
}) {
  if (saveStatus === "saving") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-[#52525B] md:inline-flex">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3730A3]" />
        <span>Saving...</span>
      </span>
    );
  }

  if (saveStatus === "saved") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-[#52525B] md:inline-flex">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>Saved to Supabase</span>
      </span>
    );
  }

  if (saveStatus === "error") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-red-700 md:inline-flex">
        <AlertCircle className="h-3.5 w-3.5" />
        <span>Save failed</span>
      </span>
    );
  }

  if (saveStatus === "local") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-[#52525B] md:inline-flex">
        <HardDrive className="h-3.5 w-3.5 text-[#52525B]" />
        <span>Local Mode</span>
      </span>
    );
  }

  return null;
}
