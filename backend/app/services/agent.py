from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundError
from app.models.agent import Agent
from app.models.conversation import Conversation
from app.models.knowledge import KnowledgeBase
from app.schemas.agent import (
    AgentCreate,
    AgentDetailResponse,
    AgentResponse,
    AgentUpdate,
    KnowledgeBaseSummary,
    WidgetCodeResponse,
)


class AgentService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_agents(self, page: int = 1, page_size: int = 20) -> tuple[list[AgentResponse], int]:
        count_stmt = select(func.count()).select_from(Agent)
        total = (await self.db.execute(count_stmt)).scalar() or 0

        offset = (page - 1) * page_size
        stmt = select(Agent).order_by(Agent.created_at.desc()).offset(offset).limit(page_size)
        result = await self.db.execute(stmt)
        agents = result.scalars().all()

        items = []
        for agent in agents:
            conv_count = await self._conversation_count(agent.id)
            items.append(AgentResponse(
                id=str(agent.id),
                name=agent.name,
                status=agent.status,
                welcome_message=agent.welcome_message,
                model_provider=agent.model_provider,
                temperature=agent.temperature,
                handoff_threshold=agent.handoff_threshold,
                conversation_count=conv_count,
                created_at=agent.created_at,
            ))
        return items, total

    async def get_agent(self, agent_id: str) -> AgentDetailResponse:
        stmt = (
            select(Agent)
            .options(selectinload(Agent.knowledge_bases))
            .where(Agent.id == uuid.UUID(agent_id))
        )
        result = await self.db.execute(stmt)
        agent = result.scalar_one_or_none()
        if not agent:
            raise NotFoundError("Agent")

        conv_count = await self._conversation_count(agent.id)
        kb_summaries = []
        for kb in agent.knowledge_bases:
            doc_count = await self._document_count(kb.id)
            kb_summaries.append(KnowledgeBaseSummary(
                id=str(kb.id), name=kb.name, document_count=doc_count
            ))

        return AgentDetailResponse(
            id=str(agent.id),
            name=agent.name,
            status=agent.status,
            welcome_message=agent.welcome_message,
            system_prompt=agent.system_prompt,
            model_provider=agent.model_provider,
            temperature=agent.temperature,
            handoff_threshold=agent.handoff_threshold,
            conversation_count=conv_count,
            knowledge_bases=kb_summaries,
            created_at=agent.created_at,
            updated_at=agent.updated_at,
        )

    async def create_agent(self, data: AgentCreate) -> AgentResponse:
        agent = Agent(**data.model_dump())
        self.db.add(agent)
        await self.db.commit()
        await self.db.refresh(agent)
        return AgentResponse(
            id=str(agent.id),
            name=agent.name,
            status=agent.status,
            welcome_message=agent.welcome_message,
            model_provider=agent.model_provider,
            temperature=agent.temperature,
            handoff_threshold=agent.handoff_threshold,
            conversation_count=0,
            created_at=agent.created_at,
        )

    async def update_agent(self, agent_id: str, data: AgentUpdate) -> AgentDetailResponse:
        stmt = select(Agent).where(Agent.id == uuid.UUID(agent_id))
        result = await self.db.execute(stmt)
        agent = result.scalar_one_or_none()
        if not agent:
            raise NotFoundError("Agent")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(agent, key, value)

        await self.db.commit()
        await self.db.refresh(agent)
        return await self.get_agent(agent_id)

    async def delete_agent(self, agent_id: str) -> None:
        stmt = select(Agent).where(Agent.id == uuid.UUID(agent_id))
        result = await self.db.execute(stmt)
        agent = result.scalar_one_or_none()
        if not agent:
            raise NotFoundError("Agent")
        await self.db.delete(agent)
        await self.db.commit()

    async def get_widget_code(self, agent_id: str) -> WidgetCodeResponse:
        stmt = select(Agent).where(Agent.id == uuid.UUID(agent_id))
        result = await self.db.execute(stmt)
        agent = result.scalar_one_or_none()
        if not agent:
            raise NotFoundError("Agent")

        script_tag = (
            f'<script src="/widget.js" '
            f'data-agent-id="{agent_id}" '
            f'data-server="{{HOST}}"></script>'
        )
        return WidgetCodeResponse(script_tag=script_tag, agent_id=agent_id)

    async def _conversation_count(self, agent_id: uuid.UUID) -> int:
        stmt = select(func.count()).select_from(Conversation).where(Conversation.agent_id == agent_id)
        return (await self.db.execute(stmt)).scalar() or 0

    async def _document_count(self, kb_id: uuid.UUID) -> int:
        from app.models.knowledge import Document
        stmt = select(func.count()).select_from(Document).where(Document.knowledge_base_id == kb_id)
        return (await self.db.execute(stmt)).scalar() or 0
