import json
import uuid

import structlog
from fastapi import WebSocket, WebSocketDisconnect

from app.core.database import async_session_factory
from app.core.security import decode_access_token
from app.services.chat import ChatService
from app.ws.manager import manager

logger = structlog.get_logger()


async def operator_ws_endpoint(websocket: WebSocket):
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4001, reason="Missing token")
        return

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        await websocket.close(code=4001, reason="Invalid token")
        return

    user_id = payload["sub"]
    await websocket.accept()
    manager.register_operator(user_id, websocket)

    try:
        await websocket.send_json({
            "type": "connected",
            "user_id": user_id,
        })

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

            conversation_id = data.get("conversation_id")
            if not conversation_id:
                await websocket.send_json({"type": "error", "code": "MISSING_FIELD", "message": "缺少conversation_id"})
                continue

            async with async_session_factory() as db:
                chat_service = ChatService(db)

                if msg_type == "operator_message":
                    content = data.get("content", "").strip()
                    if not content:
                        continue

                    await chat_service.add_message(
                        conversation_id=uuid.UUID(conversation_id),
                        sender_type="operator",
                        content=content,
                    )

                    visitor_id = manager.conversation_to_visitor.get(conversation_id)
                    if visitor_id:
                        await manager.send_to_visitor(visitor_id, {
                            "type": "operator_message",
                            "message_id": str(uuid.uuid4()),
                            "content": content,
                            "operator_name": "客服",
                        })

                elif msg_type == "takeover":
                    result = await chat_service.takeover(conversation_id, user_id)
                    await manager.send_to_operator(user_id, {
                        "type": "conversation_update",
                        "conversation_id": conversation_id,
                        "status": result.status,
                        "operator_id": user_id,
                    })

                    visitor_id = manager.conversation_to_visitor.get(conversation_id)
                    if visitor_id:
                        await manager.send_to_visitor(visitor_id, {
                            "type": "status_change",
                            "status": "human_processing",
                        })

                elif msg_type == "return_to_ai":
                    result = await chat_service.return_to_ai(conversation_id)
                    await manager.send_to_operator(user_id, {
                        "type": "conversation_update",
                        "conversation_id": conversation_id,
                        "status": result.status,
                    })

                    visitor_id = manager.conversation_to_visitor.get(conversation_id)
                    if visitor_id:
                        await manager.send_to_visitor(visitor_id, {
                            "type": "status_change",
                            "status": "ai_processing",
                        })

                elif msg_type == "close":
                    result = await chat_service.close_conversation(conversation_id)
                    await manager.broadcast_to_operators({
                        "type": "conversation_update",
                        "conversation_id": conversation_id,
                        "status": "closed",
                    })

                    visitor_id = manager.conversation_to_visitor.get(conversation_id)
                    if visitor_id:
                        await manager.send_to_visitor(visitor_id, {
                            "type": "status_change",
                            "status": "closed",
                        })

    except WebSocketDisconnect:
        logger.info("operator_ws_disconnect", user_id=user_id)
    except Exception as e:
        logger.error("operator_ws_error", error=str(e), user_id=user_id)
    finally:
        manager.unregister_operator(user_id)
