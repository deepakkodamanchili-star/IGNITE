import numpy as np
from sentence_transformers import SentenceTransformer


class ScientificEmbedder:
    def __init__(self, model_name: str = "BAAI/bge-base-en-v1.5"):
        self.model = SentenceTransformer(model_name)
        self.dim = self.model.get_sentence_embedding_dimension()

    def encode_documents(self, texts: list[str], batch_size: int = 32) -> np.ndarray:
        return self.model.encode(
            texts,
            batch_size=batch_size,
            normalize_embeddings=True,
            show_progress_bar=False,
        )

    def encode_query(self, query: str) -> np.ndarray:
        # BGE models perform best with the retrieval instruction prefix on queries
        prefixed = f"Represent this sentence for searching relevant passages: {query}"
        return self.model.encode([prefixed], normalize_embeddings=True)[0]
