"use client";

import { useMemo, useState } from "react";
import {
  ArrowUp,
  BarChart2,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  CircleDot,
  HelpCircle,
  MessageSquare,
  Scissors,
  Search,
  Smile,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatTimestamp, pickAvatarColor } from "@/lib/utils";
import type { ActionItem, Participant, TranscriptSegment } from "@/types/meeting";

export type DetailToolTab = "search" | "clip" | "comments";

interface SessionComment {
  id: string;
  author: string;
  role: "notetaker" | "user";
  timestamp: number;
  text: string;
}

interface DetailToolDrawerProps {
  segments: TranscriptSegment[];
  participants: Participant[];
  actionItems: ActionItem[];
  durationSeconds: number;
  currentTime: number;
  activeTool: DetailToolTab;
  drawerOpen: boolean;
  mobileDrawerOpen: boolean;
  selectedSpeaker: string | null;
  onSelectTool: (tool: DetailToolTab) => void;
  onCloseMobileDrawer: () => void;
  onSelectSpeaker: (speaker: string | null) => void;
  onSeek: (seconds: number) => void;
  onFilterTranscriptQuery?: (query: string) => void;
  onOpenFeedback: () => void;
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
}

interface SpeakerStat {
  name: string;
  initial: string;
  color: string;
  wpm: number;
  talkPercent: number;
}

