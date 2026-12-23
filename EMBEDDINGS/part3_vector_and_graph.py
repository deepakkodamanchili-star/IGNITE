import numpy as np
import networkx as nx
from sklearn.metrics.pairwise import cosine_similarity
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

COLLECTION_NAME = "research_chunks"


def build_vector_store(chunks: list[dict], embeddings: np.ndarray) -> QdrantClient:
    client = QdrantClient(":memory:")  # Use QdrantClient(path="./qdrant_db") to persist
    client.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(size=embeddings.shape[1], distance=Distance.COSINE),
    )

    points = [
        PointStruct(
            id=c["chunk_id"],
            vector=embeddings[i].tolist(),
            payload={
                "paper_id": c["paper_id"],
                "title": c["title"],
                "year": c["year"],
                "section_type": c["section_type"],
                "text": c["text"],
                "raw_text": c["raw_text"],
            },
        )
        for i, c in enumerate(chunks)
    ]
    client.upsert(collection_name=COLLECTION_NAME, points=points)
    return client


def build_paper_graph(
    papers: list[dict],
    paper_embeddings: np.ndarray,
    sim_threshold: float = 0.65,
) -> tuple[nx.DiGraph, np.ndarray]:
    """Creates a paper-level graph with both explicit citation edges and semantic similarity edges."""
    graph = nx.DiGraph()
    paper_ids = [paper["paper_id"] for paper in papers]

    for i, paper in enumerate(papers):
        graph.add_node(
            paper["paper_id"],
            title=paper["title"],
            year=paper["year"],
            idx=i,
        )

    # 1. Explicit citation edges
    for paper in papers:
        for cited_id in paper.get("citations", []):
            if cited_id in graph:
                graph.add_edge(paper["paper_id"], cited_id, relation="cites", weight=1.0)

    # 2. Implicit semantic similarity edges
    sim_matrix = cosine_similarity(paper_embeddings)
    for i in range(len(papers)):
        for j in range(i + 1, len(papers)):
            score = float(sim_matrix[i, j])
            if score >= sim_threshold:
                graph.add_edge(
                    paper_ids[i], paper_ids[j], relation="semantic_similar", weight=score
                )
                graph.add_edge(
                    paper_ids[j], paper_ids[i], relation="semantic_similar", weight=score
                )

    return graph, sim_matrix
