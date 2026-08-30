import enum
import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class DocumentType(str, enum.Enum):
    NOTICE = "notice"
    LECTURE_NOTES = "lecture_notes"
    SYLLABUS = "syllabus"
    QUESTION_PAPER = "question_paper"
    LAB_MANUAL = "lab_manual"
    PLACEMENT = "placement"
    SCHOLARSHIP = "scholarship"
    HOSTEL = "hostel"
    ADMISSION = "admission"
    POLICY = "policy"
    OTHER = "other"


class AccessLevel(str, enum.Enum):
    PUBLIC = "public"          # visible to all roles
    STUDENT = "student"        # students + teachers + admin
    TEACHER = "teacher"        # teachers + admin only
    ADMIN = "admin"            # admin only


class Document(Base):
    """
    Metadata for every ingested source document (spec section 4).
    The raw file lives on disk / object storage; `file_path` points to it.
    Actual retrievable text lives in DocumentChunk rows.
    """
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    title = Column(String(255), nullable=False)
    department = Column(String(120), nullable=True, index=True)
    subject = Column(String(120), nullable=True, index=True)
    semester = Column(String(20), nullable=True)
    academic_year = Column(String(20), nullable=True)

    document_type = Column(Enum(DocumentType), nullable=False, default=DocumentType.OTHER)
    access_level = Column(Enum(AccessLevel), nullable=False, default=AccessLevel.STUDENT)
    source = Column(String(255), nullable=True)   # original filename

    file_path = Column(String(500), nullable=False)
    uploaded_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    status = Column(String(30), default="processing")  # processing | indexed | failed
    error_message = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    uploader = relationship("User")
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
