from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class AgentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    welcome_message: str = Field(..., min_length=1)
    system_prompt: str | None = None
    model_provider: str = "deepseek"
    temperature: float = Field(0.7, ge=0, le=2)
    handoff_threshold: float = Field(0.5, ge=0, le=1)


class AgentUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    welcome_message: str | None = None
    system_prompt: str | None = None
    model_provider: str | None = None
    temperature: float | None = Field(None, ge=0, le=2)
    handoff_threshold: float | None = Field(None, ge=0, le=1)
    status: str | None = None


class AgentResponse(BaseModel):
    id: str
    name: str
    status: str
    welcome_message: str | None
    model_provider: str
    temperature: float
    handoff_threshold: float
    conversation_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeBaseSummary(BaseModel):
    id: str
    name: str
    document_count: int = 0

    model_config = {"from_attributes": True}


class AgentDetailResponse(BaseModel):
    id: str
    name: str
    status: str
    welcome_message: str | None
    system_prompt: str | None
    model_provider: str
    temperature: float
    handoff_threshold: float
    conversation_count: int = 0
    knowledge_bases: list[KnowledgeBaseSummary] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class WidgetCodeResponse(BaseModel):
    script_tag: str
    agent_id: str
