import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum
import enum

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class HostelCategory(str, enum.Enum):
    RULES = "rules"
    FEES = "fees"
    TIMINGS = "timings"
    MESS = "mess"
    WARDEN = "warden"
    FACILITIES = "facilities"


class HostelInfo(Base):
    """
    Structured hostel/campus info (spec section 11), also indexable as a
    Document (document_type=HOSTEL) so the chatbot can answer free-form
    hostel questions in addition to this listing endpoint.
    """
    __tablename__ = "hostel_information"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    category = Column(Enum(HostelCategory), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)

    posted_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
