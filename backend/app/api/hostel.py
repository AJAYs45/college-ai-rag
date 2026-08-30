from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.schemas.hostel import HostelInfoCreate, HostelInfoOut
from app.services.hostel_service import create_hostel_info, list_hostel_info

router = APIRouter(prefix="/api/v1/hostel", tags=["Hostel & Campus"])

CAN_POST = require_role(UserRole.ADMIN)


@router.post("", response_model=HostelInfoOut, status_code=201)
def post_hostel_info(payload: HostelInfoCreate, db: Session = Depends(get_db), current_user: User = Depends(CAN_POST)):
    return create_hostel_info(db, current_user.id, payload)


@router.get("", response_model=list[HostelInfoOut])
def get_hostel_info(
    category: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_hostel_info(db, category)
