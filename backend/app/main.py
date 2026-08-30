from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.api import (
    auth, documents, chat,
    quiz, assignment, viva, lectures,
    notices, placements, hostel, grievances,
    notifications, analytics, voice,
)

app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "RAG-powered digital assistant for students, teachers, and college "
        "administration. Answers are grounded in uploaded college documents; "
        "the assistant says so explicitly when information isn't in the "
        "knowledge base rather than guessing."
    ),
    version="0.1.0-mvp",
)

# CORS: restrict allow_origins to your actual frontend URL(s) in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",  # <-- Vite चा डिफाल्ट पोर्ट ऍड केला 
        "*"  # (किंवा सध्या डेव्हलपमेंटसाठी फक्त "*" ठेवलंस तरी चालेल, म्हणजे कुठूनही ऍक्सेस मिळेल)
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(quiz.router)
app.include_router(assignment.router)
app.include_router(viva.router)
app.include_router(lectures.router)
app.include_router(notices.router)
app.include_router(placements.router)
app.include_router(hostel.router)
app.include_router(grievances.router)
app.include_router(notifications.router)
app.include_router(analytics.router)
app.include_router(voice.router)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}
