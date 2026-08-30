import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.viva import VivaSet
from app.schemas.viva import VivaGenerateRequest, VivaSetOut
from app.services.viva_service import generate_viva

router = APIRouter(prefix="/api/v1/viva", tags=["Viva Preparation"])


@router.post("/generate", response_model=VivaSetOut, status_code=201)
def create_viva_set(
    payload: VivaGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Any role may generate viva prep for themselves (students prepping,
    # teachers building a bank) — unlike quizzes/assignments this isn't
    # restricted to teacher/admin (spec section 12 frames it as a student tool).
    return generate_viva(db, current_user, payload)


@router.get("/{viva_set_id}", response_model=VivaSetOut)
def get_viva_set(
    viva_set_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    viva_set = db.get(VivaSet, viva_set_id)
    if not viva_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Viva set not found")
    return viva_set
