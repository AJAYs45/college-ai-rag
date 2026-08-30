import uuid
from datetime import datetime
from pydantic import BaseModel

from app.models.grievance import GrievanceCategory, GrievanceStatus, GrievancePriority


class GrievanceCreate(BaseModel):
    category: GrievanceCategory
    subject: str
    description: str
    priority: GrievancePriority = GrievancePriority.MEDIUM


class GrievanceOut(BaseModel):
    id: uuid.UUID
    reference_code: str
    category: GrievanceCategory
    subject: str
    description: str
    priority: GrievancePriority
    routed_to: str
    status: GrievanceStatus
    resolution_note: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class GrievanceStatusUpdate(BaseModel):
    status: GrievanceStatus
    resolution_note: str | None = None
