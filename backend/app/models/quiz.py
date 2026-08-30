import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, JSON, Text
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class Quiz(Base):
    """
    A generated MCQ quiz (spec section 15). Questions are generated from
    retrieved course material, not free-invented, and stored as JSON:
    [{"question": "...", "options": ["A","B","C","D"], "correct_index": 1,
      "explanation": "..."}]
    """
    __tablename__ = "quizzes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False, index=True)
    topic = Column(String(255), nullable=True)
    department = Column(String(120), nullable=True, index=True)
    difficulty = Column(String(20), nullable=False, default="medium")  # easy|medium|hard
    total_marks = Column(Integer, nullable=False, default=0)

    questions = Column(JSON, nullable=False)  # list of question dicts, see above
    source_document_ids = Column(JSON, nullable=True)  # which chunks it was grounded in

    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class QuizAttempt(Base):
    """A student's answers + auto-graded score for one quiz (spec section 20)."""
    __tablename__ = "quiz_attempts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    quiz_id = Column(UUID(as_uuid=True), ForeignKey("quizzes.id"), nullable=False)
    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    answers = Column(JSON, nullable=False)   # {question_index: selected_option_index}
    score = Column(Integer, nullable=False)
    total_marks = Column(Integer, nullable=False)

    submitted_at = Column(DateTime, default=datetime.utcnow)
