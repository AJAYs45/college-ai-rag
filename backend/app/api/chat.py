from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.models.chat import ChatMessage
from app.schemas.chat import ChatRequest, ChatResponse, ChatHistoryItem
from app.services.rag_service import answer_query

router = APIRouter(prefix="/api/v1/chat", tags=["Chat"])


@router.post("", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = answer_query(
        db,
        user=current_user,
        query=payload.query,
        session_id=payload.session_id,
        department=payload.department,
        subject=payload.subject,
        document_type=payload.document_type,
        language=payload.language,
        top_k=settings.TOP_K_RETRIEVAL,
    )
    return ChatResponse(**result)


@router.get("/history", response_model=list[ChatHistoryItem])
def chat_history(
    session_id: str | None = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id)
    if session_id:
        query = query.filter(ChatMessage.session_id == session_id)
    return query.order_by(ChatMessage.created_at.desc()).limit(limit).all()
