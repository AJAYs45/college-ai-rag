import uuid

from sqlalchemy.orm import Session

from app.models.hostel import HostelInfo
from app.schemas.hostel import HostelInfoCreate


def create_hostel_info(db: Session, user_id: uuid.UUID, payload: HostelInfoCreate) -> HostelInfo:
    record = HostelInfo(**payload.model_dump(), posted_by=user_id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_hostel_info(db: Session, category: str | None = None) -> list[HostelInfo]:
    query = db.query(HostelInfo)
    if category:
        query = query.filter(HostelInfo.category == category)
    return query.order_by(HostelInfo.created_at.desc()).all()
