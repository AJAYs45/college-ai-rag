import uuid
from datetime import datetime
from pydantic import BaseModel

from app.models.hostel import HostelCategory


class HostelInfoCreate(BaseModel):
    category: HostelCategory
    title: str
    content: str


class HostelInfoOut(BaseModel):
    id: uuid.UUID
    category: HostelCategory
    title: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}
