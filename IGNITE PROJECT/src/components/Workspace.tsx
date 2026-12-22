"use client";

import React from "react";
import { Loader2, Lock } from "lucide-react";
import { ProjectProvider, useProject } from "@/context/ProjectContext";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import GapScoper from "@/components/GapScoper";
import SynthesisMatrix from "@/components/SynthesisMatrix";
import MethodAdvisor from "@/components/MethodAdvisor";
import DraftCoach from "@/components/DraftCoach";
import KnowledgeGraph from "@/components/KnowledgeGraph";

interface WorkspaceProps {
  clerkEnabled: boolean;
}

function WorkspaceContent({ clerkEnabled }: WorkspaceProps) {
  const { activeTab, isLoading, project } = useProject();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#18181B]">
      <Header clerkEnabled={clerkEnabled} />

      <div className="flex flex-1 flex-col lg:flex-row">
        <Sidebar />

        <main className="min-w-0 flex-1 overflow-x-hidden">
          {/* Compact Locked RQ banner for smaller viewports */}
          {project.lockedResearchQuestion ? (
            <div className="flex items-center gap-2 border-b border-[#3730A3]/15 bg-[#EEF2FF] px-5 py-2 text-xs text-[#3730A3] xl:hidden">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-medium">
                Locked RQ: {project.lockedResearchQuestion}
              </span>
            </div>
          ) : null}

          <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8 lg:py-8">
            {isLoading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-8 text-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                <p className="mt-3 font-serif text-base text-[#18181B]">
                  Opening research workspace...
                </p>
                <p className="mt-1 text-xs text-[#52525B]">
                  Checking saved project state
                </p>
              </div>
            ) : (
              <>
                {activeTab === "gap" && <GapScoper />}
                {activeTab === "matrix" && <SynthesisMatrix />}
                {activeTab === "method" && <MethodAdvisor />}
                {activeTab === "draft" && <DraftCoach />}
                {activeTab === "graph" && <KnowledgeGraph />}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export function Workspace({ clerkEnabled }: WorkspaceProps) {
  return (
    <ProjectProvider>
      <WorkspaceContent clerkEnabled={clerkEnabled} />
    </ProjectProvider>
  );
}
