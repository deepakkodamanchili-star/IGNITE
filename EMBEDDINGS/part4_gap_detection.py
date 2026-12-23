from collections import Counter
import numpy as np
import umap
import networkx as nx
from sklearn.cluster import HDBSCAN


def detect_underrepresented_clusters(papers: list[dict], paper_embeddings: np.ndarray) -> dict:
    """Projects paper embeddings with UMAP and clusters with HDBSCAN to find outliers & sparse clusters."""
    n = len(papers)
    # Adaptive hyperparameters (scale up to n_neighbors=15, min_cluster_size=5 for 100+ papers)
    n_neighbors = max(2, min(5, n - 2))
    n_components = min(3, n - 2)
    min_cluster_size = 3 if n < 30 else 5

    reducer = umap.UMAP(
        n_neighbors=n_neighbors,
        n_components=n_components,
        metric="cosine",
        random_state=42,
    )
    reduced = reducer.fit_transform(paper_embeddings)

    clusterer = HDBSCAN(
        min_cluster_size=min_cluster_size, min_samples=2, metric="euclidean"
    )
    labels = clusterer.fit_predict(reduced)

    counts = Counter(labels)
    total = len(labels)
    median_size = (
        np.median([count for label, count in counts.items() if label != -1])
        if any(label != -1 for label in counts)
        else 1
    )

    underrepresented = []
    cluster_summary = {}

    for label, count in counts.items():
        members = [papers[i] for i, paper_label in enumerate(labels) if paper_label == label]
        cluster_summary[int(label)] = {
            "count": count,
            "share_pct": round(100 * count / total, 1),
            "titles": [member["title"] for member in members],
        }
        # Flag outliers (-1) or clusters significantly smaller than median
        if label == -1 or count < median_size:
            for member in members:
                underrepresented.append({
                    "paper_id": member["paper_id"],
                    "title": member["title"],
                    "year": member["year"],
                    "cluster": int(label),
                    "reason": (
                        "Semantic outlier (noise cluster)"
                        if label == -1
                        else f"Sparse micro-cluster ({count}/{total} papers)"
                    ),
                })

    return {
        "cluster_summary": cluster_summary,
        "underrepresented_papers": underrepresented,
    }


def detect_structural_holes(
    papers: list[dict],
    sim_matrix: np.ndarray,
    sim_threshold: float = 0.62,
) -> list[dict]:
    """Finds semantically related papers with zero direct citations or shared citation neighborhood."""
    holes = []
    cit_sets = {paper["paper_id"]: set(paper.get("citations", [])) for paper in papers}

    for i in range(len(papers)):
        for j in range(i + 1, len(papers)):
            score = float(sim_matrix[i, j])
            if score < sim_threshold:
                continue
            paper_a, paper_b = papers[i], papers[j]
            id_a, id_b = paper_a["paper_id"], paper_b["paper_id"]

            direct_cite = (id_b in cit_sets[id_a]) or (id_a in cit_sets[id_b])
            shared_refs = len(cit_sets[id_a].intersection(cit_sets[id_b])) > 0

            if not direct_cite and not shared_refs:
                holes.append({
                    "paper_a": f"{id_a}: {paper_a['title']}",
                    "paper_b": f"{id_b}: {paper_b['title']}",
                    "cosine_similarity": round(score, 3),
                })

    return sorted(holes, key=lambda item: item["cosine_similarity"], reverse=True)


def detect_missing_intersections(
    chunks: list[dict],
    methods: list[str],
    constraints: list[str],
) -> list[dict]:
    """Builds a concept co-occurrence matrix to flag unstudied Method x Constraint pairs."""
    paper_texts = {}
    for chunk in chunks:
        paper_texts.setdefault(chunk["paper_id"], "")
        paper_texts[chunk["paper_id"]] += " " + chunk["raw_text"].lower()

    missing = []
    for method in methods:
        method_hits = {
            paper_id
            for paper_id, text in paper_texts.items()
            if method.lower() in text
        }
        for constraint in constraints:
            constraint_hits = {
                paper_id
                for paper_id, text in paper_texts.items()
                if constraint.lower() in text
            }
            overlap = method_hits.intersection(constraint_hits)
            if len(method_hits) > 0 and len(constraint_hits) > 0 and len(overlap) == 0:
                missing.append({
                    "method": method,
                    "method_papers": len(method_hits),
                    "constraint": constraint,
                    "constraint_papers": len(constraint_hits),
                    "intersection_count": 0,
                })
    return missing
