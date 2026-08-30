"""
SQLAlchemy engine + session management.

Uses PostgreSQL with the pgvector extension for similarity search
(spec section 24). The vector column type lives in models/chunk.py,
built on pgvector's SQLAlchemy integration, so swapping to a different
vector store later only touches app/rag/vector_store.py.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.config import settings

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)

Base = declarative_base()


def get_db():
    """FastAPI dependency: yields a DB session and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """
    Create all tables and ensure the pgvector extension is enabled.
    For a production system, replace this with Alembic migrations
    (see database/README.md).
    """
    with engine.connect() as conn:
        conn.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS vector;")
        conn.commit()

    # Import models so they register on Base.metadata before create_all
    from app.models import (  # noqa: F401
        user, document, chunk, chat,
        quiz, assignment, viva, grievance,
        placement, lecture, notification, hostel,
    )

    Base.metadata.create_all(bind=engine)
