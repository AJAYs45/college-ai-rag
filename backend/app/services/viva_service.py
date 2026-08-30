"""
Lab & Viva Preparation Assistant (spec section 12). Unlike quizzes and
assignments, the spec explicitly says viva questions should be grounded
"whenever possible" — implying a fallback is acceptable when no lab
manual has been uploaded yet. We honor that, but the response always
carries a `grounded` flag so the UI can show "based on your lab manual"
vs. "general questions — no lab manual found for this experiment".
"""
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.viva import VivaSet
from app.models.user import User
from app.rag.retriever import retrieve
from app.rag.generation import generate_json, context_block, GenerationError
from app.schemas.viva import VivaGenerateRequest

GROUNDED_SYSTEM_PROMPT = """You are a lab viva-voce preparation assistant. Generate viva
questions STRICTLY based on the lab manual content provided as context. Return ONLY a
JSON array (no prose, no markdown fences) where each item has this exact shape:
{"question": "...", "answer": "...", "common_mistake": "..."}
"""

GENERAL_SYSTEM_PROMPT = """You are a lab viva-voce preparation assistant. No lab manual
was found for this specific experiment, so generate general, standard viva questions a
student would typically be asked for it, based on your general knowledge of this kind of
lab experiment. Return ONLY a JSON array (no prose, no markdown fences) where each item
has this exact shape:
{"question": "...", "answer": "...", "common_mistake": "..."}
"""


def generate_viva(db: Session, user: User, req: VivaGenerateRequest) -> VivaSet:
    query = f"{req.subject} {req.lab or ''} {req.experiment}".strip()
    retrieved = retrieve(
        db,
        query=query,
        user_role=user.role,
        top_k=8,
        department=req.department,
        subject=req.subject,
        document_type="lab_manual",
    )

    grounded = bool(retrieved)
    if grounded:
        context_chunks = [r.content for r in retrieved]
        system_prompt = GROUNDED_SYSTEM_PROMPT
        user_prompt = f"""Lab manual content:
---
{context_block(context_chunks)}
---

Generate {req.num_questions} viva questions for the experiment: {req.experiment}"""
    else:
        system_prompt = GENERAL_SYSTEM_PROMPT
        user_prompt = f"Generate {req.num_questions} viva questions for the experiment: {req.experiment} (subject: {req.subject})"

    try:
        questions = generate_json(system_prompt, user_prompt, max_tokens=3000)
    except GenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    if not isinstance(questions, list) or not questions:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Model returned no questions")

    viva_set = VivaSet(
        department=req.department,
        subject=req.subject,
        lab=req.lab,
        experiment=req.experiment,
        questions=questions,
        grounded="true" if grounded else "false",
        created_by=user.id,
    )
    db.add(viva_set)
    db.commit()
    db.refresh(viva_set)
    return viva_set
