from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.agent import Agent
from app.models.conversation import Conversation, Message
from app.models.visitor import Visitor
from app.schemas.conversation import (
    ConversationResponse,
    ConversationStatusResponse,
    MessageResponse,
    StartConversationResponse,
)


class ChatService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_conversations(
        self,
        page: int = 1,
        page_size: int = 20,
        status: str | None = None,
        agent_id: str | None = None,
    ) -> tuple[list[ConversationResponse], int]:
        base_stmt = select(Conversation).options(selectinload(Conversation.agent))
        count_stmt = select(func.count()).select_from(Conversation)

        if status:
            base_stmt = base_stmt.where(Conversation.status == status)
            count_stmt = count_stmt.where(Conversation.status == status)
        if agent_id:
            base_stmt = base_stmt.where(Conversation.agent_id == uuid.UUID(agent_id))
            count_stmt = count_stmt.where(Conversation.agent_id == uuid.UUID(agent_id))

        total = (await self.db.execute(count_stmt)).scalar() or 0
        offset = (page - 1) * page_size
        stmt = base_stmt.order_by(Conversation.updated_at.desc()).offset(offset).limit(page_size)
        result = await self.db.execute(stmt)
        conversations = result.scalars().all()

        items = []
        for conv in conversations:
            msg_count = await self._message_count(conv.id)
            items.append(ConversationResponse(
                id=str(conv.id),
                agent_id=str(conv.agent_id),
                agent_name=conv.agent.name if conv.agent else None,
                visitor_id=str(conv.visitor_id),
                status=conv.status,
                message_count=msg_count,
                created_at=conv.created_at,
                updated_at=conv.updated_at,
            ))
        return items, total

    async def get_conversation(self, conv_id: str) -> ConversationResponse:
        stmt = (
            select(Conversation)
            .options(selectinload(Conversation.agent))
            .where(Conversation.id == uuid.UUID(conv_id))
        )
        result = await self.db.execute(stmt)
        conv = result.scalar_one_or_none()
        if not conv:
            raise NotFoundError("对话")

        msg_count = await self._message_count(conv.id)
        return ConversationResponse(
            id=str(conv.id),
            agent_id=str(conv.agent_id),
            agent_name=conv.agent.name if conv.agent else None,
            visitor_id=str(conv.visitor_id),
            status=conv.status,
            message_count=msg_count,
            created_at=conv.created_at,
            updated_at=conv.updated_at,
        )

    async def get_messages(
        self, conv_id: str, page: int = 1, page_size: int = 20
    ) -> tuple[list[MessageResponse], int]:
        count_stmt = select(func.count()).select_from(Message).where(
            Message.conversation_id == uuid.UUID(conv_id)
        )
        total = (await self.db.execute(count_stmt)).scalar() or 0

        offset = (page - 1) * page_size
        stmt = (
            select(Message)
            .where(Message.conversation_id == uuid.UUID(conv_id))
            .order_by(Message.created_at.asc())
            .offset(offset)
            .limit(page_size)
        )
        result = await self.db.execute(stmt)
        messages = result.scalars().all()

        return [
            MessageResponse(
                id=str(msg.id),
                conversation_id=str(msg.conversation_id),
                sender_type=msg.sender_type,
                content=msg.content,
                citations=msg.citations,
                confidence=msg.confidence,
                is_suggestion=msg.is_suggestion,
                created_at=msg.created_at,
            )
            for msg in messages
        ], total

    async def takeover(self, conv_id: str, operator_id: str) -> ConversationStatusResponse:
        conv = await self._get_conversation_model(conv_id)
        if conv.status not in ("ai_processing", "pending_human"):
            raise ForbiddenError("当前状态不允许接管")

        conv.status = "human_processing"
        conv.assigned_operator_id = uuid.UUID(operator_id)
        await self.db.commit()

        await self._add_system_message(conv.id, "客服已接管对话")
        return ConversationStatusResponse(conversation_id=str(conv.id), status=conv.status)

    async def takeover_to_pending(self, conv_id: str) -> None:
        """Set conversation status to pending_human (triggered by low AI confidence)."""
        conv = await self._get_conversation_model(conv_id)
        if conv.status == "ai_processing":
            conv.status = "pending_human"
            await self.db.commit()
            await self._add_system_message(conv.id, "AI置信度较低，正在转接人工客服")

    async def return_to_ai(self, conv_id: str) -> ConversationStatusResponse:
        conv = await self._get_conversation_model(conv_id)
        if conv.status != "human_processing":
            raise ForbiddenError("仅人工处理中的对话可归还AI")

        conv.status = "ai_processing"
        conv.assigned_operator_id = None
        await self.db.commit()

        await self._add_system_message(conv.id, "对话已交回AI处理")
        return ConversationStatusResponse(conversation_id=str(conv.id), status=conv.status)

    async def close_conversation(self, conv_id: str) -> ConversationStatusResponse:
        conv = await self._get_conversation_model(conv_id)
        if conv.status == "closed":
            raise ForbiddenError("对话已关闭")

        conv.status = "closed"
        conv.closed_at = datetime.now(timezone.utc)
        await self.db.commit()

        await self._add_system_message(conv.id, "对话已关闭")
        return ConversationStatusResponse(conversation_id=str(conv.id), status=conv.status)

    async def create_visitor(
        self, agent_id: str, session_id: str | None, metadata: dict | None
    ) -> dict:
        agent_stmt = select(Agent).where(Agent.id == uuid.UUID(agent_id), Agent.status == "active")
        agent_result = await self.db.execute(agent_stmt)
        agent = agent_result.scalar_one_or_none()
        if not agent:
            raise NotFoundError("Agent")

        if session_id:
            existing = await self.db.execute(
                select(Visitor).where(Visitor.session_id == session_id)
            )
            visitor = existing.scalar_one_or_none()
            if visitor:
                return {
                    "visitor_id": str(visitor.id),
                    "session_id": visitor.session_id,
                    "agent": {"name": agent.name, "welcome_message": agent.welcome_message or ""},
                }

        session_id = session_id or uuid.uuid4().hex
        visitor = Visitor(
            session_id=session_id,
            agent_id=uuid.UUID(agent_id),
            metadata_=metadata or {},
        )
        self.db.add(visitor)
        await self.db.commit()
        await self.db.refresh(visitor)

        return {
            "visitor_id": str(visitor.id),
            "session_id": visitor.session_id,
            "agent": {"name": agent.name, "welcome_message": agent.welcome_message or ""},
        }

    async def start_conversation(
        self, visitor_id: str, agent_id: str
    ) -> StartConversationResponse:
        conv = Conversation(
            visitor_id=uuid.UUID(visitor_id),
            agent_id=uuid.UUID(agent_id),
            status="ai_processing",
        )
        self.db.add(conv)
        await self.db.commit()
        await self.db.refresh(conv)
        return StartConversationResponse(conversation_id=str(conv.id))

    async def add_message(
        self,
        conversation_id: uuid.UUID,
        sender_type: str,
        content: str,
        citations: dict | None = None,
        confidence: float | None = None,
        is_suggestion: bool = False,
    ) -> Message:
        msg = Message(
            conversation_id=conversation_id,
            sender_type=sender_type,
            content=content,
            citations=citations,
            confidence=confidence,
            is_suggestion=is_suggestion,
        )
        self.db.add(msg)
        await self.db.commit()
        await self.db.refresh(msg)
        return msg

    async def _get_conversation_model(self, conv_id: str) -> Conversation:
        stmt = select(Conversation).where(Conversation.id == uuid.UUID(conv_id))
        result = await self.db.execute(stmt)
        conv = result.scalar_one_or_none()
        if not conv:
            raise NotFoundError("对话")
        return conv

    async def _message_count(self, conv_id: uuid.UUID) -> int:
        stmt = select(func.count()).select_from(Message).where(Message.conversation_id == conv_id)
        return (await self.db.execute(stmt)).scalar() or 0

    async def _add_system_message(self, conv_id: uuid.UUID, content: str) -> None:
        msg = Message(
            conversation_id=conv_id,
            sender_type="system",
            content=content,
        )
        self.db.add(msg)
        await self.db.commit()
