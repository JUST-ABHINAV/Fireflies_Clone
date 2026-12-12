"""REST endpoints for listing, creating, inspecting, updating, and deleting meetings."""

import json
import math
import uuid
from datetime import datetime, time, timezone
from typing import Any, Literal, Optional, Union

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import ValidationError
from sqlalchemy.orm import Session, selectinload
from starlette.datastructures import UploadFile

from app.database import get_db
from app.models import ActionItem, Meeting, Participant, Summary, TranscriptSegment
from app.schemas import (
    DeleteResponse,
    MeetingCreateJson,
    MeetingDetailResponse,
    MeetingListItem,
    MeetingUpdate,
    ParticipantCreate,
)
from app.services.audio_generator import delete_generated_audio, generate_meeting_audio
from app.services.summary_generator import generate_meeting_notes
from app.services.transcript_parser import (
    ParsedSegment,
    TranscriptParseError,
    normalize_segment_inputs,
    parse_transcript_file,
    parse_txt,
    pick_avatar_color,
)

router = APIRouter(prefix="/meetings", tags=["Meetings"])


def _parse_iso_datetime(raw: Optional[str], end_of_day: bool = False) -> Optional[datetime]:
    """Parse YYYY-MM-DD or full ISO-8601 datetime string into timezone-aware UTC datetime."""
    if not raw or not raw.strip():
        return None
    cleaned = raw.strip()
    try:
        if len(cleaned) == 10 and cleaned[4] == "-" and cleaned[7] == "-":
            parsed_date = datetime.strptime(cleaned, "%Y-%m-%d").date()
            t = time(23, 59, 59) if end_of_day else time(0, 0, 0)
            return datetime.combine(parsed_date, t, tzinfo=timezone.utc)
        dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid date format '{raw}'. Expected YYYY-MM-DD or ISO-8601 datetime.",
        ) from exc


def _normalize_participants(
    raw_participants: Optional[list[Union[str, ParticipantCreate]]],
    fallback_names: list[str],
) -> list[dict[str, Optional[str]]]:
    """Normalize participant inputs into unique name/email/avatar_color dictionaries."""
    normalized: list[dict[str, Optional[str]]] = []
    seen_names: set[str] = set()

    source: list[Union[str, ParticipantCreate]] = (
        raw_participants if raw_participants else list(fallback_names)
    )
    for entry in source:
        if isinstance(entry, str):
            name = entry.strip()
            email = None
            color = None
        else:
            name = entry.name.strip()
            email = entry.email.strip() if entry.email else None
            color = entry.avatar_color.strip() if entry.avatar_color else None

        if not name:
            continue
        key = name.lower()
        if key in seen_names:
            continue
        seen_names.add(key)
        normalized.append(
            {
                "name": name,
                "email": email,
                "avatar_color": color or pick_avatar_color(name),
            }
        )
    return normalized


def _parse_participants_field(raw_value: Any) -> Optional[list[Union[str, ParticipantCreate]]]:
    """Parse participants sent in multipart form-data as JSON array or comma-separated text."""
    if raw_value is None:
        return None
    text = str(raw_value).strip()
    if not text:
        return None
    if text.startswith("["):
        try:
            decoded = json.loads(text)
            if isinstance(decoded, list):
                result: list[Union[str, ParticipantCreate]] = []
                for item in decoded:
                    if isinstance(item, str):
                        result.append(item)
                    elif isinstance(item, dict):
                        result.append(ParticipantCreate.model_validate(item))
                return result
        except (json.JSONDecodeError, ValidationError) as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid 'participants' JSON array in form data.",
            ) from exc
    return [part.strip() for part in text.split(",") if part.strip()]


def _load_full_meeting(db: Session, meeting_id: str) -> Meeting:
    """Fetch a meeting with all child relationships or raise 404."""
    meeting = (
        db.query(Meeting)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.transcript_segments),
            selectinload(Meeting.summary),
            selectinload(Meeting.action_items),
        )
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found.",
        )
    return meeting


