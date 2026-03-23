from __future__ import annotations

import structlog
from fastapi import WebSocket

logger = structlog.get_logger()


class ConnectionManager:
    """Manages active WebSocket connections for visitors and operators."""

    def __init__(self):
        # agent_id -> { visitor_id: WebSocket }
        self.visitor_connections: dict[str, dict[str, WebSocket]] = {}
        # user_id -> WebSocket
        self.operator_connections: dict[str, WebSocket] = {}
        # visitor_id -> conversation_id
        self.visitor_to_conversation: dict[str, str] = {}
        # conversation_id -> visitor_id (reverse mapping)
        self.conversation_to_visitor: dict[str, str] = {}
        # Per-connection sequence counters
        self._sequence_counters: dict[str, int] = {}

    def register_visitor(self, agent_id: str, visitor_id: str, ws: WebSocket) -> None:
        if agent_id not in self.visitor_connections:
            self.visitor_connections[agent_id] = {}
        self.visitor_connections[agent_id][visitor_id] = ws
        self._sequence_counters[f"v_{visitor_id}"] = 0
        logger.info("visitor_connected", agent_id=agent_id, visitor_id=visitor_id)

    def register_operator(self, user_id: str, ws: WebSocket) -> None:
        self.operator_connections[user_id] = ws
        self._sequence_counters[f"o_{user_id}"] = 0
        logger.info("operator_connected", user_id=user_id)

    def unregister_visitor(self, agent_id: str, visitor_id: str) -> None:
        if agent_id in self.visitor_connections:
            self.visitor_connections[agent_id].pop(visitor_id, None)
            if not self.visitor_connections[agent_id]:
                del self.visitor_connections[agent_id]
        self.visitor_to_conversation.pop(visitor_id, None)
        self._sequence_counters.pop(f"v_{visitor_id}", None)
        logger.info("visitor_disconnected", agent_id=agent_id, visitor_id=visitor_id)

    def unregister_operator(self, user_id: str) -> None:
        self.operator_connections.pop(user_id, None)
        self._sequence_counters.pop(f"o_{user_id}", None)
        logger.info("operator_disconnected", user_id=user_id)

    def bind_conversation(self, visitor_id: str, conversation_id: str) -> None:
        self.visitor_to_conversation[visitor_id] = conversation_id
        self.conversation_to_visitor[conversation_id] = visitor_id

    def _next_seq(self, key: str) -> int:
        self._sequence_counters[key] = self._sequence_counters.get(key, 0) + 1
        return self._sequence_counters[key]

    async def send_to_visitor(self, visitor_id: str, event: dict) -> bool:
        for agent_visitors in self.visitor_connections.values():
            ws = agent_visitors.get(visitor_id)
            if ws:
                event["sequence_id"] = self._next_seq(f"v_{visitor_id}")
                try:
                    await ws.send_json(event)
                    return True
                except Exception:
                    return False
        return False

    async def send_to_operator(self, user_id: str, event: dict) -> bool:
        ws = self.operator_connections.get(user_id)
        if ws:
            event["sequence_id"] = self._next_seq(f"o_{user_id}")
            try:
                await ws.send_json(event)
                return True
            except Exception:
                return False
        return False

    async def broadcast_to_operators(self, event: dict, exclude_user_id: str | None = None) -> None:
        for uid, ws in list(self.operator_connections.items()):
            if uid != exclude_user_id:
                try:
                    e = {**event, "sequence_id": self._next_seq(f"o_{uid}")}
                    await ws.send_json(e)
                except Exception:
                    pass

    def get_visitor_ws(self, visitor_id: str) -> WebSocket | None:
        for agent_visitors in self.visitor_connections.values():
            ws = agent_visitors.get(visitor_id)
            if ws:
                return ws
        return None


manager = ConnectionManager()
