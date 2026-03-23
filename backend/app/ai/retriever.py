from __future__ import annotations

from dataclasses import dataclass

import chromadb
import structlog

from app.ai.embedder import get_embedding_manager
from app.config import settings

logger = structlog.get_logger()

_chroma_client: chromadb.HttpClient | None = None
_collection: chromadb.Collection | None = None


@dataclass
class RetrievalResult:
    chunk_id: str
    content: str
    score: float
    document_name: str


def init_chroma() -> None:
    global _chroma_client, _collection
    _chroma_client = chromadb.HttpClient(
        host=settings.CHROMA_HOST,
        port=settings.CHROMA_PORT,
    )
    _collection = _chroma_client.get_or_create_collection(
        name="chunks",
        metadata={"hnsw:space": "cosine"},
    )
    logger.info("chromadb_initialized", host=settings.CHROMA_HOST, port=settings.CHROMA_PORT)


def get_chroma_collection() -> chromadb.Collection:
    if _collection is None:
        raise RuntimeError("ChromaDB not initialized. Call init_chroma() first.")
    return _collection


class KnowledgeRetriever:
    """Retrieves relevant knowledge chunks from ChromaDB."""

    def __init__(self):
        self.collection = get_chroma_collection()
        self.embedder = get_embedding_manager()

    async def retrieve(
        self,
        query: str,
        knowledge_base_ids: list[str],
        top_k: int = 5,
        min_relevance: float = 0.5,
    ) -> list[RetrievalResult]:
        if not knowledge_base_ids:
            return []

        query_embedding = self.embedder.encode(query)

        where_filter: dict
        if len(knowledge_base_ids) == 1:
            where_filter = {"kb_id": knowledge_base_ids[0]}
        else:
            where_filter = {"kb_id": {"$in": knowledge_base_ids}}

        try:
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                where=where_filter,
            )
        except Exception as e:
            logger.error("chroma_query_failed", error=str(e))
            return []

        if not results or not results["ids"] or not results["ids"][0]:
            return []

        filtered: list[RetrievalResult] = []
        for chunk_id, doc, distance, metadata in zip(
            results["ids"][0],
            results["documents"][0],
            results["distances"][0],
            results["metadatas"][0],
        ):
            score = 1 - distance
            if score >= min_relevance:
                filtered.append(RetrievalResult(
                    chunk_id=chunk_id,
                    content=doc,
                    score=round(score, 3),
                    document_name=metadata.get("document_name", ""),
                ))

        return filtered
