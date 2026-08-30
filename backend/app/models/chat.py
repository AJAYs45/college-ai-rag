import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class ChatMessage(Base):
    """
    One turn of conversation: the user's query, the grounded answer,
    and the sources used to produce it (spec section 27 & 31).
    """
    __tablename__ = "chat_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    session_id = Column(String(64), nullable=False, index=True)
    query = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)

    # List of {document_id, title, chunk_index, score} dicts
    sources = Column(JSON, nullable=True)
    grounded = Column(String(10), default="true")  # "true" | "false" (no context found)

    # Coarse topic bucket for the analytics dashboard (spec section 18),
    # e.g. "placement" | "exam" | "hostel" | "notes" | "scholarship" | "other".
    # Assigned by simple keyword matching in services/analytics_service.py —
    # cheap and explainable, no separate classifier model required.
    topic_category = Column(String(30), nullable=True, index=True)

    created_at = Column(DateTime, default=datetime.utcnow)
