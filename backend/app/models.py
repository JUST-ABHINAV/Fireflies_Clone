"""SQLAlchemy ORM models for the Fireflies.ai Clone SQLite database."""

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def _utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class Meeting(Base):
    """Core meeting record containing metadata and cascading child relations."""

    __tablename__ = "meetings"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False, index=True)
    date = Column(DateTime(timezone=True), nullable=False, index=True)
    duration_seconds = Column(Integer, nullable=False, default=0)
    audio_url = Column(String(512), nullable=True)
    status = Column(String(50), nullable=False, default="completed")
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now)

    participants = relationship(
        "Participant",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="Participant.id",
    )
    transcript_segments = relationship(
        "TranscriptSegment",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="TranscriptSegment.start_time",
    )
    summary = relationship(
        "Summary",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan",
    )
    action_items = relationship(
        "ActionItem",
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="ActionItem.id",
    )


class Participant(Base):
    """Meeting attendee with optional email and deterministic avatar color."""

    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, autoincrement=True)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False, index=True)
    email = Column(String(255), nullable=True)
    avatar_color = Column(String(32), nullable=False)

    meeting = relationship("Meeting", back_populates="participants")


class TranscriptSegment(Base):
    """Single speaker turn in a meeting transcript with start/end timestamps."""

    __tablename__ = "transcript_segments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker_name = Column(String(120), nullable=False)
    start_time = Column(Float, nullable=False)
    end_time = Column(Float, nullable=False)
    text = Column(Text, nullable=False)

    meeting = relationship("Meeting", back_populates="transcript_segments")


class Summary(Base):
    """One-to-one AI summary, key points, and chronological outline chapters."""

    __tablename__ = "summaries"

    id = Column(Integer, primary_key=True, autoincrement=True)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, unique=True)
    overview = Column(Text, nullable=False)
    key_points: Any = Column(JSON, nullable=False, default=list)
    outline_chapters: Any = Column(JSON, nullable=False, default=list)

    meeting = relationship("Meeting", back_populates="summary")


class ActionItem(Base):
    """Trackable follow-up task extracted from or added to a meeting."""

    __tablename__ = "action_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(String(500), nullable=False)
    assignee = Column(String(120), nullable=True)
    is_completed = Column(Boolean, nullable=False, default=False)
    timestamp = Column(Float, nullable=True)

    meeting = relationship("Meeting", back_populates="action_items")
