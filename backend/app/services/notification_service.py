"""
Notification System (spec section 30). Fired whenever admin/teacher posts
something that other roles should be alerted to: new notice, exam
circular, scholarship, or event. Delivery is in-app by default (a row per
recipient); NOTIFICATION_PROVIDER can be swapped to push email/SMS too
without touching callers.
"""
import logging
import uuid

from sqlalchemy.orm import Session

from app.config import settings
from app.models.notification import Notification
from app.models.user import User, UserRole

logger = logging.getLogger("notifications")


def broadcast(db: Session, title: str, body: str, category: str, roles: list[UserRole] | None = None) -> int:
    """Creates one Notification row per matching user. Returns count sent."""
    query = db.query(User).filter(User.is_active.is_(True))
    if roles:
        query = query.filter(User.role.in_(roles))
    recipients = query.all()

    for user in recipients:
        db.add(Notification(user_id=user.id, title=title, body=body, category=category))
    db.commit()

    if settings.NOTIFICATION_PROVIDER == "log":
        logger.info("Notification '%s' broadcast to %d users (category=%s)", title, len(recipients), category)
    # email/SMS/push providers would branch here (settings.NOTIFICATION_PROVIDER == "email", ...)

    return len(recipients)


def list_for_user(db: Session, user_id: uuid.UUID, unread_only: bool = False, limit: int = 50) -> list[Notification]:
    query = db.query(Notification).filter(Notification.user_id == user_id)
    if unread_only:
        query = query.filter(Notification.is_read.is_(False))
    return query.order_by(Notification.created_at.desc()).limit(limit).all()


def mark_read(db: Session, user_id: uuid.UUID, notification_id: uuid.UUID) -> Notification | None:
    notif = db.get(Notification, notification_id)
    if not notif or notif.user_id != user_id:
        return None
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif
