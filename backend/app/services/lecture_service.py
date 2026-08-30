"""
Proxy Lecture Assistant (spec section 13) + Automatic Class Notes
Generator (spec section 14).

Pipeline: Audio upload -> Speech-to-Text -> Clean -> index as a Document
(so it's retrievable through the normal /chat endpoint like any other
source) -> on demand, generate notes in one of 4 styles from the
transcript.
"""
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models.lecture import Lecture
from app.models.document import Document, DocumentType, AccessLevel
from app.models.chunk import DocumentChunk
from app.rag.chunking import chunk_text
from app.rag.embeddings import get_embedding_provider
from app.rag.speech import get_stt_provider
from app.rag.generation import generate_json, GenerationError
from app.utils.text_cleaning import clean_text

ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".mp4", ".webm"}

NOTES_SYSTEM_PROMPTS = {
    "short": "Summarize the lecture transcript in 5-8 concise bullet points covering only the most important ideas.",
    "detailed": "Write detailed, well-organized notes covering every concept in the transcript, with headings for each topic.",
    "exam": "Extract exam-oriented notes: definitions, formulas, and likely exam points, formatted as a numbered list.",
    "easy": "Explain the transcript's content in very simple language, as if teaching a beginner, using everyday analogies.",
}


def upload_lecture(
    db: Session,
    file: UploadFile,
    uploaded_by: uuid.UUID,
    title: str,
    department: str | None,
    subject: str | None,
    language_hint: str | None,
) -> Lecture:
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio type '{ext}'. Allowed: {sorted(ALLOWED_AUDIO_EXTENSIONS)}",
        )

    upload_dir = Path(settings.UPLOAD_DIR) / "lectures"
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_path = upload_dir / f"{uuid.uuid4()}{ext}"
    stored_path.write_bytes(file.file.read())

    lecture = Lecture(
        title=title,
        department=department,
        subject=subject,
        audio_path=str(stored_path),
        status="processing",
        uploaded_by=uploaded_by,
    )
    db.add(lecture)
    db.commit()
    db.refresh(lecture)

    try:
        stt = get_stt_provider()
        transcript = stt.transcribe(str(stored_path), language_hint=language_hint)
        lecture.transcript = transcript
        lecture.status = "transcribed"
        db.commit()

        _index_transcript_as_document(db, lecture, uploaded_by)
        lecture.status = "indexed"
        db.commit()

    except Exception as exc:  # noqa: BLE001
        lecture.status = "failed"
        lecture.error_message = str(exc)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lecture processing failed: {exc}",
        ) from exc

    db.refresh(lecture)
    return lecture


def _index_transcript_as_document(db: Session, lecture: Lecture, uploaded_by: uuid.UUID) -> None:
    """Makes the transcript retrievable through the normal chat/RAG endpoint."""
    cleaned = clean_text(lecture.transcript or "")
    pieces = chunk_text(cleaned, settings.CHUNK_SIZE, settings.CHUNK_OVERLAP)
    if not pieces:
        return

    document = Document(
        title=f"Lecture Transcript: {lecture.title}",
        department=lecture.department,
        subject=lecture.subject,
        document_type=DocumentType.LECTURE_NOTES,
        access_level=AccessLevel.STUDENT,
        source=Path(lecture.audio_path).name,
        file_path=lecture.audio_path,
        uploaded_by=uploaded_by,
        status="indexed",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    provider = get_embedding_provider()
    vectors = provider.embed(pieces)
    for idx, (piece, vector) in enumerate(zip(pieces, vectors)):
        db.add(DocumentChunk(
            document_id=document.id,
            chunk_index=idx,
            content=piece,
            department=lecture.department,
            subject=lecture.subject,
            document_type=DocumentType.LECTURE_NOTES.value,
            access_level=AccessLevel.STUDENT.value,
            embedding=vector,
        ))
    db.commit()

    lecture.document_id = document.id
    db.commit()


def generate_notes(db: Session, lecture: Lecture, style: str, language: str | None) -> str:
    if not lecture.transcript:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This lecture has no transcript yet (processing may have failed).",
        )
    if style not in NOTES_SYSTEM_PROMPTS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown style '{style}'")

    system_prompt = (
        f"{NOTES_SYSTEM_PROMPTS[style]} Base your notes STRICTLY on the transcript provided — "
        "do not add information that isn't in it. Return ONLY the notes as plain text/markdown, "
        'wrapped in a JSON object of the exact shape {"notes": "..."} and nothing else.'
    )
    language_hint = f" Write the notes in this language: {language}." if language and language != "en" else ""
    user_prompt = f"Lecture transcript:\n---\n{lecture.transcript}\n---{language_hint}"

    try:
        result = generate_json(system_prompt, user_prompt, max_tokens=2500)
    except GenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    if not isinstance(result, dict) or "notes" not in result:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Model returned an unexpected shape")

    return result["notes"]
