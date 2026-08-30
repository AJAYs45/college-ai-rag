import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Boolean

from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class Notification(Base):
    """
    In-app notification (spec section 30). Fired when admin posts an
    important notice (placement/exam/scholarship/event). Delivery beyond
    in-app (email/SMS/push) is pluggable via NOTIFICATION_PROVIDER.
    """
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)

    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    category = Column(String(50), nullable=True)  # placement|exam|scholarship|event|notice
    is_read = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.utcnow)
