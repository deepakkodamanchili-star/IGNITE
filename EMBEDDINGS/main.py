import json

from part0_dataset import save_sample_dataset
from part1_ingest_parse import load_and_chunk
from part2_embeddings import ScientificEmbedder
from part3_vector_and_graph import build_vector_store, build_paper_graph
from part4_gap_detection import (
    detect_underrepresented_clusters,
    detect_structural_holes,
    detect_missing_intersections,
)
from part5_hybrid_retrieval import HybridGapRetriever
from part6_llm_synthesis import build_gap_prompt, query_ollama


def run_pipeline():
    # Step 0 & 1: Dataset + Section-Aware Chunking
    save_sample_dataset("sample_papers.json")
    papers, chunks = load_and_chunk("sample_papers.json")
    print(f"Loaded {len(papers)} papers -> {len(chunks)} section-aware chunks.")

    # Step 2: Neural Embeddings (chunk-level for retrieval, paper-level for gap geometry)
    embedder = ScientificEmbedder("BAAI/bge-base-en-v1.5")
    chunk_embeddings = embedder.encode_documents([chunk["text"] for chunk in chunks])
    paper_texts = [
        f"{paper['title']}. {paper['sections'].get('abstract', '')} "
        f"{paper['sections'].get('limitations', '')}"
        for paper in papers
    ]
    paper_embeddings = embedder.encode_documents(paper_texts)

    # Step 3: Vector DB + Citation/Similarity Graph
    qdrant_client = build_vector_store(chunks, chunk_embeddings)
    graph, sim_matrix = build_paper_graph(
        papers, paper_embeddings, sim_threshold=0.65
    )
    print(
        f"Graph built: {graph.number_of_nodes()} papers, "
        f"{graph.number_of_edges()} edges."
    )

    # Step 4: Underrepresentation Analysis
    cluster_report = detect_underrepresented_clusters(papers, paper_embeddings)
    holes = detect_structural_holes(papers, sim_matrix, sim_threshold=0.60)
    missing = detect_missing_intersections(
        chunks,
        methods=["quantization", "distillation", "pruning"],
        constraints=["thermal", "battery", "adversarial", "flash"],
    )

    print("\n--- UNDERREPRESENTED / OUTLIER PAPERS ---")
    print(json.dumps(cluster_report["underrepresented_papers"], indent=2))

    print("\n--- STRUCTURAL HOLES (Uncited Semantically Close Pairs) ---")
    print(json.dumps(holes[:3], indent=2))

    print("\n--- MISSING METHOD x CONSTRAINT INTERSECTIONS ---")
    print(json.dumps(missing[:5], indent=2))

    # Step 5: Hybrid Retrieval + Cross-Encoder Reranking
    retriever = HybridGapRetriever(qdrant_client, chunks, embedder)
    user_query = (
        "What hardware reliability, thermal, or security topics are "
        "underrepresented in Edge AI?"
    )
    top_chunks = retriever.retrieve(
        query=user_query,
        section_filter=["limitations", "abstract"],
        top_k_final=5,
    )

    print("\n--- TOP RERANKED EVIDENCE CHUNKS ---")
    for chunk in top_chunks:
        print(
            f"[{chunk['paper_id']} | {chunk['section_type']} | "
            f"score={chunk['rerank_score']:.2f}] {chunk['raw_text']}"
        )

    # Step 6: Grounded LLM Synthesis
    prompt = build_gap_prompt(user_query, top_chunks, cluster_report, holes, missing)
    answer = query_ollama(prompt, model="qwen3.5:4b")
    print("\n--- FINAL SYNTHESIZED GAP REPORT ---")
    print(answer)


if __name__ == "__main__":
    run_pipeline()
