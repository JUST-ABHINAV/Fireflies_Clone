"""Deterministic offline AI-style summary, chapter, and action-item generator."""

import re
from dataclasses import dataclass

from app.services.transcript_parser import ParsedSegment

_KEY_SIGNAL_WORDS = (
    "decide",
    "decision",
    "agree",
    "launch",
    "deadline",
    "priority",
    "metric",
    "goal",
    "target",
    "budget",
    "timeline",
    "risk",
    "blocker",
    "release",
    "customer",
    "ship",
    "milestone",
    "approved",
    "plan",
)

_ACTION_PATTERNS = (
    re.compile(r"\b(?:i'll|i will|we'll|we will|let's|need to|should|must|going to)\b", re.IGNORECASE),
    re.compile(r"\b(?:action item|follow up|follow-up|todo|send|share|prepare|update|schedule|review|create|draft|finalize|deploy)\b", re.IGNORECASE),
    re.compile(r"\b(?:by friday|by monday|by tuesday|by wednesday|by thursday|next week|tomorrow|end of day|eod)\b", re.IGNORECASE),
)

_STOP_WORDS = {
    "the", "and", "for", "that", "this", "with", "from", "have", "will", "about",
    "your", "just", "they", "what", "when", "where", "there", "been", "into",
    "more", "some", "also", "very", "like", "yeah", "okay", "sure", "right",
    "think", "going", "need", "make", "want", "well", "good", "great", "here",
}


@dataclass
class GeneratedActionItem:
    """Extracted follow-up task before database insertion."""

    text: str
    assignee: str | None
    timestamp: float | None


@dataclass
class GeneratedNotes:
    """Deterministic meeting summary, chapters, and extracted action items."""

    overview: str
    key_points: list[str]
    outline_chapters: list[dict[str, object]]
    action_items: list[GeneratedActionItem]


def _extract_top_keywords(segments: list[ParsedSegment], limit: int = 4) -> list[str]:
    """Extract frequent meaningful nouns/keywords from transcript text."""
    freq: dict[str, int] = {}
    for seg in segments:
        for raw_word in re.findall(r"[A-Za-z][A-Za-z0-9-]{3,}", seg.text):
            word = raw_word.lower()
            if word in _STOP_WORDS:
                continue
            freq[word] = freq.get(word, 0) + 1
    ranked = sorted(freq.items(), key=lambda pair: (-pair[1], pair[0]))
    return [word.capitalize() for word, _ in ranked[:limit]]


def _format_duration_label(duration_seconds: int) -> str:
    """Format duration cleanly for executive summary prose."""
    mins, secs = divmod(max(0, duration_seconds), 60)
    if mins == 0:
        return f"{secs}s"
    return f"{mins}m {secs:02d}s"


def generate_meeting_notes(
    title: str,
    segments: list[ParsedSegment],
    duration_seconds: int,
) -> GeneratedNotes:
    """Produce a realistic deterministic summary, key points, chapters, and action items."""
    speakers = list(dict.fromkeys(seg.speaker_name for seg in segments if seg.speaker_name))
    speaker_text = ", ".join(speakers[:4])
    if len(speakers) > 4:
        speaker_text += f", and {len(speakers) - 4} more"

    keywords = _extract_top_keywords(segments, limit=4)
    topic_phrase = ", ".join(keywords[:3]) if keywords else "project alignment and next steps"

    first_sentence = segments[0].text.split(".")[0].strip() if segments else ""
    last_sentence = segments[-1].text.split(".")[0].strip() if len(segments) > 1 else ""

    overview_parts = [
        f"In '{title}' ({_format_duration_label(duration_seconds)}), {speaker_text or 'the team'} reviewed {topic_phrase}."
    ]
    if first_sentence:
        overview_parts.append(f"The session opened with {segments[0].speaker_name} noting: \"{first_sentence}.\"")
    if last_sentence:
        overview_parts.append(f"Discussion wrapped up with alignment around next steps: \"{last_sentence}.\"")
    overview = " ".join(overview_parts)

    # Score segments for key points
    scored: list[tuple[int, int, ParsedSegment]] = []
    for idx, seg in enumerate(segments):
        lower = seg.text.lower()
        score = sum(2 for kw in _KEY_SIGNAL_WORDS if kw in lower)
        if len(seg.text.split()) >= 10:
            score += 1
        scored.append((score, -idx, seg))

    scored.sort(key=lambda item: (-item[0], -item[1]))
    key_points: list[str] = []
    seen_texts: set[str] = set()
    for _, _, seg in scored:
        snippet = seg.text.strip()
        if len(snippet) > 165:
            snippet = snippet[:162].rstrip() + "..."
        point = f"{seg.speaker_name}: {snippet}"
        if point not in seen_texts:
            seen_texts.add(point)
            key_points.append(point)
        if len(key_points) >= 4:
            break

    # Build 3-4 chronological chapters by partitioning segments
    chapter_count = min(4, max(1, len(segments) // 3 or 1))
    chunk_size = max(1, (len(segments) + chapter_count - 1) // chapter_count)
    outline_chapters: list[dict[str, object]] = []
    for c_idx in range(chapter_count):
        chunk = segments[c_idx * chunk_size : (c_idx + 1) * chunk_size]
        if not chunk:
            continue
        chunk_keywords = _extract_top_keywords(chunk, limit=2)
        chapter_title = (
            " & ".join(chunk_keywords)
            if chunk_keywords
            else f"Part {c_idx + 1}: Discussion"
        )
        lead_text = chunk[0].text.strip()
        if len(lead_text) > 130:
            lead_text = lead_text[:127].rstrip() + "..."
        outline_chapters.append(
            {
                "title": chapter_title,
                "timestamp": round(chunk[0].start_time, 2),
                "summary": f"{chunk[0].speaker_name} led discussion covering {lead_text}",
            }
        )

    # Extract action items from segments containing action cues
    extracted_items: list[GeneratedActionItem] = []
    seen_actions: set[str] = set()
    for seg in segments:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", seg.text) if s.strip()]
        for sentence in sentences:
            if any(pat.search(sentence) for pat in _ACTION_PATTERNS):
                clean = sentence.rstrip(".")
                if len(clean) < 15:
                    continue
                if len(clean) > 180:
                    clean = clean[:177].rstrip() + "..."
                lower_key = clean.lower()
                if lower_key in seen_actions:
                    continue
                seen_actions.add(lower_key)

                # Attribute to mentioned speaker if found, else current speaker
                assignee = seg.speaker_name
                for candidate in speakers:
                    first_name = candidate.split()[0]
                    if first_name.lower() != seg.speaker_name.split()[0].lower() and re.search(
                        rf"\b{re.escape(first_name)}\b", clean, re.IGNORECASE
                    ):
                        assignee = candidate
                        break

                extracted_items.append(
                    GeneratedActionItem(
                        text=clean,
                        assignee=assignee,
                        timestamp=round(seg.start_time, 2),
                    )
                )
                if len(extracted_items) >= 4:
                    break
        if len(extracted_items) >= 4:
            break

    if not extracted_items:
        default_assignee = speakers[0] if speakers else "Alex Rivera"
        extracted_items.append(
            GeneratedActionItem(
                text=f"Share follow-up notes and owners from '{title}'",
                assignee=default_assignee,
                timestamp=round(segments[0].start_time, 2) if segments else 0.0,
            )
        )

    return GeneratedNotes(
        overview=overview,
        key_points=key_points,
        outline_chapters=outline_chapters,
        action_items=extracted_items,
    )
