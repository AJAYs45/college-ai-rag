import uuid
from datetime import datetime
from pydantic import BaseModel


class QuizGenerateRequest(BaseModel):
    subject: str
    topic: str | None = None
    department: str | None = None
    difficulty: str = "medium"       # easy | medium | hard
    num_questions: int = 10
    marks: int = 10


class QuizQuestionOut(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    explanation: str


class QuizOut(BaseModel):
    id: uuid.UUID
    title: str
    subject: str
    topic: str | None
    department: str | None
    difficulty: str
    total_marks: int
    questions: list[QuizQuestionOut]
    created_at: datetime

    model_config = {"from_attributes": True}


class QuizAttemptRequest(BaseModel):
    answers: dict[int, int]  # {question_index: selected_option_index}


class QuizAttemptResult(BaseModel):
    score: int
    total_marks: int
    correct_count: int
    total_questions: int
