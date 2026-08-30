import uuid
from datetime import datetime
from pydantic import BaseModel


class PlacementCreate(BaseModel):
    company_name: str
    job_role: str
    eligible_departments: list[str] | None = None
    min_cgpa: str | None = None
    package: str | None = None
    description: str | None = None
    application_deadline: datetime | None = None


class PlacementOut(PlacementCreate):
    id: uuid.UUID
    created_at: datetime
    model_config = {"from_attributes": True}


class InternshipCreate(BaseModel):
    company_name: str
    role: str
    eligible_departments: list[str] | None = None
    duration: str | None = None
    stipend: str | None = None
    description: str | None = None
    application_deadline: datetime | None = None


class InternshipOut(InternshipCreate):
    id: uuid.UUID
    created_at: datetime
    model_config = {"from_attributes": True}


class ScholarshipCreate(BaseModel):
    name: str
    eligibility: str | None = None
    amount: str | None = None
    last_date: datetime | None = None
    required_documents: list[str] | None = None
    description: str | None = None


class ScholarshipOut(ScholarshipCreate):
    id: uuid.UUID
    created_at: datetime
    model_config = {"from_attributes": True}
