"""
Placement & Internship Guide + Scholarship info (spec sections 6, 7, 10).
Records are structured (reliable filtering by department/deadline) and
optionally also pushed into the document knowledge base so the RAG
chatbot can answer free-form questions like "any new placement notice?"
"""
import uuid

from sqlalchemy.orm import Session

from app.models.placement import Placement, Internship, Scholarship
from app.schemas.placement import PlacementCreate, InternshipCreate, ScholarshipCreate


def create_placement(db: Session, user_id: uuid.UUID, payload: PlacementCreate) -> Placement:
    record = Placement(**payload.model_dump(), posted_by=user_id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_placements(db: Session, department: str | None = None) -> list[Placement]:
    query = db.query(Placement)
    if department:
        # eligible_departments is a Postgres text[] column
        query = query.filter(Placement.eligible_departments.any(department))
    return query.order_by(Placement.created_at.desc()).all()


def create_internship(db: Session, user_id: uuid.UUID, payload: InternshipCreate) -> Internship:
    record = Internship(**payload.model_dump(), posted_by=user_id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_internships(db: Session, department: str | None = None) -> list[Internship]:
    query = db.query(Internship)
    if department:
        query = query.filter(Internship.eligible_departments.any(department))
    return query.order_by(Internship.created_at.desc()).all()


def create_scholarship(db: Session, user_id: uuid.UUID, payload: ScholarshipCreate) -> Scholarship:
    record = Scholarship(**payload.model_dump(), posted_by=user_id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_scholarships(db: Session) -> list[Scholarship]:
    return db.query(Scholarship).order_by(Scholarship.created_at.desc()).all()
