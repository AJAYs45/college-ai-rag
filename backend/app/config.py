"""
Centralized application configuration.
All values are loaded from environment variables / .env so secrets never
live in source code (see spec section 36: Security).
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    APP_NAME: str = "College AI RAG System"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "insecure-dev-key-override-me"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    ALGORITHM: str = "HS256"

    # Database
    DATABASE_URL: str = (
        "postgresql+psycopg2://college_ai:college_ai_pass@localhost:5432/college_ai_rag"
    )

    # Embeddings
    EMBEDDING_PROVIDER: str = "local"  # local | openai
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384

    # LLM
    LLM_PROVIDER: str = "anthropic"
    ANTHROPIC_API_KEY: str = ""
    LLM_MODEL: str = "claude-sonnet-4-6"

    # Uploads
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_MB: int = 25

    # RAG tuning
    CHUNK_SIZE: int = 800
    CHUNK_OVERLAP: int = 120
    TOP_K_RETRIEVAL: int = 6

    # Speech (lecture transcription + voice assistant)
    STT_PROVIDER: str = "openai_whisper_api"  # openai_whisper_api | local_whisper
    TTS_PROVIDER: str = "openai_tts"          # openai_tts | none
    OPENAI_API_KEY: str = ""

    # Notifications (stubbed: logs by default, swap for email/SMS/push later)
    NOTIFICATION_PROVIDER: str = "log"  # log | email


settings = Settings()
