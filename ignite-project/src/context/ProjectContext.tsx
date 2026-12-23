"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { findDuplicatePaper } from "@/lib/deduplicate";
import { SAMPLE_PROJECT } from "@/lib/sampleProject";
import type { Paper, ProjectState } from "@/types/project";

export type TabId = "gap" | "matrix" | "method" | "draft" | "graph";
export type SaveStatus = "idle" | "saving" | "saved" | "local" | "error";
export type AuthMode = "clerk" | "local-demo";

const LOCAL_STORAGE_KEY = "scholaride_local_project";
const SAVE_DEBOUNCE_MS = 600;

const EMPTY_PROJECT: ProjectState = {
  topic: "",
  lockedResearchQuestion: "",
  papers: [],
  draftText: "",
};

interface ProjectContextValue {
  project: ProjectState;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  updateProject: (patch: Partial<ProjectState>) => void;
  addPaper: (paper: Paper) => void;
  removePaper: (id: string) => void;
  loadSampleProject: () => void;
  resetProject: () => void;
  saveStatus: SaveStatus;
  isLoading: boolean;
  authMode: AuthMode;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

function normalizeProject(raw: unknown): ProjectState {
  if (!raw || typeof raw !== "object") {
    return { ...EMPTY_PROJECT, papers: [] };
  }
  const candidate = raw as Partial<ProjectState>;
  return {
    id: typeof candidate.id === "string" ? candidate.id : undefined,
    topic: typeof candidate.topic === "string" ? candidate.topic : "",
    lockedResearchQuestion:
      typeof candidate.lockedResearchQuestion === "string"
        ? candidate.lockedResearchQuestion
        : "",
    saturationScore: candidate.saturationScore,
    saturationReason:
      typeof candidate.saturationReason === "string"
        ? candidate.saturationReason
        : undefined,
    conflictSummary:
      typeof candidate.conflictSummary === "string"
        ? candidate.conflictSummary
        : undefined,
    papers: Array.isArray(candidate.papers) ? candidate.papers : [],
    methodology: candidate.methodology,
    draftText:
      typeof candidate.draftText === "string" ? candidate.draftText : "",
  };
}

function readLocalProject(): ProjectState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return normalizeProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalProject(project: ProjectState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota or privacy mode errors.
  }
}

