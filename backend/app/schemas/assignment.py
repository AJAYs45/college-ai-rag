import uuid
from datetime import datetime
from pydantic import BaseModel


class AssignmentGenerateRequest(BaseModel):
    subject: str
    topic: str | None = None
    department: str | None = None
    difficulty: str = "medium"
    num_questions: int = 8
    marks: int = 20
    question_types: list[str] = ["short_answer", "long_answer"]  # + programming, case_study


class AssignmentQuestionOut(BaseModel):
    type: str
    question: str
    marks: int


class AssignmentOut(BaseModel):
    id: uuid.UUID
    title: str
    subject: str
    topic: str | None
    department: str | None
    difficulty: str
    total_marks: int
    questions: list[AssignmentQuestionOut]
    created_at: datetime

    model_config = {"from_attributes": True}