@router.get("", response_model=list[MeetingListItem])
def list_meetings(
    search: Optional[str] = Query(default=None, description="Search title, participants, summary, or transcript"),
    participant: Optional[str] = Query(default=None, description="Filter by participant name"),
    date_from: Optional[str] = Query(default=None, description="Filter meetings on or after date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(default=None, description="Filter meetings on or before date (YYYY-MM-DD)"),
    sort: Literal["newest", "oldest"] = Query(default="newest", description="Sort meetings by date"),
    db: Session = Depends(get_db),
) -> list[MeetingListItem]:
    """List meetings with optional search, participant/date filtering, and recency sorting."""
    query = db.query(Meeting).options(
        selectinload(Meeting.participants),
        selectinload(Meeting.summary),
        selectinload(Meeting.action_items),
        selectinload(Meeting.transcript_segments),
    )

    dt_from = _parse_iso_datetime(date_from, end_of_day=False)
    dt_to = _parse_iso_datetime(date_to, end_of_day=True)
    if dt_from is not None:
        query = query.filter(Meeting.date >= dt_from)
    if dt_to is not None:
        query = query.filter(Meeting.date <= dt_to)

    order_clause = Meeting.date.desc() if sort == "newest" else Meeting.date.asc()
    meetings = query.order_by(order_clause, Meeting.created_at.desc()).all()

    search_term = search.strip().lower() if search and search.strip() else None
    participant_term = participant.strip().lower() if participant and participant.strip() else None

    results: list[MeetingListItem] = []
    for meeting in meetings:
        if participant_term:
            if not any(participant_term in p.name.lower() for p in meeting.participants):
                continue

        if search_term:
            title_match = search_term in meeting.title.lower()
            participant_match = any(search_term in p.name.lower() for p in meeting.participants)
            summary_match = bool(meeting.summary and search_term in meeting.summary.overview.lower())
            transcript_match = any(search_term in seg.text.lower() for seg in meeting.transcript_segments)
            if not (title_match or participant_match or summary_match or transcript_match):
                continue

        overview_preview = ""
        if meeting.summary and meeting.summary.overview:
            overview_preview = meeting.summary.overview
            if len(overview_preview) > 180:
                overview_preview = overview_preview[:177].rstrip() + "..."

        total_actions = len(meeting.action_items)
        completed_actions = sum(1 for item in meeting.action_items if item.is_completed)

        results.append(
            MeetingListItem(
                id=meeting.id,
                title=meeting.title,
                date=meeting.date,
                duration_seconds=meeting.duration_seconds,
                audio_url=meeting.audio_url,
                status=meeting.status,
                created_at=meeting.created_at,
                updated_at=meeting.updated_at,
                participants=meeting.participants,
                overview_preview=overview_preview,
                action_item_count=total_actions,
                completed_action_item_count=completed_actions,
                segment_count=len(meeting.transcript_segments),
            )
        )

    return results


@router.post("", response_model=MeetingDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_meeting(
    request: Request,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    """Create a meeting from JSON (raw text or manual segments) or multipart file upload (.txt/.vtt/.json)."""
    content_type = request.headers.get("content-type", "").lower()

    title: Optional[str] = None
    meeting_date: Optional[datetime] = None
    raw_participants: Optional[list[Union[str, ParticipantCreate]]] = None
    explicit_duration: Optional[int] = None
    explicit_audio_url: Optional[str] = None
    segments: list[ParsedSegment] = []
    parsed_participants: list[str] = []

    try:
        if "multipart/form-data" in content_type:
            form = await request.form()
            raw_title = form.get("title")
            title = str(raw_title).strip() if raw_title is not None and str(raw_title).strip() else None

            raw_date = form.get("date")
            if raw_date is not None and str(raw_date).strip():
                meeting_date = _parse_iso_datetime(str(raw_date))

            raw_participants = _parse_participants_field(form.get("participants"))

            raw_dur = form.get("duration_seconds")
            if raw_dur is not None and str(raw_dur).strip():
                try:
                    explicit_duration = int(str(raw_dur).strip())
                except ValueError as exc:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail="'duration_seconds' must be a positive integer.",
                    ) from exc

            raw_audio = form.get("audio_url")
            if raw_audio is not None and str(raw_audio).strip():
                explicit_audio_url = str(raw_audio).strip()

            uploaded = form.get("file")
            raw_transcript = form.get("raw_transcript")
            if isinstance(uploaded, UploadFile) and uploaded.filename:
                file_bytes = await uploaded.read()
                if not file_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail="Uploaded transcript file is empty.",
                    )
                parsed = parse_transcript_file(uploaded.filename, file_bytes)
                segments = parsed.segments
                if not title and parsed.title:
                    title = parsed.title
                if not meeting_date and parsed.date:
                    meeting_date = _parse_iso_datetime(parsed.date)
                parsed_participants = parsed.participants
            elif raw_transcript is not None and str(raw_transcript).strip():
                parsed = parse_txt(str(raw_transcript))
                segments = parsed.segments
            else:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Please upload a .txt/.vtt/.json file or provide 'raw_transcript'.",
                )
        else:
            try:
                body = await request.json()
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Request body must be valid JSON or multipart/form-data.",
                ) from exc

            try:
                payload = MeetingCreateJson.model_validate(body)
            except ValidationError as exc:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=exc.errors()[0]["msg"],
                ) from exc

            title = payload.title.strip()
            meeting_date = payload.date
            raw_participants = payload.participants
            explicit_duration = payload.duration_seconds
            explicit_audio_url = payload.audio_url

            if payload.segments:
                segments = normalize_segment_inputs(payload.segments)
            elif payload.raw_transcript and payload.raw_transcript.strip():
                parsed = parse_txt(payload.raw_transcript)
                segments = parsed.segments
            else:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Provide either 'raw_transcript' or non-empty 'segments'.",
                )
    except TranscriptParseError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    if not title:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Meeting 'title' is required.",
        )

    if meeting_date is None:
        meeting_date = datetime.now(timezone.utc)
    elif meeting_date.tzinfo is None:
        meeting_date = meeting_date.replace(tzinfo=timezone.utc)

    speaker_names = list(dict.fromkeys(seg.speaker_name for seg in segments if seg.speaker_name))
    fallback_participants = parsed_participants if parsed_participants else speaker_names
    participants_data = _normalize_participants(raw_participants, fallback_participants)

    computed_duration = max(
        10,
        int(math.ceil(max(seg.end_time for seg in segments))),
    )
    duration_seconds = explicit_duration if explicit_duration and explicit_duration > 0 else computed_duration

    meeting_id = str(uuid.uuid4())
    audio_url = explicit_audio_url or generate_meeting_audio(f"meeting_{meeting_id}.wav", duration_seconds)

    notes = generate_meeting_notes(title=title, segments=segments, duration_seconds=duration_seconds)

    meeting = Meeting(
        id=meeting_id,
        title=title,
        date=meeting_date,
        duration_seconds=duration_seconds,
        audio_url=audio_url,
        status="completed",
    )
    db.add(meeting)
    db.flush()

    for p in participants_data:
        db.add(
            Participant(
                meeting_id=meeting.id,
                name=p["name"] or "Participant",
                email=p["email"],
                avatar_color=p["avatar_color"] or "#6366F1",
            )
        )

    for seg in segments:
        db.add(
            TranscriptSegment(
                meeting_id=meeting.id,
                speaker_name=seg.speaker_name,
                start_time=seg.start_time,
                end_time=seg.end_time,
                text=seg.text,
            )
        )

    db.add(
        Summary(
            meeting_id=meeting.id,
            overview=notes.overview,
            key_points=notes.key_points,
            outline_chapters=notes.outline_chapters,
        )
    )

    for action in notes.action_items:
        db.add(
            ActionItem(
                meeting_id=meeting.id,
                text=action.text,
                assignee=action.assignee,
                is_completed=False,
                timestamp=action.timestamp,
            )
        )

    db.commit()
    created = _load_full_meeting(db, meeting.id)
    return MeetingDetailResponse.model_validate(created)


