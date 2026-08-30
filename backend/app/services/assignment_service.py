from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.assignment import Assignment
from app.models.user import User
from app.rag.retriever import retrieve
from app.rag.generation import generate_json, context_block, GenerationError
from app.schemas.assignment import AssignmentGenerateRequest

SYSTEM_PROMPT = """You are an assignment-writing assistant for a college course. You
generate assignment questions STRICTLY from the course material provided as context.
Never introduce facts, terms, or examples not supported by the context.
Return ONLY a JSON array (no prose, no markdown fences) where each item has this
exact shape:
{"type": "short_answer" | "long_answer" | "programming" | "case_study",
 "question": "...", "marks": 5}
The marks across all questions should sum to approximately the requested total.
"""


def generate_assignment(db: Session, user: User, req: AssignmentGenerateRequest) -> Assignment:
    retrieved = retrieve(
        db,
        query=f"{req.subject} {req.topic or ''}".strip(),
        user_role=user.role,
        top_k=10,
        department=req.department,
        subject=req.subject,
    )
    if not retrieved:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No course material found for this subject/topic. Upload notes or a syllabus first.",
        )

    context_chunks = [r.content for r in retrieved]
    user_prompt = f"""Course material:
---
{context_block(context_chunks)}
---

Generate {req.num_questions} assignment questions on: {req.subject}
{f"(topic: {req.topic})" if req.topic else ""}
Difficulty: {req.difficulty}
Allowed question types: {req.question_types}
Total marks: {req.marks}"""

    try:
        questions = generate_json(SYSTEM_PROMPT, user_prompt, max_tokens=4000)
    except GenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    if not isinstance(questions, list) or not questions:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Model returned no questions")

    assignment = Assignment(
        title=f"{req.subject}{' - ' + req.topic if req.topic else ''} Assignment",
        subject=req.subject,
        topic=req.topic,
        department=req.department,
        difficulty=req.difficulty,
        total_marks=req.marks,
        questions=questions,
        created_by=user.id,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment
