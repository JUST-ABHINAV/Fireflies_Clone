"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MessageSquareText, Search, X } from "lucide-react";
import {
  formatTimestamp,
  getInitials,
  getSpeakerBadgeStyle,
  pickAvatarColor,
} from "@/lib/utils";
import type { Participant, TranscriptSegment } from "@/types/meeting";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  participants: Participant[];
  currentTime: number;
  durationSeconds: number;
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
            className="rounded bg-amber-200 px-0.5 font-medium text-slate-900"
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
  const badgeStyle = getSpeakerBadgeStyle(avatarColor);

  return (
    <button
      ref={(el) => registerRef(segment.id, el)}
      type="button"
      onClick={() => onSeek(segment.start_time)}
      className={`group flex w-full items-start gap-3 rounded-xl border-l-4 px-4 py-3 text-left transition ${
        isActive
          ? "border-l-indigo-600 bg-indigo-50/90 ring-1 ring-indigo-200/80"
          : isMatchFocused
            ? "border-l-amber-400 bg-amber-50/60 ring-1 ring-amber-200"
            : "border-l-transparent bg-white hover:bg-slate-50"
      }`}
    >
      <span
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs"
        style={{ backgroundColor: avatarColor }}
      >
        {getInitials(segment.speaker_name)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold"
            style={badgeStyle}
          >
            {segment.speaker_name}
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition ${
              isActive
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-700"
            }`}
          >
            {formatTimestamp(segment.start_time)}
          </span>
          {isActive && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-600" />
              Active
            </span>
          )}
        </div>

        <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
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
  onSeek,
}: TranscriptPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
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

  // Determine which transcript segment is currently active during audio playback
  const activeSegmentId = useMemo(() => {
    if (segments.length === 0) return null;
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      const isLast = i === segments.length - 1;
      if (
        currentTime >= seg.start_time &&
        (currentTime < seg.end_time || (isLast && currentTime <= Math.max(durationSeconds, seg.end_time) + 0.5))
      ) {
        return seg.id;
      }
    }
    // If paused/seeking in a gap, pick the latest segment whose start_time <= currentTime
    let fallback: number | null = null;
    for (const seg of segments) {
      if (seg.start_time <= currentTime) {
        fallback = seg.id;
      }
    }
    return fallback ?? segments[0].id;
  }, [segments, currentTime, durationSeconds]);

  // Smoothly scroll the active segment into view when playback advances to a new line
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

  // Compute search matches (both total occurrence count and matching segment IDs)
  const { matchingSegmentIds, totalOccurrences } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matchingSegmentIds: [] as number[], totalOccurrences: 0 };

    const ids: number[] = [];
    let count = 0;
    const escaped = escapeRegExp(q);
    const matcher = new RegExp(escaped, "gi");

    for (const seg of segments) {
      const hits = seg.text.match(matcher);
      if (hits && hits.length > 0) {
        ids.push(seg.id);
        count += hits.length;
      }
    }
    return { matchingSegmentIds: ids, totalOccurrences: count };
  }, [segments, searchQuery]);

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
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      {/* Transcript Header & Search Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <MessageSquareText className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Transcript</h3>
            <p className="text-[11px] text-slate-500">
              {segments.length} segments · Click any line to jump audio
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setMatchCursor(0);
              }}
              placeholder="Find in transcript..."
              aria-label="Search within transcript"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setMatchCursor(0);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                aria-label="Clear transcript search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchQuery.trim() && (
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600">
              <span>
                {totalOccurrences}{" "}
                {totalOccurrences === 1 ? "match" : "matches"}
              </span>
              {matchingSegmentIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => jumpToMatch(-1)}
                    className="rounded p-0.5 hover:bg-slate-200"
                    aria-label="Previous match"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToMatch(1)}
                    className="rounded p-0.5 hover:bg-slate-200"
                    aria-label="Next match"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Transcript Segment List */}
      <div className="flex-1 divide-y divide-slate-100 overflow-y-auto p-2.5 lg:max-h-[calc(100vh-17.5rem)]">
        {segments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No transcript segments available for this meeting.
          </div>
        ) : (
          segments.map((seg) => {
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
    </section>
  );
}
