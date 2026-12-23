"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useProject } from "@/context/ProjectContext";
import {
  KNOWLEDGE_DOMAINS,
  TOTAL_KNOWLEDGE_PAPERS,
  TOTAL_KNOWLEDGE_SUBDOMAINS,
  type KnowledgeDomain,
  type KnowledgePaper,
  type KnowledgeSubdomain,
} from "@/lib/knowledgeBase";
import { parseSpreadsheetLinks } from "@/lib/parseSpreadsheet";
import type { Paper } from "@/types/project";

type GraphMode = "global" | "topic";

interface CustomClassifiedPaper {
  id: string;
  title: string;
  authors: string;
  year: number;
  publisher: string;
  doi?: string;
  url?: string;
  abstract: string;
  domainId: string;
  domainName: string;
  domainShort: string;
  domainColor: string;
  subdomainId: string;
  subdomainName: string;
  confidence: number;
  engine: string;
  similarSubdomains: Array<{
    subdomainId: string;
    subdomainName: string;
    domainShort: string;
    score: number;
    sharedTerms: string[];
  }>;
}

const CUSTOM_PAPERS_STORAGE_KEY = "scholaride_custom_kg_papers";

interface SimNode {
  id: string;
  label: string;
  fullLabel: string;
  kind: "root" | "domain" | "subdomain" | "topic" | "paper";
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  degree: number;
  domain?: KnowledgeDomain;
  subdomain?: KnowledgeSubdomain;
  paper?: Paper;
}

interface SimEdge {
  source: string;
  target: string;
  kind: "hierarchy" | "similarity";
  crossDomain: boolean;
  score: number;
  sharedTerms: string[];
}

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "again", "against", "almost", "along",
  "among", "analysis", "approach", "based", "because", "before", "being",
  "between", "both", "could", "current", "data", "different", "during", "each",
  "effect", "effects", "evidence", "findings", "first", "found", "from",
  "further", "have", "however", "impact", "important", "including", "into",
  "large", "level", "literature", "many", "method", "methods", "model", "models",
  "more", "most", "multiple", "number", "other", "over", "paper", "papers",
  "potential", "present", "provide", "provided", "recent", "research", "result",
  "results", "review", "sample", "several", "should", "show", "showed", "shown",
  "shows", "significant", "since", "small", "some", "studies", "study", "such",
  "system", "systems", "than", "that", "their", "them", "then", "there", "these",
  "they", "this", "those", "through", "time", "under", "used", "using", "various",
  "very", "were", "what", "when", "where", "which", "while", "with", "within",
  "without", "work", "would", "years",
]);

const SOURCE_LABELS: Record<Paper["source"], string> = {
  openalex: "OpenAlex",
  crossref: "Crossref",
  arxiv: "arXiv",
  semanticscholar: "Semantic Scholar",
  pubmed: "PubMed",
  upload: "Uploaded PDF",
};

const SOURCE_COLORS: Record<Paper["source"], string> = {
  openalex: "#3730A3",
  crossref: "#0F766E",
  arxiv: "#B45309",
  semanticscholar: "#1D4ED8",
  pubmed: "#BE123C",
  upload: "#52525B",
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !w.includes("--"));
}

function computeCosine(
  a: Map<string, number>,
  b: Map<string, number>
): { score: number; sharedTerms: string[] } {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const shared: Array<{ term: string; weight: number }> = [];
  for (const [term, wa] of a.entries()) {
    normA += wa * wa;
    const wb = b.get(term);
    if (wb) {
      const prod = wa * wb;
      dot += prod;
      shared.push({ term, weight: prod });
    }
  }
  for (const wb of b.values()) normB += wb * wb;
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return {
    score: denom > 0 ? dot / denom : 0,
    sharedTerms: shared
      .sort((x, y) => y.weight - x.weight)
      .slice(0, 4)
      .map((s) => s.term),
  };
}

function buildVectors(docs: string[]): Map<string, number>[] {
  const docFreq = new Map<string, number>();
  const tfs = docs.map((doc) => {
    const tf = new Map<string, number>();
    for (const t of tokenize(doc)) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
    return tf;
  });
  const n = docs.length;
  return tfs.map((tf) => {
    const vec = new Map<string, number>();
    for (const [term, count] of tf.entries()) {
      const idf = Math.log((n + 1) / ((docFreq.get(term) ?? 1) + 1)) + 1;
      vec.set(term, count * idf);
    }
    return vec;
  });
}