@router.get("/{meeting_id}", response_model=MeetingDetailResponse)
def get_meeting(meeting_id: str, db: Session = Depends(get_db)) -> MeetingDetailResponse:
    """Retrieve full meeting metadata, participants, transcript segments, summary, and action items."""
    meeting = _load_full_meeting(db, meeting_id)
    return MeetingDetailResponse.model_validate(meeting)


@router.patch("/{meeting_id}", response_model=MeetingDetailResponse)
def update_meeting(
    meeting_id: str,
    payload: MeetingUpdate,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    """Update a meeting's title and/or participant roster."""
    meeting = _load_full_meeting(db, meeting_id)

    if payload.title is not None:
        cleaned_title = payload.title.strip()
        if not cleaned_title:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Meeting title cannot be blank.",
            )
        meeting.title = cleaned_title

    if payload.participants is not None:
        normalized = _normalize_participants(payload.participants, [])
        if not normalized:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="At least one valid participant is required when updating participants.",
            )
        meeting.participants.clear()
        db.flush()
        for p in normalized:
            meeting.participants.append(
                Participant(
                    meeting_id=meeting.id,
                    name=p["name"] or "Participant",
                    email=p["email"],
                    avatar_color=p["avatar_color"] or "#6366F1",
                )
            )

    meeting.updated_at = datetime.now(timezone.utc)
    db.commit()
    updated = _load_full_meeting(db, meeting.id)
    return MeetingDetailResponse.model_validate(updated)


@router.delete("/{meeting_id}", response_model=DeleteResponse)
def delete_meeting(meeting_id: str, db: Session = Depends(get_db)) -> DeleteResponse:
    """Delete a meeting and cascade-delete all participants, segments, summary, and action items."""
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found.",
        )

    audio_url = meeting.audio_url
    db.delete(meeting)
    db.commit()
    delete_generated_audio(audio_url)

    return DeleteResponse(message="Meeting deleted successfully", id=meeting_id)
