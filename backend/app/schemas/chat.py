import uuid
from datetime import datetime
from pydantic import BaseModel


class ChatRequest(BaseModel):
    query: str
    session_id: str | None = None
    # Optional explicit metadata filters (spec section 25: hybrid search)
    department: str | None = None
    subject: str | None = None
    document_type: str | None = None
    language: str | None = "auto"   # "en" | "hi" | "mr" | "auto"


class SourceRef(BaseModel):
    document_id: uuid.UUID
    title: str
    chunk_index: int
    score: float


class ChatResponse(BaseModel):
    answer: str
    grounded: bool
    sources: list[SourceRef]
    session_id: str


class ChatHistoryItem(BaseModel):
    id: uuid.UUID
    query: str
    answer: str
    sources: list[dict] | None
    created_at: datetime

    model_config = {"from_attributes": True}