function shorten(text: string, max: number): string {
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trim()}…` : clean;
}

function toMatrixPaper(kp: KnowledgePaper, domainName: string): Paper {
  return {
    id: kp.doi ?? kp.url,
    title: kp.title,
    authors: kp.authors === "See article page" ? [kp.publisher] : [kp.authors],
    year: kp.year,
    ...(kp.doi ? { doi: kp.doi } : {}),
    abstract: `${domainName} reference paper published by ${kp.publisher} (${kp.year}). Open the linked publisher record for full abstract and metadata.`,
    openAccessUrl: kp.url,
    source: kp.url.includes("arxiv.org")
      ? "arxiv"
      : kp.url.includes("pubmed") || kp.url.includes("pmc.ncbi")
        ? "pubmed"
        : "crossref",
  };
}

export default function KnowledgeGraph() {
  const { project, updateProject, addPaper } = useProject();
  const [mode, setMode] = useState<GraphMode>("global");
  const [showControls, setShowControls] = useState(true);
  const [filterText, setFilterText] = useState("");
  const [minSimilarity, setMinSimilarity] = useState(0.14);
  const [crossDomainOnly, setCrossDomainOnly] = useState(false);

  // Obsidian Display & Force controls
  const [nodeScale, setNodeScale] = useState(1.0);
  const [linkThickness, setLinkThickness] = useState(1.1);
  const [repelForce, setRepelForce] = useState(260);
  const [linkDistance, setLinkDistance] = useState(95);
  const [centerForce, setCenterForce] = useState(0.015);
  const [showLabels, setShowLabels] = useState(true);

  // Topic Search mode state
  const [topicInput, setTopicInput] = useState(
    project.topic || project.lockedResearchQuestion || ""
  );
  const [fetchedPapers, setFetchedPapers] = useState<Paper[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>("root");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Add Paper + ML Classification modal state
  const [customPapers, setCustomPapers] = useState<CustomClassifiedPaper[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addUrl, setAddUrl] = useState("");
  const [addTitle, setAddTitle] = useState("");
  const [addText, setAddText] = useState("");
  const [isClassifying, setIsClassifying] = useState(false);
  const [classifyError, setClassifyError] = useState<string | null>(null);
  const [lastAdded, setLastAdded] = useState<CustomClassifiedPaper | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [batchStatus, setBatchStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CUSTOM_PAPERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CustomClassifiedPaper[];
        if (Array.isArray(parsed)) setCustomPapers(parsed);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  function saveCustomPapers(next: CustomClassifiedPaper[]) {
    setCustomPapers(next);
    try {
      window.localStorage.setItem(CUSTOM_PAPERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);
  const cameraRef = useRef({ x: 0, y: 0, scale: 1 });
  const dragRef = useRef<{
    type: "none" | "node" | "pan";
    nodeId: string | null;
    startX: number;
    startY: number;
    moved: boolean;
  }>({ type: "none", nodeId: null, startX: 0, startY: 0, moved: false });
  const alphaRef = useRef(1);
  const hoveredRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>("root");
  const paramsRef = useRef({
    nodeScale,
    linkThickness,
    repelForce,
    linkDistance,
    centerForce,
    showLabels,
  });

  useEffect(() => {
    hoveredRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    paramsRef.current = {
      nodeScale,
      linkThickness,
      repelForce,
      linkDistance,
      centerForce,
      showLabels,
    };
  }, [nodeScale, linkThickness, repelForce, linkDistance, centerForce, showLabels]);

  const savedIds = useMemo(
    () => new Set(project.papers.map((p) => p.id)),
    [project.papers]
  );

  const activeTopicPapers = fetchedPapers ?? project.papers;
  const activeTopic =
    (fetchedPapers ? topicInput.trim() : project.topic) ||
    project.lockedResearchQuestion ||
    "Research Topic";

  // Build graph topology cleanly when inputs change
  const graphData = useMemo(() => {
    const nodes: SimNode[] = [];
    const edges: SimEdge[] = [];
    const query = filterText.trim().toLowerCase();

    if (mode === "global") {
      nodes.push({
        id: "root",
        label: "Knowledge Node",
        fullLabel: "Knowledge Node (Global Research Graph)",
        kind: "root",
        color: "#A78BFA",
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 18,
        degree: 0,
      });

      const subEntries: Array<{ sd: KnowledgeSubdomain; domain: KnowledgeDomain; id: string }> = [];
      const totalSubs = KNOWLEDGE_DOMAINS.reduce((s, d) => s + d.subdomains.length, 0);
      let cursor = 0;

      KNOWLEDGE_DOMAINS.forEach((domain) => {
        const dId = `domain:${domain.id}`;
        const mid = cursor + (domain.subdomains.length - 1) / 2;
        const dAngle = (2 * Math.PI * mid) / totalSubs - Math.PI / 2;
        nodes.push({
          id: dId,
          label: domain.shortName,
          fullLabel: domain.name,
          kind: "domain",
          color: domain.color,
          x: 130 * Math.cos(dAngle),
          y: 130 * Math.sin(dAngle),
          vx: 0,
          vy: 0,
          r: 12,
          degree: 0,
          domain,
        });
        edges.push({
          source: "root",
          target: dId,
          kind: "hierarchy",
          crossDomain: false,
          score: 1,
          sharedTerms: [],
        });

        domain.subdomains.forEach((sd) => {
          const sId = `sub:${sd.id}`;
          const angle = (2 * Math.PI * cursor) / totalSubs - Math.PI / 2;
          const matchesFilter =
            !query ||
            sd.name.toLowerCase().includes(query) ||
            domain.name.toLowerCase().includes(query) ||
            sd.keywords.some((k) => k.toLowerCase().includes(query));

          if (matchesFilter) {
            nodes.push({
              id: sId,
              label: shorten(sd.name, 22),
              fullLabel: sd.name,
              kind: "subdomain",
              color: domain.color,
              x: 245 * Math.cos(angle),
              y: 245 * Math.sin(angle),
              vx: 0,
              vy: 0,
              r: 6.5,
              degree: 0,
              domain,
              subdomain: sd,
            });
            edges.push({
              source: dId,
              target: sId,
              kind: "hierarchy",
              crossDomain: false,
              score: 1,
              sharedTerms: [],
            });
            subEntries.push({ sd, domain, id: sId });
          }
          cursor++;
        });
      });

      const docs = subEntries.map(
        ({ sd, domain }) =>
          `${sd.name} ${sd.keywords.join(" ")} ${sd.keywords.join(" ")} ${domain.name} ${sd.papers.map((p) => p.title).join(" ")}`
      );
      const vectors = buildVectors(docs);
      for (let i = 0; i < subEntries.length; i++) {
        for (let j = i + 1; j < subEntries.length; j++) {
          const sameDomain = subEntries[i].domain.id === subEntries[j].domain.id;
          if (crossDomainOnly && sameDomain) continue;
          const { score, sharedTerms } = computeCosine(vectors[i], vectors[j]);
          if (score >= minSimilarity) {
            edges.push({
              source: subEntries[i].id,
              target: subEntries[j].id,
              kind: "similarity",
              crossDomain: !sameDomain,
              score,
              sharedTerms,
            });
          }
        }
      }

      // Add user-submitted ML-classified papers into the live graph
      customPapers.forEach((cp, idx) => {
        const matches =
          !query ||
          cp.title.toLowerCase().includes(query) ||
          cp.domainName.toLowerCase().includes(query) ||
          cp.subdomainName.toLowerCase().includes(query);
        if (!matches) return;

        const cpId = `custom:${cp.id}`;
        const angle = (2 * Math.PI * idx) / Math.max(customPapers.length, 1) + 0.3;
        nodes.push({
          id: cpId,
          label: shorten(cp.title, 20),
          fullLabel: cp.title,
          kind: "paper",
          color: cp.domainColor,
          x: 320 * Math.cos(angle),
          y: 320 * Math.sin(angle),
          vx: 0,
          vy: 0,
          r: 8.5,
          degree: 0,
          paper: {
            id: cp.id,
            title: cp.title,
            authors: [cp.authors],
            year: cp.year,
            ...(cp.doi ? { doi: cp.doi } : {}),
            abstract: cp.abstract,
            ...(cp.url ? { openAccessUrl: cp.url } : {}),
            source: "upload",
          },
        });

        const primarySubId = `sub:${cp.subdomainId}`;
        if (nodes.some((n) => n.id === primarySubId)) {
          edges.push({
            source: primarySubId,
            target: cpId,
            kind: "hierarchy",
            crossDomain: false,
            score: 1,
            sharedTerms: [],
          });
        }
        for (const sim of cp.similarSubdomains) {
          const targetId = `sub:${sim.subdomainId}`;
          if (targetId === primarySubId) continue;
          if (sim.score >= minSimilarity && nodes.some((n) => n.id === targetId)) {
            edges.push({
              source: cpId,
              target: targetId,
              kind: "similarity",
              crossDomain: sim.domainShort !== cp.domainShort,
              score: sim.score,
              sharedTerms: sim.sharedTerms,
            });
          }
        }
      });
    } else {
      nodes.push({
        id: "topic",
        label: shorten(activeTopic, 26),
        fullLabel: activeTopic,
        kind: "topic",
        color: "#A78BFA",
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 16,
        degree: 0,
      });

      const visiblePapers = activeTopicPapers.filter(
        (p) =>
          !query ||
          p.title.toLowerCase().includes(query) ||
          p.abstract.toLowerCase().includes(query)
      );

      visiblePapers.forEach((paper, i) => {
        const angle = (2 * Math.PI * i) / Math.max(visiblePapers.length, 1);
        const pId = `paper:${paper.id}`;
        nodes.push({
          id: pId,
          label:
            paper.authors[0] && paper.year
              ? `${paper.authors[0].split(" ").pop()} ${paper.year}`
              : shorten(paper.title, 20),
          fullLabel: paper.title,
          kind: "paper",
          color: SOURCE_COLORS[paper.source],
          x: 190 * Math.cos(angle),
          y: 190 * Math.sin(angle),
          vx: 0,
          vy: 0,
          r: 8,
          degree: 0,
          paper,
        });
        edges.push({
          source: "topic",
          target: pId,
          kind: "hierarchy",
          crossDomain: false,
          score: 0.5,
          sharedTerms: [],
        });
      });

      const vectors = buildVectors(
        visiblePapers.map((p) => `${p.title} ${p.title} ${p.abstract}`)
      );
      for (let i = 0; i < visiblePapers.length; i++) {
        for (let j = i + 1; j < visiblePapers.length; j++) {
          const { score, sharedTerms } = computeCosine(vectors[i], vectors[j]);
          if (score >= minSimilarity) {
            edges.push({
              source: `paper:${visiblePapers[i].id}`,
              target: `paper:${visiblePapers[j].id}`,
              kind: "similarity",
              crossDomain: false,
              score,
              sharedTerms,
            });
          }
        }
      }
    }

    const degreeMap = new Map<string, number>();
    for (const e of edges) {
      degreeMap.set(e.source, (degreeMap.get(e.source) ?? 0) + 1);
      degreeMap.set(e.target, (degreeMap.get(e.target) ?? 0) + 1);
    }
    for (const n of nodes) {
      n.degree = degreeMap.get(n.id) ?? 0;
    }

    return { nodes, edges };
  }, [mode, filterText, minSimilarity, crossDomainOnly, activeTopic, activeTopicPapers, customPapers]);

  // Preserve node positions smoothly across filter/slider updates without jumping on click.
  useEffect(() => {
    const prevMap = new Map(nodesRef.current.map((n) => [n.id, n]));
    nodesRef.current = graphData.nodes.map((n) => {
      const prev = prevMap.get(n.id);
      return prev ? { ...n, x: prev.x, y: prev.y, vx: prev.vx, vy: prev.vy } : n;
    });
    edgesRef.current = graphData.edges;
    alphaRef.current = 1;
}, [graphData]);

const resetCamera = useCallback(() => {
  cameraRef.current = { x: 0, y: 0, scale: 1 };
  alphaRef.current = 0.8;
}, []);

// 60fps Obsidian-style Force Simulation + Canvas Renderer
useEffect(() => {
  const canvas = canvasRef.current;
  const container = containerRef.current;
  if (!canvas || !container) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let rafId = 0;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const step = () => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const alpha = alphaRef.current;
    const p = paramsRef.current;

    // Force simulation tick
    if (alpha > 0.005 || dragRef.current.type === "node") {
      // Repulsion (Coulomb)
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let distSq = dx * dx + dy * dy;
          if (distSq < 1) {
            dx = 0.5;
            dy = 0.5;
            distSq = 1;
          }
          const force = (p.repelForce * alpha * 14) / distSq;
          const dist = Math.sqrt(distSq);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }

      // Link attraction (Hooke's law)
      for (const e of edges) {
        const a = nodeMap.get(e.source);
        const b = nodeMap.get(e.target);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const target =
          e.kind === "hierarchy"
              ?p.linkDistance
              : p.linkDistance * (1.8 - Math.min(0.9, e.score));
  const k = e.kind === "hierarchy" ? 0.065 : 0.025 + e.score * 0.05;
  const displacement = (dist - target) * k * alpha;
  const fx = (dx / dist) * displacement;
  const fy = (dy / dist) * displacement;
  a.vx += fx;
  a.vy += fy;
  b.vx -= fx;
  b.vy -= fy;
}

        // Center gravity + velocity damping
        for (const n of nodes) {
  if (dragRef.current.type === "node" && dragRef.current.nodeId === n.id) {
    n.vx = 0;
    n.vy = 0;
    continue;
  }
  n.vx -= n.x * p.centerForce * alpha * 2.5;
  n.vy -= n.y * p.centerForce * alpha * 2.5;
  n.vx *= 0.84;
  n.vy *= 0.84;
  n.x += n.vx;
  n.y += n.vy;
}

alphaRef.current = Math.max(0.004, alpha * 0.985);
      }

// Render Obsidian-style dark graph canvas
const w = canvas.clientWidth;
const h = canvas.clientHeight;
ctx.fillStyle = "#1E1E22";
ctx.fillRect(0, 0, w, h);

const cam = cameraRef.current;
ctx.save();
ctx.translate(w / 2 + cam.x, h / 2 + cam.y);
ctx.scale(cam.scale, cam.scale);

const focusId = hoveredRef.current ?? selectedRef.current;
const neighborIds = new Set<string>();
if (focusId) {
  neighborIds.add(focusId);
  for (const e of edges) {
    if (e.source === focusId) neighborIds.add(e.target);
    if (e.target === focusId) neighborIds.add(e.source);
  }
}

// Draw edges
for (const e of edges) {
  const a = nodeMap.get(e.source);
  const b = nodeMap.get(e.target);
  if (!a || !b) continue;
  const isLit = !focusId || e.source === focusId || e.target === focusId;

  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  if (e.kind === "similarity" && e.crossDomain) {
    ctx.setLineDash([4 / cam.scale, 3 / cam.scale]);
  } else {
    ctx.setLineDash([]);
  }
  ctx.lineWidth =
    ((e.kind === "hierarchy" ? 1 : 0.8 + e.score * 2) * p.linkThickness) /
    Math.max(0.7, cam.scale * 0.7);
  ctx.strokeStyle = isLit
    ? e.kind === "similarity"
      ? focusId
        ? "rgba(167, 139, 250, 0.9)"
        : "rgba(129, 140, 248, 0.42)"
      : "rgba(161, 161, 170, 0.35)"
    : "rgba(82, 82, 91, 0.14)";
  ctx.stroke();
}
ctx.setLineDash([]);

// Draw nodes
for (const n of nodes) {
  const isLit = !focusId || neighborIds.has(n.id);
  const isFocused = n.id === focusId;
  const r = (n.r + Math.min(6, n.degree * 0.45)) * p.nodeScale;

  ctx.beginPath();
  ctx.arc(n.x, n.y, isFocused ? r + 2.5 : r, 0, Math.PI * 2);
  ctx.fillStyle = isLit ? n.color : "rgba(82, 82, 91, 0.3)";
  ctx.fill();

  if (isFocused) {
    ctx.lineWidth = 2 / cam.scale;
    ctx.strokeStyle = "#EDE9FE";
    ctx.stroke();
  }

    if (p.showLabels && (isLit || n.kind === "root" || n.kind === "domain" || cam.scale > 1.15)) {
      const fontSize = Math.max(
        9,
        (n.kind === "root" || n.kind === "topic" ? 12 : n.kind === "domain" ? 11 : 10) /
        Math.sqrt(Math.max(0.6, cam.scale))
      );
      ctx.font = `${isFocused || n.kind === "root" ? 600 : 400} ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isLit ? "#F4F4F5" : "rgba(161, 161, 170, 0.3)";
      ctx.fillText(n.label, n.x, n.y + r + fontSize + 3);
    }
  }

  ctx.restore();
  rafId = window.requestAnimationFrame(step);
};

