"""Create a demo Agent for showcase purposes."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import async_session_factory, engine
from app.models import Base
from app.models.agent import Agent
from sqlalchemy import select

DEMO_AGENT = {
    "name": "FlowDesk 智能助手",
    "welcome_message": "你好！我是 FlowDesk 智能客服助手，有什么可以帮你的吗？",
    "system_prompt": (
        "你是 FlowDesk AI 的智能客服助手。请用简洁、专业、友好的语气回答用户问题。\n"
        "回答要点：\n"
        "1. 先理解用户意图，必要时追问\n"
        "2. 回答简明扼要，分点列出\n"
        "3. 不确定的信息要诚实说明\n"
        "4. 涉及价格、合同等敏感问题时，建议转接人工客服"
    ),
    "model_provider": "deepseek",
    "temperature": 0.7,
    "handoff_threshold": 0.4,
    "status": "active",
}


async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as db:
        result = await db.execute(select(Agent).where(Agent.name == DEMO_AGENT["name"]))
        existing = result.scalar_one_or_none()

        if existing:
            print(f"\n演示 Agent 已存在")
            print(f"  ID:   {existing.id}")
            print(f"  名称: {existing.name}")
            print(f"\n访客对话地址: http://localhost:3000/chat/{existing.id}")
        else:
            agent = Agent(**DEMO_AGENT)
            db.add(agent)
            await db.commit()
            await db.refresh(agent)
            print(f"\n演示 Agent 创建成功!")
            print(f"  ID:   {agent.id}")
            print(f"  名称: {agent.name}")
            print(f"\n访客对话地址: http://localhost:3000/chat/{agent.id}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
