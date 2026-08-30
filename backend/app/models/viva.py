import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, JSON

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class VivaSet(Base):
    """
    Generated viva-voce practice questions for a lab experiment
    (spec section 12), grounded in the uploaded lab manual whenever one
    exists for that department/subject/experiment.
    """
    __tablename__ = "viva_sets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    department = Column(String(120), nullable=False, index=True)
    subject = Column(String(120), nullable=False, index=True)
    lab = Column(String(255), nullable=True)
    experiment = Column(String(255), nullable=False)

    # list of {"question": "...", "answer": "...", "common_mistake": "..."}
    questions = Column(JSON, nullable=False)
    grounded = Column(String(10), default="true")  # "true" if a lab manual was found

    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
