from __future__ import annotations

"""AIService wraps the RAG pipeline for use by API routes and WebSocket handlers."""

from collections.abc import AsyncGenerator

import structlog
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select

from app.models.agent import Agent
from app.models.conversation import Conversation, Message
from app.schemas.conversation import SuggestionResponse, CitationItem

logger = structlog.get_logger()


class AIService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_stream(
        self,
        conversation_id: str,
        user_message: str,
    ) -> AsyncGenerator[dict, None]:
        """Run the full RAG pipeline with streaming output.

        Yields dicts of form:
          {"type": "token", "data": "..."}
          {"type": "complete", "data": {...}}
        """
        from app.ai.pipeline import get_pipeline

        import uuid
        conv_stmt = (
            select(Conversation)
            .options(
                selectinload(Conversation.agent).selectinload(Agent.knowledge_bases),
                selectinload(Conversation.messages),
            )
            .where(Conversation.id == uuid.UUID(conversation_id))
        )
        result = await self.db.execute(conv_stmt)
        conv = result.scalar_one_or_none()
        if not conv:
            yield {"type": "complete", "data": {"content": "对话不存在", "confidence": 0, "citations": [], "should_handoff": False}}
            return

        history = sorted(conv.messages, key=lambda m: m.created_at)

        try:
            pipeline = get_pipeline()
        except RuntimeError as e:
            logger.error("ai_stream_error", error=str(e), conversation_id=conversation_id)
            yield {"type": "complete", "data": {
                "content": "AI暂时不可用，请稍后再试（服务正在初始化）",
                "confidence": 0,
                "citations": [],
                "should_handoff": True,
            }}
            return

        try:
            async for event in pipeline.process(
                user_message=user_message,
                agent=conv.agent,
                conversation=conv,
                history=history,
            ):
                yield {"type": event.type, "data": event.data}
        except Exception as e:
            logger.error("ai_stream_error", error=str(e), conversation_id=conversation_id)
            yield {"type": "complete", "data": {
                "content": "AI暂时不可用，请稍后再试",
                "confidence": 0,
                "citations": [],
                "should_handoff": True,
            }}

    async def generate_suggestion(self, conversation_id: str) -> SuggestionResponse:
        """Generate an AI suggestion for the operator (non-streaming)."""
        from app.ai.pipeline import get_pipeline
        import uuid

        conv_stmt = (
            select(Conversation)
            .options(
                selectinload(Conversation.agent).selectinload(Agent.knowledge_bases),
                selectinload(Conversation.messages),
            )
            .where(Conversation.id == uuid.UUID(conversation_id))
        )
        result = await self.db.execute(conv_stmt)
        conv = result.scalar_one_or_none()
        if not conv:
            return SuggestionResponse(content="对话不存在", citations=[])

        pipeline = get_pipeline()
        history = sorted(conv.messages, key=lambda m: m.created_at)

        visitor_messages = [m for m in history if m.sender_type == "visitor"]
        last_visitor_msg = visitor_messages[-1].content if visitor_messages else ""

        try:
            full_response = ""
            citations_raw: list[dict] = []
            async for event in pipeline.process(
                user_message=last_visitor_msg,
                agent=conv.agent,
                conversation=conv,
                history=history,
            ):
                if event.type == "token":
                    full_response += event.data
                elif event.type == "complete":
                    full_response = event.data.get("content", full_response)
                    citations_raw = event.data.get("citations", [])

            citations = [
                CitationItem(
                    document_id=c.get("document_name", ""),
                    snippet=c.get("document_name"),
                )
                for c in citations_raw
            ]
            return SuggestionResponse(content=full_response, citations=citations)

        except Exception as e:
            logger.error("suggestion_error", error=str(e))
            return SuggestionResponse(content="AI建议生成失败", citations=[])
