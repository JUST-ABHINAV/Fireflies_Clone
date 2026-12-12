"""Generate compact, valid mono WAV files for offline HTML5 audio playback and sync."""

import math
import struct
import wave
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
AUDIO_DIR = BACKEND_DIR / "static" / "audio"

SEEDED_AUDIO_PREFIX = "seed_"


def generate_meeting_audio(filename: str, duration_seconds: int) -> str:
    """Create a lightweight 8kHz 8-bit mono WAV file of exact duration if not already present.

    Returns the public URL path mounted by FastAPI StaticFiles (`/static/audio/<filename>`).
    """
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = Path(filename).name
    target_path = AUDIO_DIR / safe_name

    clamped_duration = max(5, min(int(duration_seconds), 3600))
    sample_rate = 8000
    total_frames = clamped_duration * sample_rate

    if not target_path.exists():
        # Build a 1-second gentle ambient cadence cycle (8000 bytes) and repeat it.
        # 8-bit unsigned PCM centers at 128; subtle low amplitude avoids harshness.
        cycle_samples = bytearray(sample_rate)
        for i in range(sample_rate):
            t = i / sample_rate
            # Soft warm harmonic blend with slow breathing envelope
            envelope = 0.5 + 0.5 * math.sin(2.0 * math.pi * 1.0 * t)
            tone = (
                0.55 * math.sin(2.0 * math.pi * 220.0 * t)
                + 0.30 * math.sin(2.0 * math.pi * 330.0 * t)
                + 0.15 * math.sin(2.0 * math.pi * 440.0 * t)
            )
            sample_val = int(128 + round(tone * envelope * 10.0))
            cycle_samples[i] = max(0, min(255, sample_val))

        cycle_bytes = bytes(cycle_samples)
        with wave.open(str(target_path), "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(1)
            wav_file.setframerate(sample_rate)
            full_seconds, remainder = divmod(total_frames, sample_rate)
            if full_seconds > 0:
                wav_file.writeframes(cycle_bytes * full_seconds)
            if remainder > 0:
                wav_file.writeframes(cycle_bytes[:remainder])

    return f"/static/audio/{safe_name}"


def delete_generated_audio(audio_url: str | None) -> None:
    """Delete a non-seeded user-generated audio file when its meeting is deleted."""
    if not audio_url or not audio_url.startswith("/static/audio/"):
        return
    filename = Path(audio_url).name
    if filename.startswith(SEEDED_AUDIO_PREFIX):
        return
    target = AUDIO_DIR / filename
    if target.exists() and target.is_file():
        target.unlink(missing_ok=True)
