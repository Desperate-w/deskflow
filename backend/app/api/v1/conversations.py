from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.services.ai import AIService
from app.services.chat import ChatService

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.get("")
async def list_conversations(
    page: int = 1,
    page_size: int = 20,
    status: str | None = None,
    agent_id: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = ChatService(db)
    items, total = await service.list_conversations(page, page_size, status, agent_id)
    return {
        "data": [item.model_dump() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{conv_id}")
async def get_conversation(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = ChatService(db)
    result = await service.get_conversation(conv_id)
    return {"data": result.model_dump()}


@router.get("/{conv_id}/messages")
async def get_messages(
    conv_id: str,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = ChatService(db)
    items, total = await service.get_messages(conv_id, page, page_size)
    return {
        "data": [item.model_dump() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/{conv_id}/takeover")
async def takeover(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = ChatService(db)
    result = await service.takeover(conv_id, str(current_user.id))
    return {"data": result.model_dump()}


@router.post("/{conv_id}/return-to-ai")
async def return_to_ai(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = ChatService(db)
    result = await service.return_to_ai(conv_id)
    return {"data": result.model_dump()}


@router.post("/{conv_id}/close")
async def close_conversation(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = ChatService(db)
    result = await service.close_conversation(conv_id)
    return {"data": result.model_dump()}


@router.get("/{conv_id}/suggestion")
async def get_suggestion(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = AIService(db)
    result = await service.generate_suggestion(conv_id)
    return {"data": result.model_dump()}
