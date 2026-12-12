/**
 * Shared formatting and UI helpers for the Fireflies.ai Clone frontend.
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export function resolveAudioUrl(audioUrl: string | null): string | null {
  if (!audioUrl) return null;
  if (audioUrl.startsWith("http://") || audioUrl.startsWith("https://")) {
    return audioUrl;
  }
  const normalized = audioUrl.startsWith("/") ? audioUrl : `/${audioUrl}`;
  return `${API_BASE_URL}${normalized}`;
}

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${secs}s`;
}

export function formatMeetingDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_PALETTE = [
  "#6366F1",
  "#7C3AED",
  "#EC4899",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#14B8A6",
];

export function pickAvatarColor(name: string): string {
  const cleaned = name.trim().toLowerCase();
  if (!cleaned) return AVATAR_PALETTE[0];
  let checksum = 0;
  for (let i = 0; i < cleaned.length; i += 1) {
    checksum += (i + 1) * cleaned.charCodeAt(i);
  }
  return AVATAR_PALETTE[checksum % AVATAR_PALETTE.length];
}

export function getSpeakerBadgeStyle(hexColor: string): {
  backgroundColor: string;
  color: string;
  borderColor: string;
} {
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(hexColor) ? hexColor : "#6366F1";
  const displayColor =
    validHex.toUpperCase() === "#7C3AED" ? "#A78BFA" : validHex;
  return {
    backgroundColor: `${validHex}22`,
    color: displayColor,
    borderColor: `${validHex}45`,
  };
}
