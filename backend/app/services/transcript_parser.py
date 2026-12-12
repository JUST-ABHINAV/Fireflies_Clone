"""Parsers for .txt, .vtt, .json, and raw pasted meeting transcripts."""

import json
import re
from dataclasses import dataclass, field
from typing import Any, Optional

from pydantic import ValidationError

from app.schemas import TranscriptSegmentInput

AVATAR_PALETTE = [
    "#6366F1",  # Indigo
    "#7C3AED",  # Violet
    "#EC4899",  # Pink
    "#0EA5E9",  # Sky
    "#10B981",  # Emerald
    "#F59E0B",  # Amber
    "#EF4444",  # Rose/Red
    "#14B8A6",  # Teal
]

_VTT_TIME_RE = re.compile(
    r"^\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:[.,](\d{1,3}))?\s*-->\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:[.,](\d{1,3}))?"
)
_VTT_VOICE_RE = re.compile(r"^<v\s+([^>]+)>(.*)$", re.IGNORECASE)
_TXT_TIMESTAMP_SPEAKER_RE = re.compile(
    r"^\s*\[?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?\]?\s*[-–—]?\s*([^:\n]{1,60}):\s*(.+)$"
)
_TXT_TIMESTAMP_ONLY_RE = re.compile(
    r"^\s*\[?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?\]?\s+(.+)$"
)
_TXT_SPEAKER_ONLY_RE = re.compile(r"^\s*([A-Za-z][A-Za-z0-9 .,'_-]{0,50}):\s+(.+)$")


class TranscriptParseError(ValueError):
    """Raised when an uploaded or pasted transcript cannot be parsed."""


@dataclass
class ParsedSegment:
    """Normalized transcript segment ready for persistence."""

    speaker_name: str
    start_time: float
    end_time: float
    text: str


@dataclass
class ParsedTranscriptResult:
    """Unified parse result containing normalized segments and optional metadata."""

    segments: list[ParsedSegment]
    title: Optional[str] = None
    date: Optional[str] = None
    participants: list[str] = field(default_factory=list)


def pick_avatar_color(name: str) -> str:
    """Return a deterministic Fireflies badge color for a speaker/participant name."""
    cleaned = name.strip().lower()
    if not cleaned:
        return AVATAR_PALETTE[0]
    checksum = sum((idx + 1) * ord(ch) for idx, ch in enumerate(cleaned))
    return AVATAR_PALETTE[checksum % len(AVATAR_PALETTE)]


def _to_seconds(hours: Optional[str], minutes: str, seconds: str, millis: Optional[str] = None) -> float:
    """Convert timestamp regex groups into float seconds."""
    h = int(hours) if hours else 0
    m = int(minutes)
    s = int(seconds)
    ms = int(millis.ljust(3, "0")) / 1000.0 if millis else 0.0
    return round(h * 3600 + m * 60 + s + ms, 2)


def _estimate_duration(text: str) -> float:
    """Estimate spoken duration at ~2.5 words/sec with a minimum of 3.0 seconds."""
    word_count = len(text.split())
    return round(max(3.0, word_count / 2.5), 2)


def _finalize_end_times(segments: list[ParsedSegment]) -> list[ParsedSegment]:
    """Ensure every segment has valid non-overlapping end_time >= start_time + 1s."""
    if not segments:
        return segments
    for i, seg in enumerate(segments):
        if seg.end_time <= seg.start_time:
            if i + 1 < len(segments) and segments[i + 1].start_time > seg.start_time:
                seg.end_time = round(segments[i + 1].start_time, 2)
            else:
                seg.end_time = round(seg.start_time + _estimate_duration(seg.text), 2)
    return segments


