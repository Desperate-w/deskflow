from __future__ import annotations

from collections.abc import AsyncGenerator

from langchain_openai import ChatOpenAI
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from app.config import settings


class StreamGenerator:
    """Calls the DeepSeek API (OpenAI-compatible) for streaming and non-streaming generation."""

    def __init__(self):
        self.llm = ChatOpenAI(
            model=settings.DEEPSEEK_MODEL,
            api_key=settings.DEEPSEEK_API_KEY,
            base_url=settings.DEEPSEEK_BASE_URL,
            streaming=True,
        )

    async def generate_stream(
        self,
        messages: list[dict],
        temperature: float = 0.7,
    ) -> AsyncGenerator[str, None]:
        self.llm.temperature = temperature
        lc_messages = self._to_langchain_messages(messages)
        async for chunk in self.llm.astream(lc_messages):
            if chunk.content:
                yield chunk.content

    async def generate(
        self,
        messages: list[dict],
        temperature: float = 0.7,
    ) -> str:
        self.llm.temperature = temperature
        lc_messages = self._to_langchain_messages(messages)
        response = await self.llm.ainvoke(lc_messages)
        return response.content

    @staticmethod
    def _to_langchain_messages(messages: list[dict]) -> list:
        lc_msgs = []
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "system":
                lc_msgs.append(SystemMessage(content=content))
            elif role == "assistant":
                lc_msgs.append(AIMessage(content=content))
            else:
                lc_msgs.append(HumanMessage(content=content))
        return lc_msgs
