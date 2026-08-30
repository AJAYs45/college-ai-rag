"""
Voice Assistant (spec section 29): Voice Input -> Speech-to-Text -> RAG ->
LLM -> Text-to-Speech. Reuses the exact same grounded RAG pipeline as the
text chatbot — voice is just a different input/output layer on top of it,
not a separate answer path.
"""
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user import User
from app.rag.speech import get_stt_provider, get_tts_provider
from app.services.rag_service import answer_query


def voice_query(
    db: Session,
    user: User,
    audio_file: UploadFile,
    session_id: str | None,
    language: str | None,
    respond_with_audio: bool,
) -> dict:
    upload_dir = Path(settings.UPLOAD_DIR) / "voice"
    upload_dir.mkdir(parents=True, exist_ok=True)
    audio_path = upload_dir / f"{uuid.uuid4()}{Path(audio_file.filename).suffix}"
    audio_path.write_bytes(audio_file.file.read())

    stt = get_stt_provider()
    try:
        transcribed_query = stt.transcribe(str(audio_path), language_hint=language)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Speech-to-text failed: {exc}",
        ) from exc

    if not transcribed_query.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not understand audio")

    result = answer_query(
        db,
        user=user,
        query=transcribed_query,
        session_id=session_id,
        department=None,
        subject=None,
        document_type=None,
        language=language,
        top_k=settings.TOP_K_RETRIEVAL,
    )
    result["transcribed_query"] = transcribed_query

    if respond_with_audio:
        tts = get_tts_provider()
        audio_out_path = upload_dir / f"{uuid.uuid4()}.mp3"
        try:
            tts.synthesize(result["answer"], str(audio_out_path))
            result["audio_response_path"] = str(audio_out_path)
        except NotImplementedError:
            result["audio_response_path"] = None  # TTS_PROVIDER=none

    return result