const onWheel = (e: WheelEvent) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  cameraRef.current.scale = Math.max(0.35, Math.min(3.5, cameraRef.current.scale * factor));
};
canvas.addEventListener("wheel", onWheel, { passive: false });

rafId = window.requestAnimationFrame(step);
return () => {
  window.cancelAnimationFrame(rafId);
  window.removeEventListener("resize", resize);
  canvas.removeEventListener("wheel", onWheel);
};
  }, []);

// Coordinate helper
function screenToWorld(clientX: number, clientY: number) {
  const canvas = canvasRef.current;
  if (!canvas) return { x: 0, y: 0 };
  const rect = canvas.getBoundingClientRect();
  const cam = cameraRef.current;
  return {
    x: (clientX - rect.left - rect.width / 2 - cam.x) / cam.scale,
    y: (clientY - rect.top - rect.height / 2 - cam.y) / cam.scale,
  };
}

function findNodeAt(wx: number, wy: number): SimNode | null {
  const nodes = nodesRef.current;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    const r = (n.r + Math.min(6, n.degree * 0.45)) * nodeScale + 5;
    if ((wx - n.x) ** 2 + (wy - n.y) ** 2 <= r * r) return n;
  }
  return null;
}

function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
  const { x, y } = screenToWorld(e.clientX, e.clientY);
  const hit = findNodeAt(x, y);
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    // Ignore synthetic pointer events without an active pointer ID.
  }
  if (hit) {
    dragRef.current = {
      type: "node",
      nodeId: hit.id,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    alphaRef.current = Math.max(alphaRef.current, 0.35);
  } else {
    dragRef.current = {
      type: "pan",
      nodeId: null,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  }
}

function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
  const drag = dragRef.current;
  if (drag.type === "node" && drag.nodeId) {
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 3) {
      drag.moved = true;
    }
    const { x, y } = screenToWorld(e.clientX, e.clientY);
    const node = nodesRef.current.find((n) => n.id === drag.nodeId);
    if (node) {
      node.x = x;
      node.y = y;
    }
    alphaRef.current = Math.max(alphaRef.current, 0.3);
    return;
  }
  if (drag.type === "pan") {
    cameraRef.current.x += e.clientX - drag.startX;
    cameraRef.current.y += e.clientY - drag.startY;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.moved = true;
    return;
  }
  const { x, y } = screenToWorld(e.clientX, e.clientY);
  const hit = findNodeAt(x, y);
  setHoveredId(hit ? hit.id : null);
}

