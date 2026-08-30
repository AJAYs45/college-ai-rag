"""
Pluggable speech providers for the Proxy Lecture Assistant (spec section
13) and the Voice Assistant (spec section 29).

Both STT and TTS are behind small interfaces so the provider can be
swapped via .env without touching callers, same pattern as
app/rag/embeddings.py. Two real backends are wired up:

- OpenAI Whisper API (STT_PROVIDER=openai_whisper_api) — needs OPENAI_API_KEY,
  no local model download, works well for Hindi/Marathi/English.
- Local faster-whisper (STT_PROVIDER=local_whisper) — fully offline, needs
  `pip install faster-whisper` (not in requirements.txt by default since
  it pulls a multi-hundred-MB model on first run).

TTS defaults to OpenAI's TTS API. Set TTS_PROVIDER=none to disable voice
*output* while keeping voice *input* (STT) working.
"""
from functools import lru_cache

from app.config import settings


class SpeechToTextProvider:
    def transcribe(self, audio_path: str, language_hint: str | None = None) -> str:
        raise NotImplementedError


class TextToSpeechProvider:
    def synthesize(self, text: str, out_path: str) -> str:
        """Writes audio to out_path and returns it."""
        raise NotImplementedError


class OpenAIWhisperSTT(SpeechToTextProvider):
    def transcribe(self, audio_path: str, language_hint: str | None = None) -> str:
        from openai import OpenAI
        client = OpenAI(api_key=settings.OPENAI_API_KEY)
        with open(audio_path, "rb") as f:
            kwargs = {"model": "whisper-1", "file": f}
            if language_hint and language_hint != "auto":
                kwargs["language"] = language_hint
            result = client.audio.transcriptions.create(**kwargs)
        return result.text


class LocalWhisperSTT(SpeechToTextProvider):
    def __init__(self, model_size: str = "base"):
        from faster_whisper import WhisperModel
        self.model = WhisperModel(model_size, device="cpu", compute_type="int8")

    def transcribe(self, audio_path: str, language_hint: str | None = None) -> str:
        lang = None if not language_hint or language_hint == "auto" else language_hint
        segments, _info = self.model.transcribe(audio_path, language=lang)
        return " ".join(seg.text.strip() for seg in segments)


class OpenAITTS(TextToSpeechProvider):
    def synthesize(self, text: str, out_path: str) -> str:
        from openai import OpenAI
        client = OpenAI(api_key=settings.OPENAI_API_KEY)
        response = client.audio.speech.create(model="tts-1", voice="alloy", input=text)
        response.stream_to_file(out_path)
        return out_path


class NoTTS(TextToSpeechProvider):
    def synthesize(self, text: str, out_path: str) -> str:
        raise NotImplementedError("TTS_PROVIDER=none — voice output is disabled")


@lru_cache
def get_stt_provider() -> SpeechToTextProvider:
    if settings.STT_PROVIDER == "local_whisper":
        return LocalWhisperSTT()
    return OpenAIWhisperSTT()


@lru_cache
def get_tts_provider() -> TextToSpeechProvider:
    if settings.TTS_PROVIDER == "none":
        return NoTTS()
    return OpenAITTS()
