from __future__ import annotations

import json
import uuid

import structlog
from fastapi import WebSocket, WebSocketDisconnect

from app.core.database import async_session_factory
from app.services.ai import AIService
from app.services.chat import ChatService
from app.ws.manager import manager

logger = structlog.get_logger()

MAX_MESSAGE_LENGTH = 4096


async def visitor_ws_endpoint(websocket: WebSocket, agent_id: str):
    await websocket.accept()

    session_id = websocket.query_params.get("session_id")
    visitor_id: str | None = None
    conversation_id: str | None = None

    try:
        async with async_session_factory() as db:
            chat_service = ChatService(db)
            visitor_data = await chat_service.create_visitor(
                agent_id=agent_id,
                session_id=session_id,
                metadata=None,
            )
            visitor_id = visitor_data["visitor_id"]

            manager.register_visitor(agent_id, visitor_id, websocket)

            await websocket.send_json({
                "type": "connected",
                "visitor_id": visitor_id,
                "session_id": visitor_data["session_id"],
                "agent": visitor_data["agent"],
            })

            conv_result = await chat_service.start_conversation(visitor_id, agent_id)
            conversation_id = conv_result.conversation_id
            manager.bind_conversation(visitor_id, conversation_id)

        while True:
            raw = await websocket.receive_text()
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "code": "INVALID_JSON", "message": "无效的JSON格式"})
                continue

            msg_type = data.get("type")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if msg_type == "visitor_message":
                content = data.get("content", "").strip()
                if not content:
                    continue
                if len(content) > MAX_MESSAGE_LENGTH:
                    await websocket.send_json({
                        "type": "error",
                        "code": "MESSAGE_TOO_LONG",
                        "message": f"消息长度不能超过{MAX_MESSAGE_LENGTH}字符",
                    })
                    continue

                async with async_session_factory() as db:
                    chat_service = ChatService(db)
                    await chat_service.add_message(
                        conversation_id=uuid.UUID(conversation_id),
                        sender_type="visitor",
                        content=content,
                    )

                    # Forward to operators
                    await manager.broadcast_to_operators({
                        "type": "visitor_message",
                        "conversation_id": conversation_id,
                        "message": {"content": content, "sender_type": "visitor"},
                    })

                    # Trigger AI pipeline
                    ai_service = AIService(db)
                    message_id = str(uuid.uuid4())

                    full_response = ""
                    try:
                        async for event in ai_service.generate_stream(conversation_id, content):
                            if event["type"] == "token":
                                await manager.send_to_visitor(visitor_id, {
                                    "type": "ai_token",
                                    "token": event["data"],
                                    "message_id": message_id,
                                })
                                full_response += event["data"]
                            elif event["type"] == "complete":
                                complete_data = event["data"]
                                await chat_service.add_message(
                                    conversation_id=uuid.UUID(conversation_id),
                                    sender_type="ai",
                                    content=complete_data["content"],
                                    citations={"sources": complete_data.get("citations", [])},
                                    confidence=complete_data.get("confidence"),
                                )
                                await manager.send_to_visitor(visitor_id, {
                                    "type": "ai_complete",
                                    "message_id": message_id,
                                    "content": complete_data["content"],
                                    "citations": complete_data.get("citations", []),
                                    "confidence": complete_data.get("confidence"),
                                })

                                if complete_data.get("should_handoff"):
                                    await chat_service.takeover_to_pending(conversation_id)
                                    await manager.send_to_visitor(visitor_id, {
                                        "type": "status_change",
                                        "status": "pending_human",
                                        "message": "正在为您转接人工客服",
                                    })
                                    await manager.broadcast_to_operators({
                                        "type": "new_conversation",
                                        "conversation_id": conversation_id,
                                    })
                    except Exception as ai_err:
                        logger.error("visitor_ai_error", error=str(ai_err), visitor_id=visitor_id)
                        try:
                            await manager.send_to_visitor(visitor_id, {
                                "type": "ai_complete",
                                "message_id": message_id,
                                "content": "AI暂时不可用，请稍后再试",
                                "citations": [],
                                "confidence": 0,
                            })
                        except Exception:
                            pass

    except WebSocketDisconnect:
        logger.info("visitor_ws_disconnect", visitor_id=visitor_id)
    except Exception as e:
        logger.error("visitor_ws_error", error=str(e), visitor_id=visitor_id)
    finally:
        if visitor_id:
            manager.unregister_visitor(agent_id, visitor_id)
