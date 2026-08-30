"""
Admin Analytics Dashboard (spec section 18). Aggregates chat_history —
the one table every query already lands in — into the metrics the spec
asks for: top topics, unanswered-query rate, most active users, and most
frequently retrieved documents.

Topic bucketing is a keyword heuristic (not a separate classifier model)
since chat_history doesn't store a labeled topic; it's a reasonable
approximation for a dashboard, not a precise analytic.
"""
from collections import Counter

from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.user import User
from app.models.document import Document
from app.schemas.analytics import AnalyticsDashboard, TopicCount

TOPIC_KEYWORDS: dict[str, list[str]] = {
    "Placement": ["placement", "company", "job", "package", "interview", "recruit"],
    "Exam": ["exam", "syllabus", "question paper", "unit", "marks"],
    "Notes": ["notes", "explain", "lecture", "summary", "concept"],
    "Scholarship": ["scholarship", "financial aid"],
    "Hostel": ["hostel", "warden", "mess", "room"],
    "Library": ["library", "book", "borrow"],
    "Admission": ["admission", "eligibility", "fees", "documents required"],
    "Internship": ["internship", "intern"],
}


def _bucket_topic(query: str) -> str:
    lowered = query.lower()
    for topic, keywords in TOPIC_KEYWORDS.items():
        if any(kw in lowered for kw in keywords):
            return topic
    return "Other"


def build_dashboard(db: Session, limit_recent: int = 2000) -> AnalyticsDashboard:
    messages = (
        db.query(ChatMessage)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit_recent)
        .all()
    )

    total = len(messages)
    unanswered = sum(1 for m in messages if m.grounded == "false")

    topic_counter = Counter(_bucket_topic(m.query) for m in messages)
    top_topics = [
        TopicCount(topic=topic, count=count, percentage=round(100 * count / total, 1) if total else 0.0)
        for topic, count in topic_counter.most_common(10)
    ]

    user_counter = Counter(str(m.user_id) for m in messages)
    most_active_users = []
    for user_id_str, count in user_counter.most_common(10):
        user = db.get(User, user_id_str)
        most_active_users.append({
            "user_id": user_id_str,
            "email": user.email if user else "unknown",
            "query_count": count,
        })

    doc_counter: Counter[str] = Counter()
    for m in messages:
        for src in (m.sources or []):
            doc_id = src.get("document_id")
            if doc_id:
                doc_counter[doc_id] += 1

    most_retrieved_documents = []
    for doc_id, count in doc_counter.most_common(10):
        doc = db.get(Document, doc_id)
        most_retrieved_documents.append({
            "document_id": doc_id,
            "title": doc.title if doc else "unknown",
            "retrieval_count": count,
        })

    return AnalyticsDashboard(
        total_queries=total,
        unanswered_queries=unanswered,
        unanswered_rate=round(100 * unanswered / total, 1) if total else 0.0,
        top_topics=top_topics,
        most_active_users=most_active_users,
        most_retrieved_documents=most_retrieved_documents,
    )
