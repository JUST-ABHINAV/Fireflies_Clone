"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import {
  formatTimestamp,
  getInitials,
  pickAvatarColor,
} from "@/lib/utils";
import type { Participant, TranscriptSegment } from "@/types/meeting";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  participants: Participant[];
  currentTime: number;
  durationSeconds: number;
  selectedSpeaker?: string | null;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onClearSpeaker?: () => void;
  onSeek: (seconds: number) => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);
  const lowerQuery = trimmed.toLowerCase();

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === lowerQuery ? (
          <mark
            key={idx}
            className="rounded bg-amber-300 px-0.5 font-semibold text-slate-950"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

interface SegmentRowProps {
  segment: TranscriptSegment;
  avatarColor: string;
  isActive: boolean;
  isMatchFocused: boolean;
  searchQuery: string;
  onSeek: (seconds: number) => void;
  registerRef: (id: number, el: HTMLButtonElement | null) => void;
}

const SegmentRow = memo(function SegmentRow({
  segment,
  avatarColor,
  isActive,
  isMatchFocused,
  searchQuery,
  onSeek,
  registerRef,
}: SegmentRowProps) {
  return (
    <button
      ref={(el) => registerRef(segment.id, el)}
      type="button"
      onClick={() => onSeek(segment.start_time)}
      className={`group flex w-full items-start gap-2.5 rounded-lg border-l-2 px-3 py-2.5 text-left transition ${
        isActive
          ? "border-l-[#7C3AED] bg-[var(--ff-accent-soft)]"
          : isMatchFocused
            ? "border-l-amber-400 bg-amber-500/10"
            : "border-l-transparent hover:bg-[var(--ff-detail-surface)]"
      }`}
    >
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {getInitials(segment.speaker_name)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-xs font-semibold text-[var(--ff-text)]">
            {segment.speaker_name}
          </span>
          <span
            className={`font-mono text-[11px] font-medium transition ${
              isActive
                ? "text-[#A78BFA]"
                : "text-[var(--ff-text-muted)] group-hover:text-[#A78BFA]"
            }`}
          >
            {formatTimestamp(segment.start_time)}
          </span>
        </div>

        <p className="mt-1 text-[13px] leading-relaxed text-[var(--ff-text-secondary)]">
          <HighlightedText text={segment.text} query={searchQuery} />
        </p>
      </div>
    </button>
  );
});

export function TranscriptPanel({
  segments,
  participants,
  currentTime,
  durationSeconds,
  selectedSpeaker,
  searchQuery: controlledSearch,
  onSearchQueryChange,
  onClearSpeaker,
  onSeek,
}: TranscriptPanelProps) {
  const [internalSearch, setInternalSearch] = useState("");
  const searchQuery =
    controlledSearch !== undefined ? controlledSearch : internalSearch;
  const setSearchQuery = (q: string) => {
    if (onSearchQueryChange) onSearchQueryChange(q);
    else setInternalSearch(q);
  };

  const [matchCursor, setMatchCursor] = useState(0);
  const rowRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const prevActiveIdRef = useRef<number | null>(null);

  const colorBySpeaker = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of participants) {
      map.set(p.name.trim().toLowerCase(), p.avatar_color);
    }
    return map;
  }, [participants]);

  const visibleSegments = useMemo(() => {
    if (!selectedSpeaker) return segments;
    const target = selectedSpeaker.trim().toLowerCase();
    return segments.filter(
      (s) => s.speaker_name.trim().toLowerCase() === target
    );
  }, [segments, selectedSpeaker]);

  const activeSegmentId = useMemo(() => {
    if (visibleSegments.length === 0) return null;
    for (let i = 0; i < visibleSegments.length; i += 1) {
      const seg = visibleSegments[i];
      const isLast = i === visibleSegments.length - 1;
      if (
        currentTime >= seg.start_time &&
        (currentTime < seg.end_time ||
          (isLast &&
            currentTime <= Math.max(durationSeconds, seg.end_time) + 0.5))
      ) {
        return seg.id;
      }
    }
    let fallback: number | null = null;
    for (const seg of visibleSegments) {
      if (seg.start_time <= currentTime) {
        fallback = seg.id;
      }
    }
    return fallback ?? visibleSegments[0].id;
  }, [visibleSegments, currentTime, durationSeconds]);

  useEffect(() => {
    if (activeSegmentId === null || prevActiveIdRef.current === activeSegmentId) {
      return;
    }
    prevActiveIdRef.current = activeSegmentId;
    const node = rowRefs.current.get(activeSegmentId);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeSegmentId]);

  const { matchingSegmentIds, totalOccurrences } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matchingSegmentIds: [] as number[], totalOccurrences: 0 };

    const ids: number[] = [];
    let count = 0;
    const escaped = escapeRegExp(q);
    const matcher = new RegExp(escaped, "gi");

    for (const seg of visibleSegments) {
      const hits = seg.text.match(matcher);
      if (hits && hits.length > 0) {
        ids.push(seg.id);
        count += hits.length;
      }
    }
    return { matchingSegmentIds: ids, totalOccurrences: count };
  }, [visibleSegments, searchQuery]);

  const focusedMatchId =
    matchingSegmentIds.length > 0
      ? matchingSegmentIds[matchCursor % matchingSegmentIds.length]
      : null;

  const jumpToMatch = (direction: 1 | -1) => {
    if (matchingSegmentIds.length === 0) return;
    const nextIdx =
      (matchCursor + direction + matchingSegmentIds.length) %
      matchingSegmentIds.length;
    setMatchCursor(nextIdx);
    const segId = matchingSegmentIds[nextIdx];
    const node = rowRefs.current.get(segId);
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const registerRef = (id: number, el: HTMLButtonElement | null) => {
    if (el) rowRefs.current.set(id, el);
    else rowRefs.current.delete(id);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Sticky Search & Speaker Filter Header */}
      <div className="shrink-0 space-y-2 border-b border-[var(--ff-border-row)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ff-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setMatchCursor(0);
              }}
              placeholder="Search transcript..."
              aria-label="Search within transcript"
              className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] py-1.5 pl-8 pr-7 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setMatchCursor(0);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ff-text-muted)] hover:text-[var(--ff-text)]"
                aria-label="Clear transcript search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchQuery.trim() && (
            <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ff-text-secondary)]">
              <span>{totalOccurrences}</span>
              {matchingSegmentIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => jumpToMatch(-1)}
                    className="rounded p-0.5 hover:bg-[var(--ff-surface-2)]"
                    aria-label="Previous match"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToMatch(1)}
                    className="rounded p-0.5 hover:bg-[var(--ff-surface-2)]"
                    aria-label="Next match"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {selectedSpeaker && (
          <div className="flex items-center justify-between rounded-md border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] px-2.5 py-1 text-[11px] text-[var(--ff-accent-soft-text)]">
            <span>
              Speaker: <strong className="font-semibold">{selectedSpeaker}</strong>
            </span>
            {onClearSpeaker && (
              <button
                type="button"
                onClick={onClearSpeaker}
                className="inline-flex items-center gap-0.5 font-medium hover:underline"
              >
                Clear
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Segments */}
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2.5 py-2.5">
        {visibleSegments.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--ff-text-muted)]">
            No transcript segments match this filter.
          </div>
        ) : (
          visibleSegments.map((seg) => {
            const color =
              colorBySpeaker.get(seg.speaker_name.trim().toLowerCase()) ||
              pickAvatarColor(seg.speaker_name);
            return (
              <SegmentRow
                key={seg.id}
                segment={seg}
                avatarColor={color}
                isActive={seg.id === activeSegmentId}
                isMatchFocused={seg.id === focusedMatchId}
                searchQuery={searchQuery}
                onSeek={onSeek}
                registerRef={registerRef}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
