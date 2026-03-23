from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class ConversationResponse(BaseModel):
    id: str
    agent_id: str
    agent_name: str | None = None
    visitor_id: str | None = None
    status: str
    message_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender_type: str
    content: str
    citations: dict | None = None
    confidence: float | None = None
    is_suggestion: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationStatusResponse(BaseModel):
    conversation_id: str
    status: str


class CitationItem(BaseModel):
    document_id: str
    chunk_id: str | None = None
    snippet: str | None = None


class SuggestionResponse(BaseModel):
    content: str
    citations: list[CitationItem] = []


class CreateVisitorRequest(BaseModel):
    agent_id: str
    session_id: str | None = None
    metadata: dict[str, str] | None = None


class CreateVisitorResponse(BaseModel):
    visitor_id: str
    session_id: str
    agent: dict


class StartConversationRequest(BaseModel):
    visitor_id: str
    agent_id: str


class StartConversationResponse(BaseModel):
    conversation_id: str
