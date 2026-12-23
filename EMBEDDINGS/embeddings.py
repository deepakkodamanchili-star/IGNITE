from sentence_transformers import SentenceTransformer
import umap
import hdbscan
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

# 1. Sample parsed paper chunks (Title + Abstract + Limitations)
chunks = [
    {"id": "p1", "text": "Transformer attention efficiency on edge devices...", "section": "abstract"},
    {"id": "p2", "text": "Quantization of LLMs for mobile microcontrollers...", "section": "abstract"},
    {"id": "p3", "text": "Few studies evaluate battery thermal throttling during inference...", "section": "limitations"},
    # ... add hundreds of parsed chunks here
]

# 2. Generate Neural Embeddings (using BGE-M3 or SPECTER2)
model = SentenceTransformer("BAAI/bge-large-en-v1.5")  # Swap with allenai/specter2_base for citations
texts = [c["text"] for c in chunks]
embeddings = model.encode(texts, normalize_embeddings=True)

# 3. Dimensionality Reduction & Clustering to detect sparse/outlier topics
reducer = umap.UMAP(n_neighbors=15, n_components=5, metric='cosine', random_state=42)
reduced_emb = reducer.fit_transform(embeddings)

clusterer = hdbscan.HDBSCAN(min_cluster_size=5, metric='euclidean')
labels = clusterer.fit_predict(reduced_emb)

# 4. Identify Underrepresented Topics
# Outliers (label == -1) or the smallest clusters are candidates for underrepresented areas
for idx, label in enumerate(labels):
    chunks[idx]["cluster"] = int(label)

# Count cluster frequencies
from collections import Counter
cluster_counts = Counter(labels)
print("Cluster distribution (-1 = outliers/rare topics):", cluster_counts)

# 5. Querying for a specific concept
query = "underrepresented hardware constraints in edge AI"
q_emb = model.encode([query], normalize_embeddings=True)
scores = cosine_similarity(q_emb, embeddings)[0]

top_indices = np.argsort(scores)[::-1][:3]
print("\nTop Relevant Chunks:")
for i in top_indices:
    print(f"[Score: {scores[i]:.3f} | Cluster: {chunks[i]['cluster']}] {chunks[i]['text']}")
