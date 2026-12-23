import json


def build_gap_prompt(
    user_query: str,
    retrieved_chunks: list[dict],
    cluster_report: dict,
    structural_holes: list[dict],
    missing_intersections: list[dict],
) -> str:
    evidence_block = "\n".join(
        f"- [{chunk['paper_id']} | {chunk['year']} | {chunk['section_type']}] {chunk['raw_text']}"
        for chunk in retrieved_chunks
    )

    return f"""You are a scientific research analyst identifying UNDERREPRESENTED TOPICS and RESEARCH GAPS.
Answer strictly using the statistical signals and paper excerpts below. Cite exact paper IDs (e.g., [P10]).

USER QUESTION:
{user_query}

1. CORPUS CLUSTER DISTRIBUTION (from UMAP + HDBSCAN):
{json.dumps(cluster_report["cluster_summary"], indent=2)}

2. FLAGGED UNDERREPRESENTED / OUTLIER PAPERS:
{json.dumps(cluster_report["underrepresented_papers"], indent=2)}

3. STRUCTURAL HOLES (High Semantic Similarity, Zero Citation Overlap):
{json.dumps(structural_holes[:5], indent=2)}

4. MISSING CONCEPT INTERSECTIONS (0 papers study both):
{json.dumps(missing_intersections[:6], indent=2)}

5. TOP RERANKED EVIDENCE EXCERPTS:
{evidence_block}

TASK:
1. Identify the top 2–3 underrepresented topics in this corpus, citing how rare they are numerically.
2. Explain any bridging research opportunities revealed by the structural holes and missing intersections.
3. Propose 2 concrete research hypotheses grounded in the cited limitations.
"""


def query_ollama(prompt: str, model: str = "llama3.1") -> str:
    """Calls a local Ollama server and propagates request or response errors."""
    import requests

    response = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": model,
            "prompt": prompt,
            "stream": False,
            "think": False,
            "options": {"num_predict": 2048},
        },
        timeout=600,
    )
    response.raise_for_status()
    return response.json().get("response", "")
