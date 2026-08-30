from pydantic import BaseModel


class TopicCount(BaseModel):
    topic: str
    count: int
    percentage: float


class AnalyticsDashboard(BaseModel):
    total_queries: int
    unanswered_queries: int
    unanswered_rate: float
    top_topics: list[TopicCount]
    most_active_users: list[dict]        # [{"user_id": ..., "email": ..., "query_count": ...}]
    most_retrieved_documents: list[dict]  # [{"document_id": ..., "title": ..., "retrieval_count": ...}]
