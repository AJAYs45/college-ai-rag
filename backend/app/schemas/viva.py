import uuid
from datetime import datetime
from pydantic import BaseModel


class VivaGenerateRequest(BaseModel):
    department: str
    subject: str
    lab: str | None = None
    experiment: str
    num_questions: int = 15


class VivaQuestionOut(BaseModel):
    question: str
    answer: str
    common_mistake: str | None = None


class VivaSetOut(BaseModel):
    id: uuid.UUID
    department: str
    subject: str
    lab: str | None
    experiment: str
    questions: list[VivaQuestionOut]
    grounded: bool
    created_at: datetime

    model_config = {"from_attributes": True}