function MiniProgressRing({
  percent,
  color,
}: {
  percent: number;
  color: string;
}) {
  const radius = 6.5;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      className="-rotate-90 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke="var(--ff-track-empty)"
        strokeWidth="2.2"
      />
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function DetailToolDrawer({
  segments,
  participants,
  actionItems,
  durationSeconds,
  currentTime,
  activeTool,
  drawerOpen,
  mobileDrawerOpen,
  selectedSpeaker,
  onSelectTool,
  onCloseMobileDrawer,
  onSelectSpeaker,
  onSeek,
  onFilterTranscriptQuery,
  onOpenFeedback,
  onOpenComingSoon,
}: DetailToolDrawerProps) {
  const [commentFilter, setCommentFilter] = useState<"all" | "user" | "notetaker">("all");
  const [commentFilterOpen, setCommentFilterOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [comments, setComments] = useState<SessionComment[]>([
    {
      id: "sys-0",
      author: "Fireflies Notetaker",
      role: "notetaker",
      timestamp: 0,
      text: "Joined the meeting and generated speaker-diarized transcript, chapters, and action items.",
    },
  ]);

  const speakerStats: SpeakerStat[] = useMemo(() => {
    const colorMap = new Map<string, string>();
    for (const p of participants) {
      colorMap.set(p.name.trim().toLowerCase(), p.avatar_color);
    }

    const statsMap = new Map<
      string,
      { name: string; words: number; seconds: number }
    >();

    for (const seg of segments) {
      const key = seg.speaker_name.trim().toLowerCase();
      const words = seg.text.trim().split(/\s+/).filter(Boolean).length;
      const segDur = Math.max(1, seg.end_time - seg.start_time);
      const existing = statsMap.get(key);
      if (existing) {
        existing.words += words;
        existing.seconds += segDur;
      } else {
        statsMap.set(key, {
          name: seg.speaker_name,
          words,
          seconds: segDur,
        });
      }
    }

    const entries = Array.from(statsMap.values());
    const totalSeconds =
      entries.reduce((acc, item) => acc + item.seconds, 0) ||
      Math.max(1, durationSeconds);

    return entries
      .map((entry) => {
        const talkPercent = Math.max(
          1,
          Math.round((entry.seconds / totalSeconds) * 100)
        );
        const wpm = Math.max(
          60,
          Math.min(240, Math.round((entry.words / Math.max(1, entry.seconds)) * 60))
        );
        const color =
          colorMap.get(entry.name.trim().toLowerCase()) ||
          pickAvatarColor(entry.name);
        return {
          name: entry.name,
          initial: entry.name.trim().charAt(0).toUpperCase() || "S",
          color,
          wpm,
          talkPercent,
        };
      })
      .sort((a, b) => b.talkPercent - a.talkPercent);
  }, [segments, participants, durationSeconds]);

  const aiFilterCounts = useMemo(() => {
    let questions = 0;
    let dateTime = 0;
    let metrics = 0;

    const datePattern =
      /\b(mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|today|tomorrow|next week|q[1-4]|\d{1,2}(:\d{2})?\s?(am|pm))\b/i;
    const metricPattern = /\b\d+(?:\.\d+)?%|\$\d[\d,.]*|\b\d+(?:k|m|b|ms)\b/i;

    for (const seg of segments) {
      if (seg.text.includes("?")) questions += 1;
      if (datePattern.test(seg.text)) dateTime += 1;
      if (metricPattern.test(seg.text)) metrics += 1;
    }

    return {
      questions,
      dateTime,
      metrics,
      tasks: actionItems.length,
    };
  }, [segments, actionItems.length]);

  const sentimentStats = useMemo(() => {
    let posHits = 0;
    let negHits = 0;
    const posWords = /\b(great|good|agree|awesome|approved|ready|clean|fast|love|launch|ship|clear|excited|works)\b/i;
    const negWords = /\b(block|blocker|risk|delay|bug|issue|concern|problem|fail|slow|missed|hard)\b/i;

    for (const seg of segments) {
      if (posWords.test(seg.text)) posHits += 1;
      if (negWords.test(seg.text)) negHits += 1;
    }

    const total = Math.max(1, segments.length);
    const positive = Math.min(82, Math.max(38, Math.round(48 + (posHits / total) * 45)));
    const negative = Math.min(24, Math.max(3, Math.round(4 + (negHits / total) * 25)));
    const neutral = Math.max(10, 100 - positive - negative);

    return { positive, neutral, negative };
  }, [segments]);

  const filteredComments = useMemo(() => {
    if (commentFilter === "all") return comments;
    return comments.filter((c) => c.role === commentFilter);
  }, [comments, commentFilter]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    setComments((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        author: "Alex Rivera",
        role: "user",
        timestamp: currentTime,
        text,
      },
    ]);
    setCommentDraft("");
    toast.success("Comment added");
  };

  const toolRail = (
    <div className="flex h-full w-[44px] shrink-0 flex-col items-center justify-between border-r border-[var(--ff-border-row)] bg-[var(--ff-rail)] py-2.5">
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectTool("search")}
          title="Smart Search"
          aria-label="Smart Search"
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            (drawerOpen || mobileDrawerOpen) && activeTool === "search"
              ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
              : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          }`}
        >
          <Search className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTool("clip")}
          title="Clip"
          aria-label="Clip"
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            (drawerOpen || mobileDrawerOpen) && activeTool === "clip"
              ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
              : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          }`}
        >
          <CircleDot className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTool("comments")}
          title="Comments"
          aria-label="Comments"
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
            (drawerOpen || mobileDrawerOpen) && activeTool === "comments"
              ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
              : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenFeedback}
        title="Love the New Notepad?"
        aria-label="Send Feedback"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
      >
        <Smile className="h-4 w-4" />
      </button>
    </div>
  );

  const drawerContent = (
    <div className="flex h-full w-[260px] shrink-0 flex-col border-r border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)]">
      {activeTool === "search" && (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 py-3.5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[var(--ff-text)]">
              Smart Search
            </h2>
            {selectedSpeaker && (
              <button
                type="button"
                onClick={() => onSelectSpeaker(null)}
                className="text-[11px] font-medium text-[#A78BFA] hover:underline"
              >
                Clear filter
              </button>
            )}
          </div>

          {/* Speakers */}
          <section>
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[var(--ff-text-muted)]">
              <span>Speakers</span>
              <span>WPM · Talk</span>
            </div>

            <div className="space-y-1">
              {speakerStats.map((sp) => {
                const isSelected =
                  selectedSpeaker?.toLowerCase() === sp.name.toLowerCase();
                return (
                  <button
                    key={sp.name}
                    type="button"
                    onClick={() =>
                      onSelectSpeaker(isSelected ? null : sp.name)
                    }
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                      isSelected
                        ? "bg-[var(--ff-accent-soft)] ring-1 ring-[var(--ff-accent-soft-border)]"
                        : "hover:bg-[var(--ff-surface-2)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-[10px] font-semibold text-white"
                        style={{ backgroundColor: sp.color }}
                      >
                        {sp.initial}
                      </span>
                      <span className="truncate text-xs font-medium text-[var(--ff-text)]">
                        {sp.name}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums">
                      <span className="text-[var(--ff-text-muted)]">
                        {sp.wpm}
                      </span>
                      <span className="w-7 text-right font-medium text-[var(--ff-text-secondary)]">
                        {sp.talkPercent}%
                      </span>
                      <MiniProgressRing
                        percent={sp.talkPercent}
                        color={sp.color}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* AI Filters 2x2 Grid */}
          <section>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--ff-text-muted)]">
              AI Filters
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onFilterTranscriptQuery?.("?");
                  toast.info(`Showing ${aiFilterCounts.questions} question turns`);
                }}
                className="flex flex-col gap-1 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-2.5 text-left transition hover:border-[var(--ff-accent-soft-border)]"
              >
                <div className="flex items-center justify-between text-[var(--ff-text-secondary)]">
                  <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
                  <span className="text-xs font-semibold tabular-nums text-[var(--ff-text)]">
                    {aiFilterCounts.questions}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  Questions
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  toast.info(`${aiFilterCounts.dateTime} date & time mentions detected`)
                }
                className="flex flex-col gap-1 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-2.5 text-left transition hover:border-[var(--ff-accent-soft-border)]"
              >
                <div className="flex items-center justify-between text-[var(--ff-text-secondary)]">
                  <CalendarClock className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-xs font-semibold tabular-nums text-[var(--ff-text)]">
                    {aiFilterCounts.dateTime}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  Date &amp; Time
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  toast.info(`${aiFilterCounts.metrics} metric mentions detected`)
                }
                className="flex flex-col gap-1 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-2.5 text-left transition hover:border-[var(--ff-accent-soft-border)]"
              >
                <div className="flex items-center justify-between text-[var(--ff-text-secondary)]">
                  <BarChart2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-xs font-semibold tabular-nums text-[var(--ff-text)]">
                    {aiFilterCounts.metrics}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  Metrics
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("action-items-section");
                  el?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="flex flex-col gap-1 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-2.5 text-left transition hover:border-[var(--ff-accent-soft-border)]"
              >
                <div className="flex items-center justify-between text-[var(--ff-text-secondary)]">
                  <CheckSquare className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span className="text-xs font-semibold tabular-nums text-[var(--ff-text)]">
                    {aiFilterCounts.tasks}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  Tasks
                </span>
              </button>
            </div>
          </section>

          {/* Sentiments */}
          <section>
            <h3 className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--ff-text-muted)]">
              Sentiments
            </h3>
            <div className="space-y-2.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ff-text-secondary)]">Positive</span>
                  <span className="font-medium text-emerald-400">
                    {sentimentStats.positive}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ff-track-empty)]">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${sentimentStats.positive}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ff-text-secondary)]">Neutral</span>
                  <span className="font-medium text-[var(--ff-text-secondary)]">
                    {sentimentStats.neutral}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ff-track-empty)]">
                  <div
                    className="h-full rounded-full bg-zinc-400"
                    style={{ width: `${sentimentStats.neutral}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ff-text-secondary)]">Negative</span>
                  <span className="font-medium text-rose-400">
                    {sentimentStats.negative}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ff-track-empty)]">
                  <div
                    className="h-full rounded-full bg-rose-500"
                    style={{ width: `${sentimentStats.negative}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Topic Trackers */}
          <section>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--ff-text-muted)]">
              Topic Trackers
            </h3>
            <div className="flex flex-col items-center rounded-lg border border-dashed border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3 py-4 text-center">
              <Tag className="h-4 w-4 text-[var(--ff-text-muted)]" />
              <p className="mt-1.5 text-[11px] text-[var(--ff-text-muted)]">
                No topic trackers configured
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "Custom Topic Trackers",
                    description:
                      "Automatically flag pricing objections, competitor mentions, and custom keywords across every call.",
                  })
                }
                className="mt-2 text-[11px] font-medium text-[#A78BFA] hover:underline"
              >
                + Add tracker
              </button>
            </div>
          </section>
        </div>
      )}

      {activeTool === "clip" && (
        <div className="flex min-h-0 flex-1 flex-col p-3.5">
          <h2 className="text-[13px] font-semibold text-[var(--ff-text)]">
            Clip
          </h2>

          <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[#A78BFA]">
              <Scissors className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-xs font-semibold text-[var(--ff-text)]">
              Clip out important moments
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--ff-text-secondary)]">
              Turn key product decisions and customer quotes into shareable
              soundbites.
            </p>

            <div className="mt-4 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "Create Audio/Video Clip",
                    badgeText: "Coming Soon",
                    description:
                      "Select any transcript range to generate a trimmed shareable soundbite link.",
                  })
                }
                className="w-full rounded-lg bg-[#7C3AED] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
              >
                Create Clip
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "AI Highlight Clips",
                    badgeText: "Coming Soon",
                    description:
                      "Let Fred automatically detect and cut the highest-signal moments from this meeting.",
                  })
                }
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--ff-accent-soft-text)] transition hover:opacity-90"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Clip
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTool === "comments" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-[var(--ff-border-row)] px-3.5 py-3">
            <h2 className="text-[13px] font-semibold text-[var(--ff-text)]">
              Comments
            </h2>

            <div className="relative">
              <button
                type="button"
                onClick={() => setCommentFilterOpen((p) => !p)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              >
                <span>
                  {commentFilter === "all"
                    ? "All"
                    : commentFilter === "user"
                      ? "Mine"
                      : "Notetaker"}
                </span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {commentFilterOpen && (
                <div className="absolute right-0 z-20 mt-1 w-28 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1 shadow-xl">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "user", label: "Mine" },
                      { key: "notetaker", label: "Notetaker" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setCommentFilter(opt.key);
                        setCommentFilterOpen(false);
                      }}
                      className={`block w-full rounded px-2 py-1 text-left text-[11px] ${
                        commentFilter === opt.key
                          ? "bg-[var(--ff-accent-soft)] font-semibold text-[var(--ff-accent-soft-text)]"
                          : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {filteredComments.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ff-text)]">
                    {c.author}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSeek(c.timestamp)}
                    className="rounded bg-[var(--ff-accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ff-accent-soft-text)] hover:underline"
                  >
                    {formatTimestamp(c.timestamp)}
                  </button>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--ff-text-secondary)]">
                  {c.text}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddComment}
            className="border-t border-[var(--ff-border-row)] p-3"
          >
            <div className="flex items-center gap-1.5 rounded-lg border border-[var(--ff-composer-border)] bg-[var(--ff-composer-bg)] px-2.5 py-1.5 focus-within:border-[var(--ff-accent)]">
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Comment..."
                aria-label="Add comment"
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim()}
                aria-label="Post comment"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED] text-white transition hover:bg-[#6D28D9] disabled:opacity-40"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Rail + Collapsible Inline Drawer */}
      <div className="hidden h-full shrink-0 lg:flex">
        {toolRail}
        {drawerOpen && drawerContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobileDrawer}
          />
          <div className="relative z-10 flex h-full">
            {toolRail}
            {drawerContent}
            <button
              type="button"
              onClick={onCloseMobileDrawer}
              aria-label="Close tools drawer"
              className="m-2 h-8 w-8 rounded-lg bg-[var(--ff-surface)] p-1.5 text-[var(--ff-text-secondary)] shadow-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
