"""
Orchestrates the full pipeline diagrammed in spec section 3:
Query -> Embedding -> Vector DB -> Similarity Search -> Context Filtering
-> LLM -> Grounded Answer -> Source/Citation.
"""
import uuid

from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.user import User
from app.rag.prompt_templates import NO_ANSWER_MESSAGE
from app.rag.retriever import retrieve
from app.services.llm_service import generate_answer


def answer_query(
    db: Session,
    user: User,
    query: str,
    session_id: str | None,
    department: str | None,
    subject: str | None,
    document_type: str | None,
    language: str | None,
    top_k: int,
) -> dict:
    session_id = session_id or str(uuid.uuid4())

    retrieved = retrieve(
        db,
        query=query,
        user_role=user.role,
        top_k=top_k,
        department=department,
        subject=subject,
        document_type=document_type,
    )

    if not retrieved:
        answer_text = NO_ANSWER_MESSAGE
        sources_payload = []
        grounded = False
    else:
        context_chunks = [r.content for r in retrieved]
        answer_text = generate_answer(query, context_chunks, language)
        grounded = NO_ANSWER_MESSAGE not in answer_text
        sources_payload = [
            {
                "document_id": r.document_id,
                "title": r.document_title,
                "chunk_index": r.chunk_index,
                "score": round(r.score, 4),
            }
            for r in retrieved
        ]

    chat_message = ChatMessage(
        user_id=user.id,
        session_id=session_id,
        query=query,
        answer=answer_text,
        sources=sources_payload,
        grounded="true" if grounded else "false",
    )
    db.add(chat_message)
    db.commit()

    return {
        "answer": answer_text,
        "grounded": grounded,
        "sources": sources_payload,
        "session_id": session_id,
    }
