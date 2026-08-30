import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.assignment import Assignment
from app.schemas.assignment import AssignmentGenerateRequest, AssignmentOut
from app.services.assignment_service import generate_assignment

router = APIRouter(prefix="/api/v1/assignment", tags=["Assignment"])

CAN_GENERATE = require_role(UserRole.TEACHER, UserRole.ADMIN)


@router.post("/generate", response_model=AssignmentOut, status_code=201)
def create_assignment(
    payload: AssignmentGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_GENERATE),
):
    return generate_assignment(db, current_user, payload)


@router.get("/{assignment_id}", response_model=AssignmentOut)
def get_assignment(
    assignment_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    assignment = db.get(Assignment, assignment_id)
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    return assignment


@router.get("", response_model=list[AssignmentOut])
def list_assignments(
    subject: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Assignment)
    if subject:
        query = query.filter(Assignment.subject == subject)
    return query.order_by(Assignment.created_at.desc()).all()
