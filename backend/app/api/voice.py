from fastapi import APIRouter, Depends, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_user
from app.models.user import User
from app.services.voice_service import voice_query

router = APIRouter(prefix="/api/v1/voice", tags=["Voice Assistant"])


@router.post("/query")
def voice_chat(
    audio: UploadFile = File(...),
    session_id: str | None = Form(None),
    language: str | None = Form("auto"),
    respond_with_audio: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Voice Input -> Speech-to-Text -> RAG -> LLM -> (optional) Text-to-Speech
    (spec section 29). Requires STT_PROVIDER/TTS_PROVIDER configured with a
    real key in .env (see app/rag/speech.py) — not testable offline.
    """
    return voice_query(db, current_user, audio, session_id, language, respond_with_audio)


@router.get("/audio/{filename}")
def get_audio_response(filename: str):
    """Fetches a synthesized TTS response file produced by /voice/query."""
    from pathlib import Path
    from app.config import settings

    path = Path(settings.UPLOAD_DIR) / "voice" / filename
    return FileResponse(path, media_type="audio/mpeg")
