"""FastAPI entry point configuring CORS, static audio serving, and SQLite auto-seeding."""

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import Base, SessionLocal, engine
from app.routers import action_items, meetings
from app.seed import seed_database_if_empty
from app.services.audio_generator import AUDIO_DIR

BACKEND_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BACKEND_DIR / "static"


def _build_allowed_origins() -> list[str]:
    """Allow localhost dev origins plus optional production FRONTEND_URL env var."""
    origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
    env_frontend = os.getenv("FRONTEND_URL", "").strip()
    if env_frontend:
        for candidate in env_frontend.split(","):
            cleaned = candidate.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize SQLite schema, audio directory, and seed initial meetings on startup."""
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Fireflies.ai Clone API",
    description="Meeting Notes & Transcription Platform REST API powered by FastAPI + SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_build_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

AUDIO_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(meetings.router, prefix="/api")
app.include_router(action_items.router, prefix="/api")


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok"}