def normalize_segment_inputs(raw_segments: list[TranscriptSegmentInput]) -> list[ParsedSegment]:
    """Convert validated Pydantic segment inputs into ordered ParsedSegment objects."""
    if not raw_segments:
        raise TranscriptParseError("Transcript must contain at least one segment.")

    sorted_inputs = sorted(raw_segments, key=lambda item: item.start_time)
    normalized: list[ParsedSegment] = []
    for idx, item in enumerate(sorted_inputs):
        text = item.text.strip()
        if not text:
            continue
        start = round(float(item.start_time), 2)
        if item.end_time is not None and item.end_time > start:
            end = round(float(item.end_time), 2)
        elif idx + 1 < len(sorted_inputs) and sorted_inputs[idx + 1].start_time > start:
            end = round(float(sorted_inputs[idx + 1].start_time), 2)
        else:
            end = round(start + _estimate_duration(text), 2)
        normalized.append(
            ParsedSegment(
                speaker_name=item.speaker_name or "Speaker 1",
                start_time=start,
                end_time=end,
                text=text,
            )
        )

    if not normalized:
        raise TranscriptParseError("Transcript contains no non-empty text segments.")
    return normalized


def parse_vtt(content: str) -> ParsedTranscriptResult:
    """Parse WebVTT (.vtt) cues with timestamps and optional <v Speaker> or Speaker: prefixes."""
    lines = content.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    segments: list[ParsedSegment] = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        match = _VTT_TIME_RE.match(line)
        if not match:
            i += 1
            continue

        start = _to_seconds(match.group(1), match.group(2), match.group(3), match.group(4))
        end = _to_seconds(match.group(5), match.group(6), match.group(7), match.group(8))
        i += 1
        cue_lines: list[str] = []
        while i < len(lines) and lines[i].strip():
            cue_lines.append(lines[i].strip())
            i += 1

        raw_cue = " ".join(cue_lines).strip()
        if not raw_cue:
            continue

        speaker = "Speaker 1"
        text = raw_cue
        voice_match = _VTT_VOICE_RE.match(raw_cue)
        if voice_match:
            speaker = voice_match.group(1).strip()
            text = re.sub(r"</v>", "", voice_match.group(2)).strip()
        else:
            speaker_match = _TXT_SPEAKER_ONLY_RE.match(raw_cue)
            if speaker_match:
                speaker = speaker_match.group(1).strip()
                text = speaker_match.group(2).strip()

        text = re.sub(r"<[^>]+>", "", text).strip()
        if text:
            if end <= start:
                end = round(start + _estimate_duration(text), 2)
            segments.append(ParsedSegment(speaker_name=speaker, start_time=start, end_time=end, text=text))

    if not segments:
        raise TranscriptParseError("No valid WebVTT cues found in the uploaded .vtt file.")
    return ParsedTranscriptResult(segments=segments)


