export interface PaperMatrix {
  methodology: string;
  datasets?: string;
  sampleSize: string;
  keyFinding: string;
  conclusions?: string;
  limitations: string;
  supportingPassages?: string[];
}

export interface Paper {
  id: string;
  title: string;
  authors: string[];
  year: number;
  doi?: string;
  abstract: string;
  openAccessUrl?: string;
  source:
    | "openalex"
    | "crossref"
    | "arxiv"
    | "semanticscholar"
    | "pubmed"
    | "upload";
  matrix?: PaperMatrix;
}

export interface MethodologyPlan {
  dataType: string;
  goal: string;
  sampleSize: string;
  toolComfort?: string;
  recommendedMethod: string;
  rationale: string;
  stepByStepPlan?: string[];
  pitfalls: string[];
}

export interface ProjectState {
  id?: string;
  topic: string;
  lockedResearchQuestion: string;
  saturationScore?: "Low" | "Moderate" | "High";
  saturationReason?: string;
  conflictSummary?: string;
  papers: Paper[];
  methodology?: MethodologyPlan;
  draftText: string;
}

export interface SuggestedQuestion {
  question: string;
  gapIdentified: string;
  feasibilityNote: string;
}

export interface GapAnalysisResult {
  saturationScore: "Low" | "Moderate" | "High";
  saturationReason: string;
  papersAnalyzed?: number;
  collectionLimits?: string;
  suggestedQuestions: SuggestedQuestion[];
}

export interface MatrixExtractionResult {
  conflictSummary: string;
  rows: Array<{
    paperId: string;
    methodology: string;
    datasets?: string;
    sampleSize: string;
    keyFinding: string;
    conclusions?: string;
    limitations: string;
    supportingPassages?: string[];
  }>;
}

export interface DraftAuditResult {
  alignmentScore: number;
  alignmentFeedback: string;
  patchwritingFlags: Array<{
    draftExcerpt: string;
    sourceTitle: string;
    coachingTip: string;
  }>;
  citationIssues: string[];
  toneSuggestions: Array<{
    original: string;
    improved: string;
    reason: string;
  }>;
}
