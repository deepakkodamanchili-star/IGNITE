from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from pydantic import BaseModel, Field

from part2_embeddings import ScientificEmbedder

MODEL_NAME = "BAAI/bge-base-en-v1.5"


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.embedder = ScientificEmbedder(MODEL_NAME)
    yield


app = FastAPI(title="Scientific Embeddings API", lifespan=lifespan)


class DocumentEmbeddingRequest(BaseModel):
    texts: list[str] = Field(min_length=1)


class QueryEmbeddingRequest(BaseModel):
    query: str = Field(min_length=1)


@app.get("/health")
def health(request: Request) -> dict:
    embedder: ScientificEmbedder = request.app.state.embedder
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "dimension": embedder.dim,
    }


@app.post("/v1/embeddings")
def embed_documents(body: DocumentEmbeddingRequest, request: Request) -> dict:
    embedder: ScientificEmbedder = request.app.state.embedder
    embeddings = embedder.encode_documents(body.texts)
    return {
        "model": MODEL_NAME,
        "dimension": embedder.dim,
        "embeddings": embeddings.tolist(),
    }


@app.post("/v1/embeddings/query")
def embed_query(body: QueryEmbeddingRequest, request: Request) -> dict:
    embedder: ScientificEmbedder = request.app.state.embedder
    embedding = embedder.encode_query(body.query)
    return {
        "model": MODEL_NAME,
        "dimension": embedder.dim,
        "embedding": embedding.tolist(),
    }
