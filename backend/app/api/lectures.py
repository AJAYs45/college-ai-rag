import uuid

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import require_role, get_current_user
from app.models.user import User, UserRole
from app.models.lecture import Lecture
from app.schemas.lecture import LectureOut, NotesRequest, NotesResponse
from app.services.lecture_service import upload_lecture, generate_notes

router = APIRouter(prefix="/api/v1/lectures", tags=["Lecture Assistant"])

CAN_UPLOAD = require_role(UserRole.TEACHER, UserRole.ADMIN)


@router.post("/upload", response_model=LectureOut, status_code=201)
def upload(
    file: UploadFile = File(...),
    title: str = Form(...),
    department: str | None = Form(None),
    subject: str | None = Form(None),
    language_hint: str | None = Form("auto"),
    db: Session = Depends(get_db),
    current_user: User = Depends(CAN_UPLOAD),
):
    """
    Audio/video -> Speech-to-Text -> Transcript -> Clean -> Chunk ->
    Embeddings -> Vector DB (spec section 13). The transcript is indexed
    exactly like an uploaded document, so it's answerable through
    POST /api/v1/chat immediately after this returns.
    """
    return upload_lecture(db, file, current_user.id, title, department, subject, language_hint)


@router.get("/{lecture_id}", response_model=LectureOut)
def get_lecture(lecture_id: uuid.UUID, db: Session = Depends(get_db), current_user: User = Depends(CAN_UPLOAD)):
    lecture = db.get(Lecture, lecture_id)
    if not lecture:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lecture not found")
    return lecture


@router.post("/{lecture_id}/notes", response_model=NotesResponse)
def get_notes(
    lecture_id: uuid.UUID,
    payload: NotesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Automatic Class Notes Generator (spec section 14): short/detailed/exam/easy."""
    lecture = db.get(Lecture, lecture_id)
    if not lecture:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lecture not found")
    notes = generate_notes(db, lecture, payload.style, payload.language)
    return NotesResponse(lecture_id=lecture.id, style=payload.style, notes=notes)