function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
  const drag = dragRef.current;
  if (drag.type === "node" && drag.nodeId && !drag.moved) {
    setSelectedId(drag.nodeId);
  } else if (drag.type === "pan" && !drag.moved) {
    setSelectedId(null);
  }
  dragRef.current = { type: "none", nodeId: null, startX: 0, startY: 0, moved: false };
  try {
    e.currentTarget.releasePointerCapture(e.pointerId);
  } catch {
    // Ignore if pointer capture already released.
  }
}

async function handleGenerateTopic(e: React.FormEvent) {
  e.preventDefault();
  const q = topicInput.trim();
  if (!q) return;
  setIsSearching(true);
  setSearchError(null);
  try {
    const res = await fetch("/api/search-papers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q }),
    });
    const data = (await res.json()) as { papers?: Paper[]; error?: string };
    if (!res.ok) throw new Error(data.error ?? "Search failed");
    setFetchedPapers(Array.isArray(data.papers) ? data.papers : []);
    setSelectedId("topic");
    updateProject({ topic: q });
  } catch (err) {
    setSearchError(err instanceof Error ? err.message : "Failed to fetch papers");
  } finally {
    setIsSearching(false);
  }
}

async function handleAddPaperSubmit(e: React.FormEvent) {
  e.preventDefault();
  if (!addUrl.trim() && !addTitle.trim() && !addText.trim()) return;
  setIsClassifying(true);
  setClassifyError(null);
  try {
    const res = await fetch("/api/classify-paper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: addUrl.trim(),
        title: addTitle.trim(),
        text: addText.trim(),
        existingPapers: customPapers.map((p) => ({
          title: p.title,
          abstract: p.abstract,
        })),
      }),
    });
    const data = (await res.json()) as {
      error?: string;
      engine?: string;
      paper?: {
        id: string;
        title: string;
        authors: string;
        year: number;
        publisher: string;
        doi?: string;
        url?: string;
        abstract: string;
      };
      classification?: {
        domainId: string;
        domainName: string;
        domainShort: string;
        domainColor: string;
        subdomainId: string;
        subdomainName: string;
        confidence: number;
      };
      similarSubdomains?: CustomClassifiedPaper["similarSubdomains"];
    };
    if (!res.ok || !data.paper || !data.classification) {
      throw new Error(data.error ?? "Failed to classify paper");
    }

    const entry: CustomClassifiedPaper = {
      ...data.paper,
      ...data.classification,
      engine: data.engine ?? "TF-IDF + Cosine Similarity",
      similarSubdomains: data.similarSubdomains ?? [],
    };
    saveCustomPapers([entry, ...customPapers]);
    setLastAdded(entry);
    setMode("global");
    setSelectedId(`custom:${entry.id}`);
    setAddUrl("");
    setAddTitle("");
    setAddText("");
  } catch (err) {
    setClassifyError(err instanceof Error ? err.message : "Classification failed");
  } finally {
    setIsClassifying(false);
  }
}

