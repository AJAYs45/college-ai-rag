import uuid
from datetime import datetime
from pydantic import BaseModel

from app.models.document import DocumentType, AccessLevel


class DocumentOut(BaseModel):
    id: uuid.UUID
    title: str
    department: str | None
    subject: str | None
    semester: str | None
    academic_year: str | None
    document_type: DocumentType
    access_level: AccessLevel
    source: str | None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentUploadResponse(BaseModel):
    document: DocumentOut
    chunks_created: int
