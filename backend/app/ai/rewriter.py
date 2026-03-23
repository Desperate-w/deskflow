from __future__ import annotations

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage

from app.config import settings

REWRITE_PROMPT = """基于以下对话历史，将用户最新的问题改写为一个独立的、不依赖上下文也能理解的检索查询。
只输出改写后的查询，不要解释。

对话历史：
{history}

用户问题：{question}
改写后的查询："""


class QueryRewriter:
    """Rewrites user queries in multi-turn conversations to standalone queries."""

    def __init__(self):
        self.llm = ChatOpenAI(
            model=settings.DEEPSEEK_MODEL,
            api_key=settings.DEEPSEEK_API_KEY,
            base_url=settings.DEEPSEEK_BASE_URL,
            temperature=0,
            max_tokens=200,
        )

    async def rewrite(
        self,
        user_message: str,
        conversation_history: list[dict],
    ) -> str:
        if len(conversation_history) == 0:
            return user_message

        history_text = "\n".join(
            f"{msg['role']}: {msg['content']}" for msg in conversation_history[-10:]
        )
        prompt = REWRITE_PROMPT.format(history=history_text, question=user_message)

        try:
            response = await self.llm.ainvoke([HumanMessage(content=prompt)])
            rewritten = response.content.strip()
            return rewritten if rewritten else user_message
        except Exception:
            return user_message
