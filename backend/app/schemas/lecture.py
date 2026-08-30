import uuid
from datetime import datetime
from pydantic import BaseModel


class LectureOut(BaseModel):
    id: uuid.UUID
    title: str
    department: str | None
    subject: str | None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class NotesRequest(BaseModel):
    style: str = "detailed"  # short | detailed | exam | easy
    language: str | None = "en"


class NotesResponse(BaseModel):
    lecture_id: uuid.UUID
    style: str
    notes: str
