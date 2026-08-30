"""
Automatic Quiz Generator (spec section 15). Retrieves the teacher's own
course material for the given subject/topic and asks the LLM to produce
MCQs strictly from that material — same grounding discipline as the
chatbot. If nothing relevant is on file, generation is refused rather
than falling back to the model's general knowledge.
"""
import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.quiz import Quiz, QuizAttempt
from app.models.user import User, UserRole
from app.rag.retriever import retrieve
from app.rag.generation import generate_json, context_block, GenerationError
from app.schemas.quiz import QuizGenerateRequest

SYSTEM_PROMPT = """You are a quiz-writing assistant for a college course. You generate
multiple-choice questions STRICTLY from the course material provided as context.
Never introduce facts, terms, or examples that are not supported by the context.
Return ONLY a JSON array (no prose, no markdown fences) where each item has this
exact shape:
{"question": "...", "options": ["...", "...", "...", "..."], "correct_index": 0, "explanation": "..."}
correct_index is 0-based and must point at the correct option in "options".
"""


def generate_quiz(db: Session, user: User, req: QuizGenerateRequest) -> Quiz:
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
            detail=(
                "No course material found for this subject/topic in the knowledge base. "
                "Upload lecture notes or a syllabus for it first."
            ),
        )

    context_chunks = [r.content for r in retrieved]
    user_prompt = f"""Course material:
---
{context_block(context_chunks)}
---

Generate {req.num_questions} multiple-choice questions on: {req.subject}
{f"(topic: {req.topic})" if req.topic else ""}
Difficulty: {req.difficulty}
Total marks for the quiz: {req.marks} (assume equal marks per question)."""

    try:
        questions = generate_json(SYSTEM_PROMPT, user_prompt, max_tokens=4000)
    except GenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    if not isinstance(questions, list) or not questions:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Model returned no questions")

    quiz = Quiz(
        title=f"{req.subject}{' - ' + req.topic if req.topic else ''} Quiz",
        subject=req.subject,
        topic=req.topic,
        department=req.department,
        difficulty=req.difficulty,
        total_marks=req.marks,
        questions=questions,
        source_document_ids=[r.document_id for r in retrieved],
        created_by=user.id,
    )
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return quiz


def submit_attempt(db: Session, student: User, quiz: Quiz, answers: dict[int, int]) -> QuizAttempt:
    questions = quiz.questions
    correct_count = 0
    for idx, q in enumerate(questions):
        selected = answers.get(idx)
        if selected is not None and selected == q.get("correct_index"):
            correct_count += 1

    per_question_marks = quiz.total_marks / len(questions) if questions else 0
    score = round(correct_count * per_question_marks)

    attempt = QuizAttempt(
        quiz_id=quiz.id,
        student_id=student.id,
        answers=answers,
        score=score,
        total_marks=quiz.total_marks,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt
