import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.grievance import Grievance
from app.schemas.grievance import GrievanceCreate, GrievanceOut, GrievanceStatusUpdate
from app.services.grievance_service import submit_grievance, get_grievance_for_user, update_status

router = APIRouter(prefix="/api/v1/grievances", tags=["Grievances"])

CAN_MANAGE = require_role(UserRole.ADMIN, UserRole.TEACHER)


@router.post("", response_model=GrievanceOut, status_code=201)
def create_grievance(
    payload: GrievanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.STUDENT)),
):
    """Submits + auto-routes a complaint (spec section 17) and returns its reference code."""
    return submit_grievance(db, current_user, payload)


@router.get("/{grievance_id}", response_model=GrievanceOut)
def get_grievance(
    grievance_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return get_grievance_for_user(db, current_user, grievance_id)


@router.get("", response_model=list[GrievanceOut])
def list_my_grievances(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Grievance)
    if current_user.role == UserRole.STUDENT:
        query = query.filter(Grievance.student_id == current_user.id)
    return query.order_by(Grievance.created_at.desc()).all()


@router.patch("/{grievance_id}/status", response_model=GrievanceOut)
def set_status(
    grievance_id: uuid.UUID,
    payload: GrievanceStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_MANAGE),
):
    grievance = get_grievance_for_user(db, current_user, grievance_id)
    return update_status(db, grievance, payload)
