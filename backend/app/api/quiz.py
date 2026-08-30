import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.quiz import Quiz
from app.schemas.quiz import QuizGenerateRequest, QuizOut, QuizAttemptRequest, QuizAttemptResult
from app.services.quiz_service import generate_quiz, submit_attempt

router = APIRouter(prefix="/api/v1/quiz", tags=["Quiz"])

CAN_GENERATE = require_role(UserRole.TEACHER, UserRole.ADMIN)


@router.post("/generate", response_model=QuizOut, status_code=201)
def create_quiz(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_GENERATE),
):
    return generate_quiz(db, current_user, payload)


@router.get("/{quiz_id}", response_model=QuizOut)
def get_quiz(quiz_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    quiz = db.get(Quiz, quiz_id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    return quiz


@router.get("", response_model=list[QuizOut])
def list_quizzes(
    subject: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Quiz)
    if subject:
        query = query.filter(Quiz.subject == subject)
    return query.order_by(Quiz.created_at.desc()).all()


@router.post("/{quiz_id}/attempt", response_model=QuizAttemptResult)
def attempt_quiz(
    quiz_id: uuid.UUID,
    payload: QuizAttemptRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.STUDENT)),
):
    quiz = db.get(Quiz, quiz_id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    result = submit_attempt(db, current_user, quiz, payload.answers)
    correct_count = sum(
        1 for idx, q in enumerate(quiz.questions) if payload.answers.get(idx) == q.get("correct_index")
    )
    return QuizAttemptResult(
        score=result.score,
        total_marks=result.total_marks,
        correct_count=correct_count,
        total_questions=len(quiz.questions),
    )
