from __future__ import annotations

import structlog
from sentence_transformers import SentenceTransformer

from app.config import settings

logger = structlog.get_logger()

_embedding_manager: "EmbeddingManager | None" = None


class EmbeddingManager:
    """Manages loading and inference of the text embedding model."""

    def __init__(self):
        logger.info("loading_embedding_model", model=settings.EMBEDDING_MODEL, device=settings.EMBEDDING_DEVICE)
        self.model = SentenceTransformer(
            settings.EMBEDDING_MODEL,
            device=settings.EMBEDDING_DEVICE,
        )
        logger.info("embedding_model_loaded", dimension=self.model.get_sentence_embedding_dimension())

    def encode(self, text: str) -> list[float]:
        return self.model.encode(text, normalize_embeddings=True).tolist()

    def encode_batch(self, texts: list[str], batch_size: int = 32) -> list[list[float]]:
        return self.model.encode(texts, normalize_embeddings=True, batch_size=batch_size).tolist()

    @property
    def dimension(self) -> int:
        return self.model.get_sentence_embedding_dimension()


def init_embedding_manager() -> EmbeddingManager:
    global _embedding_manager
    _embedding_manager = EmbeddingManager()
    return _embedding_manager


def get_embedding_manager() -> EmbeddingManager:
    if _embedding_manager is None:
        raise RuntimeError("EmbeddingManager not initialized. Call init_embedding_manager() first.")
    return _embedding_manager
