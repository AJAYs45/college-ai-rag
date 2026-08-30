from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.schemas.placement import (
    PlacementCreate, PlacementOut, InternshipCreate, InternshipOut,
    ScholarshipCreate, ScholarshipOut,
)
from app.services.placement_service import (
    create_placement, list_placements, create_internship, list_internships,
    create_scholarship, list_scholarships,
)

router = APIRouter(prefix="/api/v1", tags=["Placement & Scholarships"])

CAN_POST = require_role(UserRole.TEACHER, UserRole.ADMIN)


@router.post("/placements", response_model=PlacementOut, status_code=201)
def post_placement(payload: PlacementCreate, db: Session = Depends(get_db), current_user: User = Depends(CAN_POST)):
    return create_placement(db, current_user.id, payload)


@router.get("/placements", response_model=list[PlacementOut])
def get_placements(
    department: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_placements(db, department)


@router.post("/internships", response_model=InternshipOut, status_code=201)
def post_internship(payload: InternshipCreate, db: Session = Depends(get_db), current_user: User = Depends(CAN_POST)):
    return create_internship(db, current_user.id, payload)


@router.get("/internships", response_model=list[InternshipOut])
def get_internships(
    department: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_internships(db, department)


@router.post("/scholarships", response_model=ScholarshipOut, status_code=201)
def post_scholarship(payload: ScholarshipCreate, db: Session = Depends(get_db), current_user: User = Depends(CAN_POST)):
    return create_scholarship(db, current_user.id, payload)


@router.get("/scholarships", response_model=list[ScholarshipOut])
def get_scholarships(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return list_scholarships(db)