async function processDroppedFile(file: File) {
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".xslv")
  ) {
    setIsClassifying(true);
    setClassifyError(null);
    setLastAdded(null);
    try {
      const rows = await parseSpreadsheetLinks(file);
      if (rows.length === 0) {
        setClassifyError("No paper links or titles found in that spreadsheet.");
        return;
      }
      const batch = rows.slice(0, 40);
      let addedCount = 0;
      let skippedDuplicates = 0;
      const workingList = [...customPapers];

      for (let i = 0; i < batch.length; i++) {
        const row = batch[i];
        setBatchStatus(`Analyzing ${i + 1} / ${batch.length}: ${shorten(row.title, 34)}`);
        const res = await fetch("/api/classify-paper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: row.url,
            title: row.title,
            text: `${row.separation} ${row.abstract}`.trim(),
            existingPapers: workingList.map((p) => ({
              title: p.title,
              abstract: p.abstract,
            })),
          }),
        });
        if (res.status === 409) {
          skippedDuplicates++;
          continue;
        }
        if (!res.ok) continue;
        const data = (await res.json()) as {
          engine?: string;
          paper?: {
            id: string;
            title: string;
            authors: string;
            year: number;
            publisher: string;
            doi?: string;
            url?: string;
            abstract: string;
          };
          classification?: {
            domainId: string;
            domainName: string;
            domainShort: string;
            domainColor: string;
            subdomainId: string;
            subdomainName: string;
            confidence: number;
          };
          similarSubdomains?: CustomClassifiedPaper["similarSubdomains"];
        };
        if (!data.paper || !data.classification) continue;
        const entry: CustomClassifiedPaper = {
          ...data.paper,
          ...data.classification,
          id: `${data.paper.id}-${i}`,
          publisher: row.separation || data.paper.publisher,
          engine: data.engine ?? "TF-IDF + Cosine Similarity",
          similarSubdomains: data.similarSubdomains ?? [],
        };
        workingList.unshift(entry);
        addedCount++;
      }

      saveCustomPapers(workingList);
      setMode("global");
      setBatchStatus(
        `Done: Added ${addedCount} unique paper${addedCount === 1 ? "" : "s"} · Skipped ${skippedDuplicates} duplicate${skippedDuplicates === 1 ? "" : "s"}` +
          (rows.length > 40 ? ` (capped at first 40 of ${rows.length})` : "")
      );
    } catch (err) {
      setClassifyError(
        err instanceof Error ? err.message : "Failed to parse spreadsheet"
      );
    } finally {
      setIsClassifying(false);
    }
    return;
  }

  if (!addTitle.trim()) {
    setAddTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
  }
  if (file.type === "text/plain" || lower.endsWith(".md") || lower.endsWith(".txt")) {
    const text = await file.text();
    setAddText(text.slice(0, 6000));
  }
}

