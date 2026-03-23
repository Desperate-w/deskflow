from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db, require_admin
from app.models.user import User
from app.schemas.agent import AgentCreate, AgentUpdate
from app.services.agent import AgentService

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("")
async def list_agents(
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = AgentService(db)
    items, total = await service.list_agents(page, page_size)
    return {
        "data": [item.model_dump() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("")
async def create_agent(
    data: AgentCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    service = AgentService(db)
    result = await service.create_agent(data)
    return {"data": result.model_dump()}


@router.get("/{agent_id}")
async def get_agent(
    agent_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = AgentService(db)
    result = await service.get_agent(agent_id)
    return {"data": result.model_dump()}


@router.put("/{agent_id}")
async def update_agent(
    agent_id: str,
    data: AgentUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    service = AgentService(db)
    result = await service.update_agent(agent_id, data)
    return {"data": result.model_dump()}


@router.delete("/{agent_id}", status_code=204)
async def delete_agent(
    agent_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    service = AgentService(db)
    await service.delete_agent(agent_id)
    return Response(status_code=204)


@router.get("/{agent_id}/widget-code")
async def get_widget_code(
    agent_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    service = AgentService(db)
    result = await service.get_widget_code(agent_id)
    return {"data": result.model_dump()}
