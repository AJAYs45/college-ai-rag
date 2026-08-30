import uuid

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.document import Document, DocumentType, AccessLevel
from app.schemas.document import DocumentOut, DocumentUploadResponse
from app.services.document_service import ingest_document, delete_document

router = APIRouter(prefix="/api/v1/documents", tags=["Documents"])

# Only teachers and admins can add to the knowledge base (spec sections 2, 9, 35)
CAN_UPLOAD = require_role(UserRole.TEACHER, UserRole.ADMIN)


@router.post("/upload", response_model=DocumentUploadResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    document_type: DocumentType = Form(...),
    access_level: AccessLevel = Form(AccessLevel.STUDENT),
    department: str | None = Form(None),
    subject: str | None = Form(None),
    semester: str | None = Form(None),
    academic_year: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_UPLOAD),
):
    document, chunk_count = ingest_document(
        db,
        file=file,
        uploaded_by=current_user.id,
        title=title,
        department=department,
        subject=subject,
        semester=semester,
        academic_year=academic_year,
        document_type=document_type,
        access_level=access_level,
    )
    return DocumentUploadResponse(document=DocumentOut.model_validate(document), chunks_created=chunk_count)


@router.get("", response_model=list[DocumentOut])
def list_documents(
    department: str | None = None,
    subject: str | None = None,
    document_type: DocumentType | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Document)
    if department:
        query = query.filter(Document.department == department)
    if subject:
        query = query.filter(Document.subject == subject)
    if document_type:
        query = query.filter(Document.document_type == document_type)

    # Students only ever see documents whose access_level permits them
    if current_user.role == UserRole.STUDENT:
        query = query.filter(Document.access_level.in_([AccessLevel.PUBLIC, AccessLevel.STUDENT]))
    elif current_user.role == UserRole.TEACHER:
        query = query.filter(Document.access_level.in_(
            [AccessLevel.PUBLIC, AccessLevel.STUDENT, AccessLevel.TEACHER]
        ))

    return query.order_by(Document.created_at.desc()).all()


@router.delete("/{document_id}", status_code=204)
def remove_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_UPLOAD),
):
    document = db.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    # Teachers may only delete their own uploads; admins may delete anything
    if current_user.role == UserRole.TEACHER and document.uploaded_by != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your document")

    delete_document(db, document)
