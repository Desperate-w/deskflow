from __future__ import annotations

from collections.abc import AsyncGenerator
from dataclasses import dataclass
from typing import Any

import structlog

from app.ai.evaluator import ConfidenceEvaluator
from app.ai.generator import StreamGenerator
from app.ai.retriever import KnowledgeRetriever, RetrievalResult
from app.ai.rewriter import QueryRewriter

logger = structlog.get_logger()

_pipeline: "RAGPipeline | None" = None

DEFAULT_SYSTEM_PROMPT = """你是一个专业的AI客服助手。请根据提供的知识库信息准确回答用户问题。
如果知识库中没有相关信息，请诚实告知用户，不要编造答案。
回答应简洁、准确、友好。"""


@dataclass
class PipelineEvent:
    type: str  # "token" or "complete"
    data: Any


class RAGPipeline:
    """Main RAG pipeline orchestrator: rewrite -> retrieve -> assemble -> stream -> evaluate."""

    def __init__(self):
        self.rewriter = QueryRewriter()
        self.retriever = KnowledgeRetriever()
        self.generator = StreamGenerator()
        self.evaluator = ConfidenceEvaluator()

    async def process(
        self,
        user_message: str,
        agent: Any,
        conversation: Any,
        history: list,
    ) -> AsyncGenerator[PipelineEvent, None]:
        formatted_history = self._format_history(history)

        # Step 1: Query rewriting
        query = await self.rewriter.rewrite(user_message, formatted_history)
        logger.debug("query_rewritten", original=user_message, rewritten=query)

        # Step 2: Vector retrieval
        kb_ids = [str(kb.id) for kb in agent.knowledge_bases] if agent.knowledge_bases else []
        retrieval_results: list[RetrievalResult] = []
        if kb_ids:
            retrieval_results = await self.retriever.retrieve(
                query=query,
                knowledge_base_ids=kb_ids,
            )
        logger.debug("retrieval_done", count=len(retrieval_results))

        # Step 3: Build prompt messages
        messages = self._build_messages(
            system_prompt=agent.system_prompt or DEFAULT_SYSTEM_PROMPT,
            retrieval_results=retrieval_results,
            history=formatted_history,
            user_message=user_message,
        )

        # Step 4: Streaming generation
        full_response = ""
        try:
            async for token in self.generator.generate_stream(
                messages, temperature=agent.temperature
            ):
                full_response += token
                yield PipelineEvent(type="token", data=token)
        except Exception as e:
            logger.error("generation_error", error=str(e))
            if full_response:
                full_response += " [回答被中断]"
            else:
                full_response = "AI暂时不可用，请稍后再试。"
            yield PipelineEvent(type="token", data=full_response)

        # Step 5: Confidence evaluation
        confidence = self.evaluator.evaluate(retrieval_results, full_response)

        citations = [
            {"document_name": r.document_name, "chunk_id": r.chunk_id, "score": r.score}
            for r in retrieval_results
        ]

        yield PipelineEvent(
            type="complete",
            data={
                "content": full_response,
                "confidence": confidence,
                "citations": citations,
                "should_handoff": confidence < agent.handoff_threshold,
            },
        )

    def _build_messages(
        self,
        system_prompt: str,
        retrieval_results: list[RetrievalResult],
        history: list[dict],
        user_message: str,
    ) -> list[dict]:
        messages: list[dict] = []

        # System prompt
        messages.append({"role": "system", "content": system_prompt})

        # Knowledge context
        if retrieval_results:
            knowledge_text = "---知识库参考信息---\n"
            for i, r in enumerate(retrieval_results, 1):
                knowledge_text += f"[{i}] 来源：{r.document_name} (相关度: {r.score:.0%})\n{r.content}\n\n"
            messages.append({"role": "system", "content": knowledge_text})

        # Conversation history (last 10 turns)
        for msg in history[-20:]:
            messages.append(msg)

        # Current user message
        messages.append({"role": "user", "content": user_message})

        return messages

    @staticmethod
    def _format_history(history: list) -> list[dict]:
        formatted = []
        for msg in history[-20:]:
            if hasattr(msg, "sender_type"):
                role_map = {"visitor": "user", "ai": "assistant", "operator": "assistant", "system": "system"}
                formatted.append({
                    "role": role_map.get(msg.sender_type, "user"),
                    "content": msg.content,
                })
            elif isinstance(msg, dict):
                formatted.append(msg)
        return formatted


def init_pipeline() -> RAGPipeline:
    global _pipeline
    _pipeline = RAGPipeline()
    return _pipeline


def get_pipeline() -> RAGPipeline:
    if _pipeline is None:
        raise RuntimeError("RAGPipeline not initialized. Call init_pipeline() first.")
    return _pipeline
