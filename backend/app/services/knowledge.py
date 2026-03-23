from __future__ import annotations

import os
import uuid
from pathlib import Path

import structlog
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.core.exceptions import NotFoundError, ValidationError
from app.models.knowledge import Chunk, Document, KnowledgeBase
from app.schemas.knowledge import (
    DocumentContentResponse,
    DocumentResponse,
    KBCreate,
    KBDetailResponse,
    KBResponse,
    ChunkResponse,
)

logger = structlog.get_logger()


class KBService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_knowledge_bases(
        self, page: int = 1, page_size: int = 20, agent_id: str | None = None
    ) -> tuple[list[KBResponse], int]:
        base_stmt = select(KnowledgeBase)
        count_stmt = select(func.count()).select_from(KnowledgeBase)

        if agent_id:
            base_stmt = base_stmt.where(KnowledgeBase.agent_id == uuid.UUID(agent_id))
            count_stmt = count_stmt.where(KnowledgeBase.agent_id == uuid.UUID(agent_id))

        total = (await self.db.execute(count_stmt)).scalar() or 0

        offset = (page - 1) * page_size
        stmt = base_stmt.order_by(KnowledgeBase.created_at.desc()).offset(offset).limit(page_size)
        result = await self.db.execute(stmt)
        kbs = result.scalars().all()

        items = []
        for kb in kbs:
            doc_count_stmt = select(func.count()).select_from(Document).where(
                Document.knowledge_base_id == kb.id
            )
            doc_count = (await self.db.execute(doc_count_stmt)).scalar() or 0
            items.append(KBResponse(
                id=str(kb.id),
                name=kb.name,
                description=kb.description,
                agent_id=str(kb.agent_id),
                document_count=doc_count,
                created_at=kb.created_at,
            ))
        return items, total

    async def get_knowledge_base(self, kb_id: str) -> KBDetailResponse:
        stmt = (
            select(KnowledgeBase)
            .options(selectinload(KnowledgeBase.documents))
            .where(KnowledgeBase.id == uuid.UUID(kb_id))
        )
        result = await self.db.execute(stmt)
        kb = result.scalar_one_or_none()
        if not kb:
            raise NotFoundError("知识库")

        return KBDetailResponse(
            id=str(kb.id),
            name=kb.name,
            description=kb.description,
            agent_id=str(kb.agent_id),
            documents=[
                DocumentResponse(
                    id=str(doc.id),
                    filename=doc.filename,
                    file_type=doc.file_type,
                    file_size=doc.file_size,
                    status=doc.status,
                    chunk_count=doc.chunk_count,
                    created_at=doc.created_at,
                )
                for doc in kb.documents
            ],
            created_at=kb.created_at,
            updated_at=kb.updated_at,
        )

    async def create_knowledge_base(self, data: KBCreate) -> KBResponse:
        kb = KnowledgeBase(
            name=data.name,
            description=data.description,
            agent_id=uuid.UUID(data.agent_id),
        )
        self.db.add(kb)
        await self.db.commit()
        await self.db.refresh(kb)
        return KBResponse(
            id=str(kb.id),
            name=kb.name,
            description=kb.description,
            agent_id=str(kb.agent_id),
            document_count=0,
            created_at=kb.created_at,
        )

    async def delete_knowledge_base(self, kb_id: str) -> None:
        stmt = select(KnowledgeBase).where(KnowledgeBase.id == uuid.UUID(kb_id))
        result = await self.db.execute(stmt)
        kb = result.scalar_one_or_none()
        if not kb:
            raise NotFoundError("知识库")
        await self.db.delete(kb)
        await self.db.commit()

    async def upload_document(
        self, kb_id: str, filename: str, file_content: bytes, file_type: str
    ) -> DocumentResponse:
        stmt = select(KnowledgeBase).where(KnowledgeBase.id == uuid.UUID(kb_id))
        result = await self.db.execute(stmt)
        kb = result.scalar_one_or_none()
        if not kb:
            raise NotFoundError("知识库")

        file_size = len(file_content)
        max_size = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        if file_size > max_size:
            raise ValidationError(f"文件大小超过限制（最大{settings.MAX_FILE_SIZE_MB}MB）")

        upload_dir = Path(settings.UPLOAD_DIR) / str(kb_id)
        upload_dir.mkdir(parents=True, exist_ok=True)

        doc_id = uuid.uuid4()
        file_path = upload_dir / f"{doc_id}_{filename}"
        file_path.write_bytes(file_content)

        document = Document(
            id=doc_id,
            knowledge_base_id=uuid.UUID(kb_id),
            filename=filename,
            file_type=file_type,
            file_size=file_size,
            file_path=str(file_path),
            status="uploading",
        )
        self.db.add(document)
        await self.db.commit()
        await self.db.refresh(document)

        return DocumentResponse(
            id=str(document.id),
            filename=document.filename,
            file_type=document.file_type,
            file_size=document.file_size,
            status=document.status,
            chunk_count=0,
            created_at=document.created_at,
        )

    async def delete_document(self, kb_id: str, doc_id: str) -> None:
        stmt = select(Document).where(
            Document.id == uuid.UUID(doc_id),
            Document.knowledge_base_id == uuid.UUID(kb_id),
        )
        result = await self.db.execute(stmt)
        doc = result.scalar_one_or_none()
        if not doc:
            raise NotFoundError("文档")

        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)

        await self.db.delete(doc)
        await self.db.commit()

    async def get_document_content(self, kb_id: str, doc_id: str) -> DocumentContentResponse:
        stmt = (
            select(Document)
            .options(selectinload(Document.chunks))
            .where(
                Document.id == uuid.UUID(doc_id),
                Document.knowledge_base_id == uuid.UUID(kb_id),
            )
        )
        result = await self.db.execute(stmt)
        doc = result.scalar_one_or_none()
        if not doc:
            raise NotFoundError("文档")

        chunks = [
            ChunkResponse(
                id=str(chunk.id),
                content=chunk.content,
                chunk_index=chunk.chunk_index,
                vector_id=chunk.vector_id,
            )
            for chunk in sorted(doc.chunks, key=lambda c: c.chunk_index)
        ]

        return DocumentContentResponse(
            id=str(doc.id),
            filename=doc.filename,
            file_type=doc.file_type,
            chunks=chunks,
        )

    async def process_document(self, doc_id: str) -> None:
        """Background task: extract text, chunk, embed, store to ChromaDB."""
        from app.ai.embedder import get_embedding_manager
        from app.ai.retriever import get_chroma_collection

        stmt = (
            select(Document)
            .options(selectinload(Document.knowledge_base))
            .where(Document.id == uuid.UUID(doc_id))
        )
        result = await self.db.execute(stmt)
        doc = result.scalar_one_or_none()
        if not doc:
            return

        try:
            doc.status = "processing"
            await self.db.commit()

            text = self._extract_text(doc.file_path, doc.file_type)
            chunks_text = self._split_text(text)

            embedder = get_embedding_manager()
            embeddings = embedder.encode_batch(chunks_text)

            collection = get_chroma_collection()

            chunk_records = []
            vector_ids = []
            metadatas = []
            for i, (chunk_text, embedding) in enumerate(zip(chunks_text, embeddings)):
                vector_id = f"{doc.id}_{i}"
                chunk = Chunk(
                    document_id=doc.id,
                    content=chunk_text,
                    chunk_index=i,
                    vector_id=vector_id,
                )
                chunk_records.append(chunk)
                vector_ids.append(vector_id)
                metadatas.append({
                    "kb_id": str(doc.knowledge_base_id),
                    "document_id": str(doc.id),
                    "document_name": doc.filename,
                    "chunk_index": i,
                })

            if vector_ids:
                collection.add(
                    ids=vector_ids,
                    embeddings=embeddings,
                    metadatas=metadatas,
                    documents=chunks_text,
                )

            self.db.add_all(chunk_records)
            doc.chunk_count = len(chunk_records)
            doc.status = "ready"
            await self.db.commit()
            logger.info("document_processed", doc_id=str(doc.id), chunks=len(chunk_records))

        except Exception as e:
            logger.error("document_processing_failed", doc_id=str(doc.id), error=str(e))
            doc.status = "failed"
            await self.db.commit()

    @staticmethod
    def _extract_text(file_path: str, file_type: str) -> str:
        if file_type in ("text/plain", ".txt"):
            return Path(file_path).read_text(encoding="utf-8")
        elif file_type in ("application/pdf", ".pdf"):
            from pypdf import PdfReader
            reader = PdfReader(file_path)
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        elif file_type in ("text/markdown", ".md"):
            return Path(file_path).read_text(encoding="utf-8")
        elif file_type in ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"):
            from docx import Document
            doc = Document(file_path)
            return "\n".join(paragraph.text for paragraph in doc.paragraphs)
        else:
            return Path(file_path).read_text(encoding="utf-8", errors="replace")

    @staticmethod
    def _split_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
        if not text.strip():
            return []
        chunks = []
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunks.append(text[start:end])
            start = end - overlap
        return chunks