function cloneSampleProject(): ProjectState {
  return normalizeProject({
    ...SAMPLE_PROJECT,
    papers: SAMPLE_PROJECT.papers.map((paper) => ({
      ...paper,
      authors: [...paper.authors],
      matrix: paper.matrix ? { ...paper.matrix } : undefined,
    })),
    methodology: SAMPLE_PROJECT.methodology
      ? {
          ...SAMPLE_PROJECT.methodology,
          stepByStepPlan: SAMPLE_PROJECT.methodology.stepByStepPlan
            ? [...SAMPLE_PROJECT.methodology.stepByStepPlan]
            : undefined,
          pitfalls: [...SAMPLE_PROJECT.methodology.pitfalls],
        }
      : undefined,
  });
}

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [project, setProject] = useState<ProjectState>(() => ({
    ...EMPTY_PROJECT,
    papers: [],
  }));
  const [activeTab, setActiveTab] = useState<TabId>("gap");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  // Render workspace immediately from localStorage while /api/project hydrates in the background.
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>("local-demo");

  const authModeRef = useRef<AuthMode>("local-demo");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestProjectRef = useRef<ProjectState>(project);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    authModeRef.current = authMode;
  }, [authMode]);

  useEffect(() => {
    latestProjectRef.current = project;
  }, [project]);

  useEffect(() => {
    isMountedRef.current = true;
    const controller = new AbortController();

    async function hydrate() {
      try {
        const res = await fetch("/api/project", {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });

        if (res.ok) {
          const data: unknown = await res.json();
          if (!isMountedRef.current) return;
          const loaded = normalizeProject(data);
          setProject(loaded);
          latestProjectRef.current = loaded;
          setAuthMode("clerk");
          authModeRef.current = "clerk";
          setSaveStatus("saved");
          return;
        }

        if (res.status === 401 || res.status === 503 || res.status >= 500) {
          if (!isMountedRef.current) return;
          const local = readLocalProject();
          if (local) {
            setProject(local);
            latestProjectRef.current = local;
          }
          setAuthMode("local-demo");
          authModeRef.current = "local-demo";
          setSaveStatus("local");
          return;
        }

        if (!isMountedRef.current) return;
        const local = readLocalProject();
        if (local) {
          setProject(local);
          latestProjectRef.current = local;
        }
        setAuthMode("local-demo");
        authModeRef.current = "local-demo";
        setSaveStatus("error");
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (!isMountedRef.current) return;
        const local = readLocalProject();
        if (local) {
          setProject(local);
          latestProjectRef.current = local;
        }
        setAuthMode("local-demo");
        authModeRef.current = "local-demo";
        setSaveStatus("local");
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
      }
    }

    void hydrate();

    return () => {
      isMountedRef.current = false;
      controller.abort();
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const persistProject = useCallback(async (next: ProjectState) => {
    if (authModeRef.current === "local-demo") {
      writeLocalProject(next);
      if (isMountedRef.current) {
        setSaveStatus("local");
      }
      return;
    }

    if (isMountedRef.current) {
      setSaveStatus("saving");
    }

    try {
      const res = await fetch("/api/project", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });

      if (res.ok) {
        const updated: unknown = await res.json();
        const normalized = normalizeProject(updated);
        if (isMountedRef.current) {
          setSaveStatus("saved");
          if (normalized.id && !latestProjectRef.current.id) {
            setProject((prev) => ({ ...prev, id: normalized.id }));
          }
        }
        return;
      }

      if (res.status === 401 || res.status === 503) {
        writeLocalProject(next);
        if (isMountedRef.current) {
          setAuthMode("local-demo");
          authModeRef.current = "local-demo";
          setSaveStatus("local");
        }
        return;
      }

      if (isMountedRef.current) {
        setSaveStatus("error");
      }
    } catch {
      if (isMountedRef.current) {
        setSaveStatus("error");
      }
    }
  }, []);

  const scheduleSave = useCallback(
    (next: ProjectState, immediate = false) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      if (immediate) {
        void persistProject(next);
        return;
      }

      if (authModeRef.current === "clerk") {
        setSaveStatus("saving");
      }

      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void persistProject(latestProjectRef.current);
      }, SAVE_DEBOUNCE_MS);
    },
    [persistProject]
  );

  const updateProject = useCallback(
    (patch: Partial<ProjectState>) => {
      setProject((prev) => {
        const next: ProjectState = { ...prev, ...patch };
        latestProjectRef.current = next;
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  const addPaper = useCallback(
    (paper: Paper) => {
      setProject((prev) => {
        if (prev.papers.some((item) => item.id === paper.id)) {
          return prev;
        }
        if (findDuplicatePaper(paper, prev.papers, 0.5)) {
          return prev;
        }
        const next: ProjectState = {
          ...prev,
          papers: [...prev.papers, paper],
        };
        latestProjectRef.current = next;
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  const removePaper = useCallback(
    (id: string) => {
      setProject((prev) => {
        const next: ProjectState = {
          ...prev,
          papers: prev.papers.filter((item) => item.id !== id),
        };
        latestProjectRef.current = next;
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  const loadSampleProject = useCallback(() => {
    const sample = cloneSampleProject();
    if (authModeRef.current === "clerk" && latestProjectRef.current.id) {
      sample.id = latestProjectRef.current.id;
    }
    setProject(sample);
    latestProjectRef.current = sample;
    scheduleSave(sample, true);
  }, [scheduleSave]);

  const resetProject = useCallback(() => {
    const fresh: ProjectState = {
      ...EMPTY_PROJECT,
      papers: [],
      id:
        authModeRef.current === "clerk"
          ? latestProjectRef.current.id
          : undefined,
    };
    setProject(fresh);
    latestProjectRef.current = fresh;
    scheduleSave(fresh, true);
  }, [scheduleSave]);

  const value = useMemo<ProjectContextValue>(
    () => ({
      project,
      activeTab,
      setActiveTab,
      updateProject,
      addPaper,
      removePaper,
      loadSampleProject,
      resetProject,
      saveStatus,
      isLoading,
      authMode,
    }),
    [
      project,
      activeTab,
      updateProject,
      addPaper,
      removePaper,
      loadSampleProject,
      resetProject,
      saveStatus,
      isLoading,
      authMode,
    ]
  );

  return (
    <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
  );
}

export function useProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error("useProject must be used inside a ProjectProvider");
  }
  return ctx;
}
