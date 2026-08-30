"""
Hybrid retrieval over document_chunks (spec section 25):
  1. Metadata filtering (department / subject / document_type / access_level)
  2. Semantic search via pgvector cosine distance
  3. Keyword search via Postgres full-text search
  4. Merge + rerank by a blended score

Role-based filtering (spec section 26) is applied here too: a student
never receives chunks whose access_level is TEACHER/ADMIN-only.
"""
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.user import UserRole
from app.rag.embeddings import get_embedding_provider


@dataclass
class RetrievedChunk:
    chunk_id: str
    document_id: str
    document_title: str
    chunk_index: int
    content: str
    score: float


ROLE_ALLOWED_ACCESS = {
    UserRole.STUDENT: ("public", "student"),
    UserRole.TEACHER: ("public", "student", "teacher"),
    UserRole.ADMIN: ("public", "student", "teacher", "admin"),
}


def retrieve(
    db: Session,
    query: str,
    user_role: UserRole,
    top_k: int = 6,
    department: str | None = None,
    subject: str | None = None,
    document_type: str | None = None,
) -> list[RetrievedChunk]:
    provider = get_embedding_provider()
    query_vector = provider.embed_one(query)

    allowed_access = ROLE_ALLOWED_ACCESS[user_role]

    filters = ["c.access_level = ANY(:allowed_access)"]
    params: dict = {
        "query_vector": str(query_vector),
        "top_k": top_k,
        "allowed_access": list(allowed_access),
    }

    if department:
        filters.append("c.department = :department")
        params["department"] = department
    if subject:
        filters.append("c.subject = :subject")
        params["subject"] = subject
    if document_type:
        filters.append("c.document_type = :document_type")
        params["document_type"] = document_type

    where_clause = " AND ".join(filters)

    # Blend semantic similarity (pgvector cosine distance, lower = closer)
    # with keyword relevance (Postgres ts_rank) into one score.
    sql = text(f"""
        SELECT
            c.id AS chunk_id,
            c.document_id AS document_id,
            d.title AS document_title,
            c.chunk_index AS chunk_index,
            c.content AS content,
            (1 - (c.embedding <=> :query_vector)) AS semantic_score,
            ts_rank(to_tsvector('english', c.content), plainto_tsquery('english', :raw_query)) AS keyword_score
        FROM document_chunks c
        JOIN documents d ON d.id = c.document_id
        WHERE {where_clause}
        ORDER BY (0.75 * (1 - (c.embedding <=> :query_vector))
                  + 0.25 * ts_rank(to_tsvector('english', c.content), plainto_tsquery('english', :raw_query))) DESC
        LIMIT :top_k
    """)
    params["raw_query"] = query

    rows = db.execute(sql, params).mappings().all()

    return [
        RetrievedChunk(
            chunk_id=str(r["chunk_id"]),
            document_id=str(r["document_id"]),
            document_title=r["document_title"],
            chunk_index=r["chunk_index"],
            content=r["content"],
            score=float(r["semantic_score"]),
        )
        for r in rows
    ]
