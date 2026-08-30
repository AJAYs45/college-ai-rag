import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class Lecture(Base):
    """
    Proxy Lecture Assistant record (spec section 13-14): a teacher uploads
    audio/video, it's transcribed, and the transcript is indexed into
    document_chunks (same table docs use) so students can ask "what did sir
    explain today" through the normal chat endpoint. This row tracks the
    transcription job itself and holds the full transcript for the notes
    generator.
    """
    __tablename__ = "lectures"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    department = Column(String(120), nullable=True, index=True)
    subject = Column(String(120), nullable=True, index=True)

    audio_path = Column(String(500), nullable=False)
    transcript = Column(Text, nullable=True)
    status = Column(String(30), default="processing")  # processing|transcribed|indexed|failed
    error_message = Column(Text, nullable=True)

    # Once indexed, the transcript's chunks live in document_chunks against
    # this synthetic document_id (a Document row is created for it too, so
    # it shows up in retrieval like any other source).
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=True)

    uploaded_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
