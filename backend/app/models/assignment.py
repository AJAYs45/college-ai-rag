import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class Assignment(Base):
    """
    A generated assignment (spec section 16): short-answer, long-answer,
    programming, and case-study questions, grounded in course material.
    """
    __tablename__ = "assignments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False, index=True)
    topic = Column(String(255), nullable=True)
    department = Column(String(120), nullable=True, index=True)
    difficulty = Column(String(20), nullable=False, default="medium")
    total_marks = Column(Integer, nullable=False, default=0)

    # list of {"type": "short_answer"|"long_answer"|"programming"|"case_study",
    #          "question": "...", "marks": 5}
    questions = Column(JSON, nullable=False)

    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
