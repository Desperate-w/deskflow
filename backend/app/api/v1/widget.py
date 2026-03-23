from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.conversation import CreateVisitorRequest, StartConversationRequest
from app.services.chat import ChatService

router = APIRouter(prefix="/widget", tags=["widget"])


@router.post("/visitors")
async def create_visitor(
    data: CreateVisitorRequest,
    db: AsyncSession = Depends(get_db),
):
    service = ChatService(db)
    result = await service.create_visitor(data.agent_id, data.session_id, data.metadata)
    return {"data": result}


@router.post("/conversations")
async def start_conversation(
    data: StartConversationRequest,
    db: AsyncSession = Depends(get_db),
):
    service = ChatService(db)
    result = await service.start_conversation(data.visitor_id, data.agent_id)
    return {"data": result.model_dump()}


@router.get("/conversations/{conv_id}/messages")
async def get_widget_messages(
    conv_id: str,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    service = ChatService(db)
    items, total = await service.get_messages(conv_id, page, page_size)
    return {
        "data": [item.model_dump() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
