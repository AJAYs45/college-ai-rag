import enum
import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class GrievanceCategory(str, enum.Enum):
    ACADEMIC = "academic"
    HOSTEL = "hostel"
    LIBRARY = "library"
    EXAM = "exam"
    FEES = "fees"
    INFRASTRUCTURE = "infrastructure"
    FACULTY = "faculty"
    TRANSPORT = "transport"
    OTHER = "other"


class GrievanceStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    ASSIGNED = "assigned"
    UNDER_REVIEW = "under_review"
    RESOLVED = "resolved"


class GrievancePriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


# Category -> department/role a grievance is auto-routed to (spec section 17)
ROUTING_MAP: dict[str, str] = {
    GrievanceCategory.HOSTEL.value: "Warden",
    GrievanceCategory.ACADEMIC.value: "HOD",
    GrievanceCategory.EXAM.value: "Exam Department",
    GrievanceCategory.INFRASTRUCTURE.value: "Administration",
    GrievanceCategory.LIBRARY.value: "Librarian",
    GrievanceCategory.FEES.value: "Accounts Office",
    GrievanceCategory.FACULTY.value: "HOD",
    GrievanceCategory.TRANSPORT.value: "Administration",
    GrievanceCategory.OTHER.value: "Administration",
}


class Grievance(Base):
    """Student complaint with automatic department routing (spec section 17)."""
    __tablename__ = "grievances"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    # Short human-friendly reference like GRV-2026-0451, shown to the student
    reference_code = Column(String(30), unique=True, nullable=False, index=True)

    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    category = Column(Enum(GrievanceCategory), nullable=False)
    subject = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    attachment_path = Column(String(500), nullable=True)
    priority = Column(Enum(GrievancePriority), nullable=False, default=GrievancePriority.MEDIUM)

    routed_to = Column(String(120), nullable=False)  # filled from ROUTING_MAP
    status = Column(Enum(GrievanceStatus), nullable=False, default=GrievanceStatus.SUBMITTED)
    resolution_note = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
