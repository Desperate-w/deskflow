from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, Response, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.core.database import async_session_factory
from app.models.user import User
from app.services.knowledge import KBService
from app.schemas.knowledge import KBCreate

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


@router.get("")
async def list_knowledge_bases(
    page: int = 1,
    page_size: int = 20,
    agent_id: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    items, total = await service.list_knowledge_bases(page, page_size, agent_id)
    return {
        "data": [item.model_dump() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("")
async def create_knowledge_base(
    data: KBCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    result = await service.create_knowledge_base(data)
    return {"data": result.model_dump()}


@router.get("/{kb_id}")
async def get_knowledge_base(
    kb_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    result = await service.get_knowledge_base(kb_id)
    return {"data": result.model_dump()}


@router.delete("/{kb_id}", status_code=204)
async def delete_knowledge_base(
    kb_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    await service.delete_knowledge_base(kb_id)
    return Response(status_code=204)


@router.post("/{kb_id}/documents", status_code=202)
async def upload_document(
    kb_id: str,
    file: UploadFile,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    content = await file.read()
    service = KBService(db)
    result = await service.upload_document(
        kb_id, file.filename or "unknown", content, file.content_type or ""
    )

    async def _process(doc_id: str):
        async with async_session_factory() as session:
            svc = KBService(session)
            await svc.process_document(doc_id)

    background_tasks.add_task(_process, result.id)
    return {"data": result.model_dump()}


@router.delete("/{kb_id}/documents/{doc_id}", status_code=204)
async def delete_document(
    kb_id: str,
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    await service.delete_document(kb_id, doc_id)
    return Response(status_code=204)


@router.get("/{kb_id}/documents/{doc_id}/content")
async def get_document_content(
    kb_id: str,
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = KBService(db)
    result = await service.get_document_content(kb_id, doc_id)
    return {"data": result.model_dump()}