async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0];
  if (file) await processDroppedFile(file);
}

async function handleDropOnModal(e: React.DragEvent<HTMLElement>) {
  e.preventDefault();
  e.stopPropagation();
  setIsDraggingOver(false);
  const file = e.dataTransfer.files?.[0];
  if (file) {
    await processDroppedFile(file);
    return;
  }
  const droppedUrl =
    e.dataTransfer.getData("text/uri-list").trim() ||
    e.dataTransfer.getData("text/plain").trim();
  if (droppedUrl) {
    if (/^https?:\/\/|^10\.\d{4,9}\//i.test(droppedUrl)) {
      setAddUrl(droppedUrl.split(/\s+/)[0]);
    } else {
      setAddText((prev) => (prev ? `${prev}\n${droppedUrl}` : droppedUrl).slice(0, 6000));
    }
  }
}

const selectedNode = useMemo(
  () => graphData.nodes.find((n) => n.id === selectedId) ?? null,
  [graphData.nodes, selectedId]
);

const selectedNeighbors = useMemo(() => {
  if (!selectedNode) return [];
  const nodeMap = new Map(graphData.nodes.map((n) => [n.id, n]));
  return graphData.edges
    .filter(
      (e) =>
        e.kind === "similarity" &&
        (e.source === selectedNode.id || e.target === selectedNode.id)
    )
    .map((e) => {
      const otherId = e.source === selectedNode.id ? e.target : e.source;
      return {
        node: nodeMap.get(otherId),
        score: e.score,
        sharedTerms: e.sharedTerms,
        crossDomain: e.crossDomain,
      };
    })
    .filter(
      (
        item
      ): item is {
        node: SimNode;
        score: number;
        sharedTerms: string[];
        crossDomain: boolean;
      } => Boolean(item.node)
    )
    .sort((a, b) => b.score - a.score);
}, [selectedNode, graphData]);

