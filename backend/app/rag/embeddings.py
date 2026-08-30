"""
Embedding provider abstraction so the vector backend / embedding model
can be swapped without touching ingestion or retrieval code
(spec section 24: "design so the vector database can be changed easily").

Default provider is local sentence-transformers (all-MiniLM-L6-v2, 384-dim,
multilingual-capable variants exist too — see EMBEDDING_MODEL in .env) so
the system works fully offline with no API key, per the "no hallucinated /
no external dependency for core retrieval" spirit of the spec.
"""
from functools import lru_cache

from app.config import settings


class EmbeddingProvider:
    def embed(self, texts: list[str]) -> list[list[float]]:
        raise NotImplementedError

    def embed_one(self, text: str) -> list[float]:
        return self.embed([text])[0]


class LocalEmbeddingProvider(EmbeddingProvider):
    """Runs a sentence-transformers model on CPU/GPU locally."""

    def __init__(self, model_name: str):
        from sentence_transformers import SentenceTransformer
        self.model = SentenceTransformer(model_name)

    def embed(self, texts: list[str]) -> list[list[float]]:
        vectors = self.model.encode(texts, normalize_embeddings=True)
        return [v.tolist() for v in vectors]


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """Optional: use OpenAI's embeddings API instead of a local model."""

    def __init__(self, model_name: str = "text-embedding-3-small"):
        from openai import OpenAI
        self.client = OpenAI()
        self.model_name = model_name

    def embed(self, texts: list[str]) -> list[list[float]]:
        resp = self.client.embeddings.create(model=self.model_name, input=texts)
        return [d.embedding for d in resp.data]


@lru_cache
def get_embedding_provider() -> EmbeddingProvider:
    if settings.EMBEDDING_PROVIDER == "openai":
        return OpenAIEmbeddingProvider()
    return LocalEmbeddingProvider(settings.EMBEDDING_MODEL)
