import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector

from app.database import Base
from app.config import settings


class DocumentChunk(Base):
    """
    A retrievable slice of a document, with its embedding vector.
    This is the unit the retriever searches over (spec section 24-25).
    """
    __tablename__ = "document_chunks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=False)

    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)

    # Denormalized copies of the parent document's filter fields.
    # Keeping these on the chunk lets metadata filtering (section 25)
    # happen in a single indexed query instead of a join for every search.
    department = Column(String(120), nullable=True, index=True)
    subject = Column(String(120), nullable=True, index=True)
    document_type = Column(String(50), nullable=True, index=True)
    access_level = Column(String(30), nullable=True, index=True)

    embedding = Column(Vector(settings.EMBEDDING_DIM), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="chunks")
