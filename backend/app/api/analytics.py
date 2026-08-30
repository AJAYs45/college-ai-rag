from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import require_role
from app.models.user import UserRole
from app.schemas.analytics import AnalyticsDashboard
from app.services.analytics_service import build_dashboard

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=AnalyticsDashboard)
def dashboard(db: Session = Depends(get_db), _admin=Depends(require_role(UserRole.ADMIN))):
    return build_dashboard(db)