def parse_txt(content: str) -> ParsedTranscriptResult:
    """Parse plain text or pasted transcripts with optional [MM:SS] / [HH:MM:SS] timestamps."""
    lines = [ln.strip() for ln in content.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    non_empty = [ln for ln in lines if ln]
    if not non_empty:
        raise TranscriptParseError("Transcript text cannot be empty.")

    raw_entries: list[tuple[Optional[float], str, str]] = []
    current_speaker = "Speaker 1"

    for line in non_empty:
        ts_speaker = _TXT_TIMESTAMP_SPEAKER_RE.match(line)
        if ts_speaker:
            ts = _to_seconds(ts_speaker.group(1), ts_speaker.group(2), ts_speaker.group(3))
            speaker = ts_speaker.group(4).strip()
            text = ts_speaker.group(5).strip()
            current_speaker = speaker
            raw_entries.append((ts, speaker, text))
            continue

        ts_only = _TXT_TIMESTAMP_ONLY_RE.match(line)
        if ts_only:
            ts = _to_seconds(ts_only.group(1), ts_only.group(2), ts_only.group(3))
            text = ts_only.group(4).strip()
            raw_entries.append((ts, current_speaker, text))
            continue

        speaker_only = _TXT_SPEAKER_ONLY_RE.match(line)
        if speaker_only:
            speaker = speaker_only.group(1).strip()
            text = speaker_only.group(2).strip()
            current_speaker = speaker
            raw_entries.append((None, speaker, text))
            continue

        if raw_entries:
            prev_ts, prev_speaker, prev_text = raw_entries[-1]
            raw_entries[-1] = (prev_ts, prev_speaker, f"{prev_text} {line}")
        else:
            raw_entries.append((None, current_speaker, line))

    segments: list[ParsedSegment] = []
    cursor_time = 0.0
    for idx, (ts, speaker, text) in enumerate(raw_entries):
        cleaned_text = text.strip()
        if not cleaned_text:
            continue
        start = round(ts, 2) if ts is not None else round(cursor_time, 2)
        if start < cursor_time and ts is None:
            start = round(cursor_time, 2)

        est_dur = _estimate_duration(cleaned_text)
        next_ts = raw_entries[idx + 1][0] if idx + 1 < len(raw_entries) else None
        if next_ts is not None and next_ts > start:
            end = round(next_ts, 2)
        else:
            end = round(start + est_dur, 2)

        segments.append(ParsedSegment(speaker_name=speaker, start_time=start, end_time=end, text=cleaned_text))
        cursor_time = end

    if not segments:
        raise TranscriptParseError("Could not extract any transcript segments from the provided text.")
    return ParsedTranscriptResult(segments=_finalize_end_times(segments))


def parse_json_transcript(content: str) -> ParsedTranscriptResult:
    """Parse JSON transcript as either a top-level array or wrapped {title, participants, segments}."""
    try:
        payload: Any = json.loads(content)
    except json.JSONDecodeError as exc:
        raise TranscriptParseError(f"Invalid JSON transcript: {exc.msg}") from exc

    title: Optional[str] = None
    date_str: Optional[str] = None
    participants: list[str] = []

    if isinstance(payload, list):
        raw_items = payload
    elif isinstance(payload, dict):
        if "segments" not in payload or not isinstance(payload["segments"], list):
            raise TranscriptParseError(
                "JSON object must contain a 'segments' array of {speaker, start_time, text} objects."
            )
        raw_items = payload["segments"]
        if isinstance(payload.get("title"), str) and payload["title"].strip():
            title = payload["title"].strip()
        if isinstance(payload.get("date"), str) and payload["date"].strip():
            date_str = payload["date"].strip()
        if isinstance(payload.get("participants"), list):
            for p in payload["participants"]:
                if isinstance(p, str) and p.strip():
                    participants.append(p.strip())
                elif isinstance(p, dict) and isinstance(p.get("name"), str) and p["name"].strip():
                    participants.append(p["name"].strip())
    else:
        raise TranscriptParseError("JSON transcript must be a segment array or an object containing 'segments'.")

    try:
        validated = [TranscriptSegmentInput.model_validate(item) for item in raw_items]
    except ValidationError as exc:
        raise TranscriptParseError(f"Malformed segment in JSON transcript: {exc.errors()[0]['msg']}") from exc

    return ParsedTranscriptResult(
        segments=normalize_segment_inputs(validated),
        title=title,
        date=date_str,
        participants=participants,
    )


def parse_transcript_file(filename: str, raw_bytes: bytes) -> ParsedTranscriptResult:
    """Dispatch uploaded file parsing by extension (.txt, .vtt, .json)."""
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise TranscriptParseError("Uploaded transcript file must be UTF-8 encoded text.") from exc

    lower_name = filename.lower().strip()
    if lower_name.endswith(".json"):
        return parse_json_transcript(text)
    if lower_name.endswith(".vtt"):
        return parse_vtt(text)
    if lower_name.endswith(".txt"):
        return parse_txt(text)

    raise TranscriptParseError("Unsupported file type. Please upload a .txt, .vtt, or .json transcript file.")
