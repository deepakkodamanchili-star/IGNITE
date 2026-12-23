from rank_bm25 import BM25Okapi
from sentence_transformers import CrossEncoder
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchAny
from part3_vector_and_graph import COLLECTION_NAME


class HybridGapRetriever:
    def __init__(self, qdrant_client: QdrantClient, chunks: list[dict], embedder):
        self.client = qdrant_client
        self.chunks = chunks
        self.embedder = embedder
        self.chunk_by_id = {chunk["chunk_id"]: chunk for chunk in chunks}

        # Build BM25 sparse index
        tokenized = [chunk["text"].lower().split() for chunk in chunks]
        self.bm25 = BM25Okapi(tokenized)

        # Cross-encoder reranker
        self.reranker = CrossEncoder("BAAI/bge-reranker-base")

    def retrieve(
        self,
        query: str,
        section_filter: list[str] | None = None,
        top_k_candidates: int = 12,
        top_k_final: int = 5,
    ) -> list[dict]:
        # 1. Dense Retrieval via Qdrant
        q_vec = self.embedder.encode_query(query).tolist()
        qdrant_filter = None
        if section_filter:
            qdrant_filter = Filter(
                must=[
                    FieldCondition(
                        key="section_type",
                        match=MatchAny(any=section_filter),
                    )
                ]
            )

        dense_hits = self.client.query_points(
            collection_name=COLLECTION_NAME,
            query=q_vec,
            query_filter=qdrant_filter,
            limit=top_k_candidates,
        ).points
        dense_ranks = {
            hit.id: rank for rank, hit in enumerate(dense_hits, start=1)
        }

        # 2. Sparse Lexical Retrieval via BM25
        bm25_scores = self.bm25.get_scores(query.lower().split())
        valid_ids = [
            chunk["chunk_id"]
            for chunk in self.chunks
            if not section_filter or chunk["section_type"] in section_filter
        ]
        sorted_bm25 = sorted(
            valid_ids,
            key=lambda chunk_id: bm25_scores[chunk_id],
            reverse=True,
        )[:top_k_candidates]
        sparse_ranks = {
            chunk_id: rank for rank, chunk_id in enumerate(sorted_bm25, start=1)
        }

        # 3. Reciprocal Rank Fusion (RRF)
        rrf_k = 60
        candidate_ids = set(dense_ranks.keys()).union(sparse_ranks.keys())
        fused = []
        for chunk_id in candidate_ids:
            score = (1.0 / (rrf_k + dense_ranks.get(chunk_id, 1000))) + (
                1.0 / (rrf_k + sparse_ranks.get(chunk_id, 1000))
            )
            fused.append((chunk_id, score))
        fused.sort(key=lambda item: item[1], reverse=True)
        top_candidates = [
            self.chunk_by_id[chunk_id] for chunk_id, _ in fused[:top_k_candidates]
        ]

        if not top_candidates:
            return []

        # 4. Cross-Encoder Reranking
        pairs = [(query, chunk["text"]) for chunk in top_candidates]
        rerank_scores = self.reranker.predict(pairs)

        results = []
        for chunk, rerank_score in zip(top_candidates, rerank_scores):
            item = dict(chunk)
            item["rerank_score"] = float(rerank_score)
            results.append(item)

        results.sort(key=lambda item: item["rerank_score"], reverse=True)
        return results[:top_k_final]
