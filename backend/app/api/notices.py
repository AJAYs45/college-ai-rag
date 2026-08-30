"""
Automated Notice Board (spec section 9). Notices are ingested through the
same POST /api/v1/documents/upload endpoint (document_type=notice) — this
router just gives them a dedicated, chronological listing endpoint for a
"Latest Notices" dashboard, separate from the general document library.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User, UserRole
from app.models.document import Document, DocumentType, AccessLevel
from app.schemas.document import DocumentOut

router = APIRouter(prefix="/api/v1/notices", tags=["Notice Board"])


@router.get("", response_model=list[DocumentOut])
def latest_notices(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Document).filter(Document.document_type == DocumentType.NOTICE)

    if current_user.role == UserRole.STUDENT:
        query = query.filter(Document.access_level.in_([AccessLevel.PUBLIC, AccessLevel.STUDENT]))
    elif current_user.role == UserRole.TEACHER:
        query = query.filter(Document.access_level.in_(
            [AccessLevel.PUBLIC, AccessLevel.STUDENT, AccessLevel.TEACHER]
        ))

    return query.order_by(Document.created_at.desc()).limit(limit).all()
