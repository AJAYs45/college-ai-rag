import random
import uuid
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.grievance import Grievance, ROUTING_MAP, GrievanceStatus
from app.models.user import User, UserRole
from app.schemas.grievance import GrievanceCreate, GrievanceStatusUpdate


def _generate_reference_code(db: Session) -> str:
    year = datetime.utcnow().year
    for _ in range(5):  # a handful of retries in the unlikely case of a collision
        candidate = f"GRV-{year}-{random.randint(1000, 9999)}"
        exists = db.query(Grievance).filter(Grievance.reference_code == candidate).first()
        if not exists:
            return candidate
    return f"GRV-{year}-{uuid.uuid4().hex[:6].upper()}"


def submit_grievance(db: Session, student: User, payload: GrievanceCreate) -> Grievance:
    grievance = Grievance(
        reference_code=_generate_reference_code(db),
        student_id=student.id,
        category=payload.category,
        subject=payload.subject,
        description=payload.description,
        priority=payload.priority,
        routed_to=ROUTING_MAP[payload.category.value],
        status=GrievanceStatus.ASSIGNED,  # auto-routed immediately on submission
    )
    db.add(grievance)
    db.commit()
    db.refresh(grievance)
    return grievance


def get_grievance_for_user(db: Session, user: User, grievance_id: uuid.UUID) -> Grievance:
    grievance = db.get(Grievance, grievance_id)
    if not grievance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Grievance not found")
    if user.role == UserRole.STUDENT and grievance.student_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your grievance")
    return grievance


def update_status(db: Session, grievance: Grievance, payload: GrievanceStatusUpdate) -> Grievance:
    grievance.status = payload.status
    if payload.resolution_note:
        grievance.resolution_note = payload.resolution_note
    db.commit()
    db.refresh(grievance)
    return grievance