return (
  <div className="space-y-4">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#3730A3]">
          Module 05 · Obsidian-Style Force Graph
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#18181B]">
          Knowledge Graph
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          {mode === "global"
            ? `${KNOWLEDGE_DOMAINS.length} domains · ${TOTAL_KNOWLEDGE_SUBDOMAINS} subdomains · ${TOTAL_KNOWLEDGE_PAPERS} curated papers linked to the central Knowledge Node.`
            : "Search any topic across 5 live APIs and explore paper similarity with physics."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("global");
              setSelectedId("root");
            }}
            className={`rounded px-3 py-1.5 transition-colors ${mode === "global"
                ? "bg-[#3730A3] text-[#FFFFFF]"
                : "text-[#52525B] hover:text-[#18181B]"
              }`}
          >
            Knowledge Node
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("topic");
              setSelectedId("topic");
            }}
            className={`rounded px-3 py-1.5 transition-colors ${mode === "topic"
                ? "bg-[#3730A3] text-[#FFFFFF]"
                : "text-[#52525B] hover:text-[#18181B]"
              }`}
          >
            Topic Search
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddModal(true);
            setClassifyError(null);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={async (e) => {
            setShowAddModal(true);
            setClassifyError(null);
            await handleDropOnModal(e);
          }}
          title="Click or drop a research paper file/link here to classify with ML"
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#FFFFFF] transition-colors ${
            isDraggingOver
              ? "bg-[#312E81] ring-2 ring-[#3730A3]/50"
              : "bg-[#3730A3] hover:bg-[#312E81]"
          }`}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          Add Paper
        </button>
        <button
          type="button"
          onClick={() => setShowControls((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Controls
        </button>
      </div>
    </div>

    {showAddModal ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-lg rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3730A3]">
                ML Engine · TF-IDF + Cosine Similarity
              </p>
              <h2 className="mt-0.5 font-serif text-lg font-semibold text-[#18181B]">
                Add Paper to Knowledge Graph
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="text-[#52525B] hover:text-[#18181B]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAddPaperSubmit} className="mt-4 space-y-3 text-xs">
            <div>
              <label htmlFor="add-paper-url" className="mb-1 block font-medium text-[#18181B]">
                Paper URL or DOI (auto-fetches Crossref / arXiv metadata)
              </label>
              <input
                id="add-paper-url"
                type="text"
                value={addUrl}
                onChange={(e) => setAddUrl(e.target.value)}
                placeholder="https://arxiv.org/abs/... or 10.1038/..."
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-[#18181B] outline-none focus:border-[#3730A3]"
              />
            </div>

            <div>
              <label htmlFor="add-paper-title" className="mb-1 block font-medium text-[#18181B]">
                Title (optional if DOI/arXiv URL provided)
              </label>
              <input
                id="add-paper-title"
                type="text"
                value={addTitle}
                onChange={(e) => setAddTitle(e.target.value)}
                placeholder="e.g. Quantum Machine Learning for Drug Discovery"
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-[#18181B] outline-none focus:border-[#3730A3]"
              />
            </div>

            <div>
              <label htmlFor="add-paper-text" className="mb-1 block font-medium text-[#18181B]">
                Abstract / notes (or upload .txt / .md / .pdf)
              </label>
              <textarea
                id="add-paper-text"
                rows={4}
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                placeholder="Paste abstract or key excerpt for accurate ML domain classification..."
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-[#18181B] outline-none focus:border-[#3730A3]"
              />
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(true);
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={handleDropOnModal}
                className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-3 py-4 text-center transition-colors ${
                  isDraggingOver
                    ? "border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]"
                    : "border-[#D4D4D8] bg-[#FAF9F6] text-[#52525B] hover:border-[#3730A3]/50"
                }`}
              >
                <span className="font-medium text-[#18181B]">
                  Drag &amp; drop `.xlsx` / `.csv` / `.txt` / `.md` / `.pdf` or a URL/DOI here
                </span>
                <span className="mt-0.5 text-[11px]">
                  Spreadsheets auto-link each row with its separation &amp; deduplicate (≥ 50%)
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.xslv,.txt,.md,.pdf"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              {batchStatus ? (
                <div className="mt-2 rounded border border-[#3730A3]/25 bg-[#EEF2FF] px-3 py-2 text-[11px] font-medium text-[#3730A3]">
                  {batchStatus}
                </div>
              ) : null}
            </div>

            {classifyError ? (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                {classifyError}
              </div>
            ) : null}

            {lastAdded ? (
              <div className="rounded border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
                Added <strong>{shorten(lastAdded.title, 48)}</strong> to{" "}
                <strong>{lastAdded.domainName}</strong> →{" "}
                <strong>{lastAdded.subdomainName}</strong> ({lastAdded.confidence}% match)
                and connected to {lastAdded.similarSubdomains.length} similar subdomains.
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-md border border-[#E4E4E7] px-3 py-1.5 font-medium text-[#52525B] hover:bg-[#FAF9F6]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isClassifying || (!addUrl.trim() && !addTitle.trim() && !addText.trim())}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#3730A3] px-3.5 py-1.5 font-medium text-[#FFFFFF] hover:bg-[#312E81] disabled:opacity-50"
              >
                {isClassifying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing with ML...
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Analyze &amp; Add to Graph
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null}

    {mode === "topic" ? (
      <form onSubmit={handleGenerateTopic} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]" />
          <input
            type="text"
            name="graph-topic"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="Enter any research topic..."
            className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] py-2 pl-8 pr-3 text-xs text-[#18181B] outline-none focus:border-[#3730A3]"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching || !topicInput.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#3730A3] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#312E81] disabled:opacity-50"
        >
          {isSearching ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mapping...
            </>
          ) : (
            "Build Graph"
          )}
        </button>
      </form>
    ) : null}

    {searchError ? (
      <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
        {searchError}
      </div>
    ) : null}

    {/* Obsidian Graph Viewport */}
    <div
      ref={containerRef}
      className="relative h-[600px] w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#1E1E22]"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setHoveredId(null)}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      />

      {/* Bottom-left subtle stats & reset */}
      <div className="pointer-events-auto absolute bottom-3 left-3 flex items-center gap-2 rounded-md border border-[#3F3F46] bg-[#18181B]/90 px-2.5 py-1.5 text-[11px] text-[#D4D4D8] backdrop-blur">
        <span>
          {graphData.nodes.length} nodes · {graphData.edges.length} links
        </span>
        <button
          type="button"
          onClick={resetCamera}
          title="Reset camera & reheat physics"
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[#A78BFA] hover:bg-[#27272A]"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {/* Obsidian-style floating Controls Panel (top-right) */}
      {showControls ? (
        <div className="absolute right-3 top-3 w-64 max-h-[calc(100%-24px)] overflow-y-auto rounded-lg border border-[#3F3F46] bg-[#18181B]/92 p-3 text-xs text-[#E4E4E7] shadow-lg backdrop-blur">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
              Graph Controls
            </span>
            <button
              type="button"
              onClick={() => setShowControls(false)}
              className="text-[#A1A1AA] hover:text-[#FFFFFF]"
              aria-label="Close controls"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                Filters
              </p>
              <input
                type="text"
                name="graph-filter"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter nodes..."
                className="w-full rounded border border-[#3F3F46] bg-[#27272A] px-2 py-1 text-[11px] text-[#F4F4F5] outline-none focus:border-[#A78BFA]"
              />
              <label className="mt-2 block text-[11px] text-[#D4D4D8]">
                Min similarity: {Math.round(minSimilarity * 100)}%
                <input
                  type="range"
                  min={0.08}
                  max={0.45}
                  step={0.01}
                  value={minSimilarity}
                  onChange={(e) => setMinSimilarity(Number(e.target.value))}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
              {mode === "global" ? (
                <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#D4D4D8]">
                  <input
                    type="checkbox"
                    checked={crossDomainOnly}
                    onChange={(e) => setCrossDomainOnly(e.target.checked)}
                    className="accent-[#A78BFA]"
                  />
                  Cross-domain links only
                </label>
              ) : null}
            </div>

            <div className="border-t border-[#27272A] pt-2.5">
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                Display
              </p>
              <label className="block text-[11px] text-[#D4D4D8]">
                Node size: {nodeScale.toFixed(1)}×
                <input
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.1}
                  value={nodeScale}
                  onChange={(e) => setNodeScale(Number(e.target.value))}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
              <label className="mt-1.5 block text-[11px] text-[#D4D4D8]">
                Link thickness: {linkThickness.toFixed(1)}
                <input
                  type="range"
                  min={0.4}
                  max={2.5}
                  step={0.1}
                  value={linkThickness}
                  onChange={(e) => setLinkThickness(Number(e.target.value))}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#D4D4D8]">
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                  className="accent-[#A78BFA]"
                />
                Show labels
              </label>
            </div>

            <div className="border-t border-[#27272A] pt-2.5">
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                Forces
              </p>
              <label className="block text-[11px] text-[#D4D4D8]">
                Repel force: {repelForce}
                <input
                  type="range"
                  min={80}
                  max={500}
                  step={10}
                  value={repelForce}
                  onChange={(e) => {
                    setRepelForce(Number(e.target.value));
                    alphaRef.current = 0.8;
                  }}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
              <label className="mt-1.5 block text-[11px] text-[#D4D4D8]">
                Link distance: {linkDistance}
                <input
                  type="range"
                  min={45}
                  max={180}
                  step={5}
                  value={linkDistance}
                  onChange={(e) => {
                    setLinkDistance(Number(e.target.value));
                    alphaRef.current = 0.8;
                  }}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
              <label className="mt-1.5 block text-[11px] text-[#D4D4D8]">
                Center force: {centerForce.toFixed(3)}
                <input
                  type="range"
                  min={0.002}
                  max={0.05}
                  step={0.002}
                  value={centerForce}
                  onChange={(e) => {
                    setCenterForce(Number(e.target.value));
                    alphaRef.current = 0.8;
                  }}
                  className="mt-1 h-1 w-full accent-[#A78BFA]"
                />
              </label>
            </div>
          </div>
        </div>
      ) : null}
    </div>

    {/* Selected Node Inspector below graph */}
    {selectedNode ? (
      <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase text-[#FFFFFF]"
              style={{ backgroundColor: selectedNode.color }}
            >
              {selectedNode.kind === "root" && <Sparkles className="h-3 w-3" />}
              {selectedNode.kind === "subdomain"
                ? selectedNode.domain?.shortName
                : selectedNode.kind}
            </span>
            <h2 className="mt-1.5 font-serif text-lg font-semibold text-[#18181B]">
              {selectedNode.fullLabel}
            </h2>
          </div>
          <span className="text-xs text-[#52525B]">
            {selectedNode.degree} connections · Drag any node, scroll to zoom
          </span>
        </div>

        {selectedNode.subdomain && selectedNode.domain ? (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div className="space-y-2 text-xs">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#52525B]">
                Key Papers ({selectedNode.subdomain.papers.length})
              </p>
              {selectedNode.subdomain.papers.map((kp) => {
                const mapped = toMatrixPaper(kp, selectedNode.domain!.name);
                const saved = savedIds.has(mapped.id);
                return (
                  <div
                    key={kp.url}
                    className="rounded border border-[#E4E4E7] bg-[#FAF9F6] p-2.5"
                  >
                    <div className="font-medium text-[#18181B]">{kp.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#52525B]">
                      {kp.authors} · {kp.year} · {kp.publisher}
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <a
                        href={kp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#3730A3] hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                      {saved ? (
                        <span className="text-[11px] font-medium text-emerald-700">
                          In Matrix
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addPaper(mapped)}
                          className="text-[11px] font-medium text-[#3730A3] hover:underline"
                        >
                          + Add to Matrix
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#52525B]">
                Similar Subdomains ({selectedNeighbors.length})
              </p>
              {selectedNeighbors.length === 0 ? (
                <p className="text-[#52525B]">
                  Lower the similarity slider in Controls to reveal weaker links.
                </p>
              ) : (
                selectedNeighbors.slice(0, 6).map(({ node, score, sharedTerms, crossDomain }) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className="block w-full rounded border border-[#E4E4E7] bg-[#FAF9F6] p-2 text-left hover:border-[#3730A3]/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-[#18181B]">
                        {node.fullLabel}
                      </span>
                      <span className="shrink-0 rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#3730A3]">
                        {Math.round(score * 100)}%
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-[#52525B]">
                      {crossDomain ? `Cross-domain · ${node.domain?.shortName}` : "Same domain"}
                      {sharedTerms.length > 0 ? ` · ${sharedTerms.join(", ")}` : ""}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : null}

        {selectedNode.paper ? (
          <div className="mt-3 space-y-2 text-xs text-[#52525B]">
            <p>
              <strong className="text-[#18181B]">Source:</strong>{" "}
              {SOURCE_LABELS[selectedNode.paper.source]} · {selectedNode.paper.year || "n.d."}
            </p>
            <p>{selectedNode.paper.abstract}</p>
            {(selectedNode.paper.doi || selectedNode.paper.openAccessUrl) ? (
              <a
                href={
                  selectedNode.paper.doi
                    ? `https://doi.org/${selectedNode.paper.doi}`
                    : selectedNode.paper.openAccessUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#3730A3] hover:underline"
              >
                Open paper <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    ) : null}
  </div>
);
}
