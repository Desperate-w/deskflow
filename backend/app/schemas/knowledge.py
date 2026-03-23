from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class KBCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = None
    agent_id: str


class KBResponse(BaseModel):
    id: str
    name: str
    description: str | None
    agent_id: str
    document_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentResponse(BaseModel):
    id: str
    filename: str
    file_type: str
    file_size: int
    status: str
    chunk_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ChunkResponse(BaseModel):
    id: str
    content: str
    chunk_index: int
    vector_id: str | None

    model_config = {"from_attributes": True}


class KBDetailResponse(BaseModel):
    id: str
    name: str
    description: str | None
    agent_id: str
    documents: list[DocumentResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentContentResponse(BaseModel):
    id: str
    filename: str
    file_type: str
    chunks: list[ChunkResponse] = []

    model_config = {"from_attributes": True}
