"""
Implements the ingestion pipeline from spec section 4 & 35:
Upload -> Validate -> Extract -> Clean -> Chunk -> Embed -> Store -> Index
"""
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models.document import Document, DocumentType, AccessLevel
from app.models.chunk import DocumentChunk
from app.rag.chunking import chunk_text
from app.rag.embeddings import get_embedding_provider
from app.utils.file_parser import extract_text
from app.utils.text_cleaning import clean_text

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".pptx", ".txt", ".md", ".csv"}


def _validate_upload(file: UploadFile) -> str:
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
        )
    return ext


def ingest_document(
    db: Session,
    file: UploadFile,
    uploaded_by: uuid.UUID,
    title: str,
    department: str | None,
    subject: str | None,
    semester: str | None,
    academic_year: str | None,
    document_type: DocumentType,
    access_level: AccessLevel,
) -> tuple[Document, int]:
    ext = _validate_upload(file)

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4()}{ext}"
    stored_path = upload_dir / stored_name

    contents = file.file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.MAX_UPLOAD_MB}MB limit",
        )
    stored_path.write_bytes(contents)

    document = Document(
        title=title,
        department=department,
        subject=subject,
        semester=semester,
        academic_year=academic_year,
        document_type=document_type,
        access_level=access_level,
        source=file.filename,
        file_path=str(stored_path),
        uploaded_by=uploaded_by,
        status="processing",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    try:
        raw_text = extract_text(str(stored_path))
        cleaned = clean_text(raw_text)
        pieces = chunk_text(cleaned, settings.CHUNK_SIZE, settings.CHUNK_OVERLAP)

        if not pieces:
            document.status = "failed"
            document.error_message = "No extractable text found in document"
            db.commit()
            return document, 0

        provider = get_embedding_provider()
        vectors = provider.embed(pieces)

        for idx, (piece, vector) in enumerate(zip(pieces, vectors)):
            db.add(DocumentChunk(
                document_id=document.id,
                chunk_index=idx,
                content=piece,
                department=department,
                subject=subject,
                document_type=document_type.value,
                access_level=access_level.value,
                embedding=vector,
            ))

        document.status = "indexed"
        db.commit()
        return document, len(pieces)

    except Exception as exc:  # noqa: BLE001
        document.status = "failed"
        document.error_message = str(exc)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ingestion failed: {exc}",
        ) from exc


def delete_document(db: Session, document: Document) -> None:
    file_path = Path(document.file_path)
    if file_path.exists():
        file_path.unlink()
    db.delete(document)  # cascades to chunks
    db.commit()
