import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, ARRAY

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class Placement(Base):
    """
    Structured placement drive record (spec section 10). Kept structured
    (not just free-text in the document store) so "which companies are open
    for my branch" can be answered by a reliable filtered query, in addition
    to being retrievable via the RAG chatbot (the same posting is also
    indexed as a Document with document_type=PLACEMENT for natural-language
    questions).
    """
    __tablename__ = "placements"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    company_name = Column(String(255), nullable=False)
    job_role = Column(String(255), nullable=False)
    eligible_departments = Column(ARRAY(String), nullable=True)  # e.g. ["CSE","IT"]
    min_cgpa = Column(String(10), nullable=True)
    package = Column(String(120), nullable=True)
    description = Column(Text, nullable=True)
    application_deadline = Column(DateTime, nullable=True)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=True)

    posted_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Internship(Base):
    """Structured internship opportunity record (spec section 10)."""
    __tablename__ = "internships"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    company_name = Column(String(255), nullable=False)
    role = Column(String(255), nullable=False)
    eligible_departments = Column(ARRAY(String), nullable=True)
    duration = Column(String(60), nullable=True)
    stipend = Column(String(120), nullable=True)
    description = Column(Text, nullable=True)
    application_deadline = Column(DateTime, nullable=True)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=True)

    posted_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Scholarship(Base):
    """Structured scholarship record (spec sections 6, 7)."""
    __tablename__ = "scholarships"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    eligibility = Column(Text, nullable=True)
    amount = Column(String(120), nullable=True)
    last_date = Column(DateTime, nullable=True)
    required_documents = Column(ARRAY(String), nullable=True)
    description = Column(Text, nullable=True)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=True)

    posted_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
