"""Pydantic v2 request and response schemas for the Fireflies.ai Clone API."""

from datetime import datetime
from typing import Optional, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ParticipantCreate(BaseModel):
    """Input schema for creating or updating a meeting participant."""

    name: str = Field(..., min_length=1, max_length=120)
    email: Optional[str] = Field(default=None, max_length=255)
    avatar_color: Optional[str] = Field(default=None, max_length=32)


class ParticipantResponse(BaseModel):
    """Serialized participant returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: str
    name: str
    email: Optional[str] = None
    avatar_color: str


class TranscriptSegmentInput(BaseModel):
    """Flexible input schema for manual or JSON-uploaded transcript segments."""

    speaker_name: Optional[str] = Field(default=None, max_length=120)
    speaker: Optional[str] = Field(default=None, max_length=120)
    start_time: float = Field(..., ge=0.0)
    end_time: Optional[float] = Field(default=None, ge=0.0)
    text: str = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_speaker_and_times(self) -> "TranscriptSegmentInput":
        """Normalize speaker alias and validate end_time >= start_time when provided."""
        resolved_speaker = (self.speaker_name or self.speaker or "").strip()
        if not resolved_speaker:
            raise ValueError("Each transcript segment must include 'speaker_name' or 'speaker'.")
        self.speaker_name = resolved_speaker
        if self.end_time is not None and self.end_time < self.start_time:
            raise ValueError("Segment 'end_time' must be greater than or equal to 'start_time'.")
        return self


class TranscriptSegmentResponse(BaseModel):
    """Serialized transcript segment returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: str
    speaker_name: str
    start_time: float
    end_time: float
    text: str


class OutlineChapter(BaseModel):
    """Chronological chapter marker inside a meeting summary."""

    title: str
    timestamp: float
    summary: str


class SummaryResponse(BaseModel):
    """Serialized 1-to-1 AI summary for a meeting."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: str
    overview: str
    key_points: list[str]
    outline_chapters: list[OutlineChapter]


class ActionItemCreate(BaseModel):
    """Request payload for creating a new action item."""

    text: str = Field(..., min_length=1, max_length=500)
    assignee: Optional[str] = Field(default=None, max_length=120)
    is_completed: bool = False
    timestamp: Optional[float] = Field(default=None, ge=0.0)


class ActionItemUpdate(BaseModel):
    """Request payload for updating an existing action item."""

    text: Optional[str] = Field(default=None, min_length=1, max_length=500)
    assignee: Optional[str] = Field(default=None, max_length=120)
    is_completed: Optional[bool] = None
    timestamp: Optional[float] = Field(default=None, ge=0.0)


class ActionItemResponse(BaseModel):
    """Serialized action item returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: str
    text: str
    assignee: Optional[str] = None
    is_completed: bool
    timestamp: Optional[float] = None


class MeetingCreateJson(BaseModel):
    """JSON request payload for creating a meeting from pasted text or manual segments."""

    title: str = Field(..., min_length=1, max_length=255)
    date: Optional[datetime] = None
    participants: Optional[list[Union[str, ParticipantCreate]]] = None
    raw_transcript: Optional[str] = None
    segments: Optional[list[TranscriptSegmentInput]] = None
    duration_seconds: Optional[int] = Field(default=None, ge=1)
    audio_url: Optional[str] = Field(default=None, max_length=512)


class MeetingUpdate(BaseModel):
    """PATCH request payload for updating meeting title and/or participants."""

    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    participants: Optional[list[Union[str, ParticipantCreate]]] = None


class MeetingListItem(BaseModel):
    """Compact meeting representation used in the Meetings Library view."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    date: datetime
    duration_seconds: int
    audio_url: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    participants: list[ParticipantResponse]
    overview_preview: str = ""
    action_item_count: int = 0
    completed_action_item_count: int = 0
    segment_count: int = 0


class MeetingDetailResponse(BaseModel):
    """Complete meeting payload for the Split-Pane Meeting Detail view."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    date: datetime
    duration_seconds: int
    audio_url: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    participants: list[ParticipantResponse]
    transcript_segments: list[TranscriptSegmentResponse]
    summary: Optional[SummaryResponse] = None
    action_items: list[ActionItemResponse]


class DeleteResponse(BaseModel):
    """Standard confirmation payload for delete endpoints."""

    message: str
    id: Union[str, int]
