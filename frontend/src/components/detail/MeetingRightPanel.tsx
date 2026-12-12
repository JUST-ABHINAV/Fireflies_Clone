"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import { ArrowUp, Bot, Sparkles } from "lucide-react";
import { TranscriptPanel } from "@/components/detail/TranscriptPanel";
import { formatTimestamp } from "@/lib/utils";
import type { MeetingDetail } from "@/types/meeting";

export interface MeetingRightPanelHandle {
  askFollowUp: (promptText: string) => void;
}

interface MeetingRightPanelProps {
  meeting: MeetingDetail;
  currentTime: number;
  selectedSpeaker: string | null;
  transcriptSearch: string;
  onTranscriptSearchChange: (q: string) => void;
  onClearSpeaker: () => void;
  onSeek: (seconds: number) => void;
}

interface LocalFredReply {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations?: Array<{
    speaker: string;
    timestamp: number;
    snippet: string;
  }>;
}

export const MeetingRightPanel = forwardRef<
  MeetingRightPanelHandle,
  MeetingRightPanelProps
>(function MeetingRightPanel(
  {
    meeting,
    currentTime,
    selectedSpeaker,
    transcriptSearch,
    onTranscriptSearchChange,
    onClearSpeaker,
    onSeek,
  },
  ref
) {
  // Default active tab on page load MUST be Transcript
  const [activeTab, setActiveTab] = useState<"askfred" | "transcript">(
    "transcript"
  );
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<LocalFredReply[]>([]);

  const suggestedQuestions = useMemo(() => {
    const shortTitle =
      meeting.title.length > 36
        ? `${meeting.title.slice(0, 34).trim()}…`
        : meeting.title;
    const ch1 = meeting.summary?.outline_chapters?.[0]?.title;
    const ch2 = meeting.summary?.outline_chapters?.[1]?.title;

    return [
      `What were the key takeaways from ${shortTitle}?`,
      ch1
        ? `What was decided about ${ch1}?`
        : "Who owns the top follow-up tasks?",
      ch2
        ? `Summarize the discussion on ${ch2}`
        : `List all ${meeting.action_items.length} action items and assignees`,
    ];
  }, [meeting.title, meeting.summary, meeting.action_items.length]);

  const answerQuestionLocally = useCallback(
    (query: string) => {
      const cleaned = query.trim();
      if (!cleaned) return;

      const lowerQuery = cleaned.toLowerCase();

      if (lowerQuery.includes("attendee contributions")) {
        const counts = new Map<string, number>();
        for (const seg of meeting.transcript_segments) {
          counts.set(seg.speaker_name, (counts.get(seg.speaker_name) ?? 0) + 1);
        }
        const breakdown = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, turns]) => `${name} (${turns} turns)`)
          .join(", ");
        const firstBySpeaker = Array.from(counts.keys())
          .slice(0, 3)
          .map((sp) =>
            meeting.transcript_segments.find((s) => s.speaker_name === sp)
          )
          .filter((s): s is NonNullable<typeof s> => Boolean(s));

        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: cleaned },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            text: breakdown
              ? `Speaker participation breakdown: ${breakdown}.`
              : "No speaker turns found in this meeting.",
            citations: firstBySpeaker.map((seg) => ({
              speaker: seg.speaker_name,
              timestamp: seg.start_time,
              snippet: seg.text,
            })),
          },
        ]);
        return;
      }

      if (lowerQuery.includes("meeting effectiveness")) {
        const speakerCount = new Set(
          meeting.transcript_segments.map((s) => s.speaker_name)
        ).size;
        const chapterCount = meeting.summary?.outline_chapters.length ?? 0;
        const openTasks = meeting.action_items.filter(
          (i) => !i.is_completed
        ).length;
        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: cleaned },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            text: `Effectiveness snapshot: ${speakerCount} active speakers contributed across ${chapterCount} structured topics, producing ${meeting.action_items.length} action items (${openTasks} open).`,
          },
        ]);
        return;
      }

      if (lowerQuery.includes("key takeaways")) {
        const points = meeting.summary?.key_points ?? [];
        const replyText =
          points.length > 0
            ? `Top takeaways from "${meeting.title}": ${points.slice(0, 3).join(" · ")}`
            : meeting.summary?.overview ||
              "Review the Notes panel for structured chapter summaries.";
        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: cleaned },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            text: replyText,
          },
        ]);
        return;
      }

      const words = lowerQuery
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(
          (w) =>
            w.length > 2 &&
            ![
              "what",
              "were",
              "the",
              "from",
              "about",
              "this",
              "with",
              "that",
              "list",
            ].includes(w)
        );

      const scoredSegments = meeting.transcript_segments
        .map((seg) => {
          const lower = seg.text.toLowerCase();
          const score = words.reduce(
            (acc, word) => (lower.includes(word) ? acc + 1 : acc),
            0
          );
          return { seg, score };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      let replyText = "";
      if (
        lowerQuery.includes("action item") ||
        lowerQuery.includes("task")
      ) {
        replyText =
          meeting.action_items.length > 0
            ? `There are ${meeting.action_items.length} tracked action items: ${meeting.action_items
                .slice(0, 3)
                .map((a) => `${a.text}${a.assignee ? ` (${a.assignee})` : ""}`)
                .join("; ")}.`
            : "No action items are currently tracked for this meeting.";
      } else if (scoredSegments.length > 0) {
        replyText = `Here are the most relevant moments from "${meeting.title}":`;
      } else if (meeting.summary?.overview) {
        replyText = meeting.summary.overview;
      } else {
        replyText =
          "I scanned the transcript and notes. Click any suggested question above or search specific keywords in the Transcript tab.";
      }

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-u`, role: "user", text: cleaned },
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          text: replyText,
          citations: scoredSegments.map(({ seg }) => ({
            speaker: seg.speaker_name,
            timestamp: seg.start_time,
            snippet: seg.text,
          })),
        },
      ]);
    },
    [meeting]
  );

  useImperativeHandle(
    ref,
    () => ({
      askFollowUp(promptText: string) {
        setActiveTab("askfred");
        answerQuestionLocally(promptText);
      },
    }),
    [answerQuestionLocally]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) return;
    setPrompt("");
    answerQuestionLocally(cleaned);
  };

  return (
    <aside className="flex h-full w-full flex-col bg-[var(--ff-detail-sidebar)] lg:w-[376px] lg:shrink-0 lg:border-l lg:border-[var(--ff-border-row)] xl:w-[392px]">
      {/* Top Tab Bar: AskFred | Transcript */}
      <div className="flex h-11 shrink-0 items-center gap-6 border-b border-[var(--ff-border-row)] px-4">
        <button
          type="button"
          onClick={() => setActiveTab("askfred")}
          className={`relative flex h-full items-center gap-1.5 text-xs font-medium transition ${
            activeTab === "askfred"
              ? "text-[var(--ff-text)]"
              : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span>AskFred</span>
          {activeTab === "askfred" && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#7C3AED]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("transcript")}
          className={`relative flex h-full items-center gap-1.5 text-xs font-medium transition ${
            activeTab === "transcript"
              ? "text-[var(--ff-text)]"
              : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          }`}
        >
          <span>Transcript</span>
          <span className="rounded bg-[var(--ff-badge-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ff-text-muted)]">
            {meeting.transcript_segments.length}
          </span>
          {activeTab === "transcript" && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#7C3AED]" />
          )}
        </button>
      </div>

      {/* Tab Body */}
      {activeTab === "transcript" ? (
        <TranscriptPanel
          segments={meeting.transcript_segments}
          participants={meeting.participants}
          currentTime={currentTime}
          durationSeconds={meeting.duration_seconds}
          selectedSpeaker={selectedSpeaker}
          searchQuery={transcriptSearch}
          onSearchQueryChange={onTranscriptSearchChange}
          onClearSpeaker={onClearSpeaker}
          onSeek={onSeek}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col justify-between">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ff-accent-soft)] text-[#A78BFA]">
                <Bot className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-semibold text-[var(--ff-text)]">
                Ask anything
              </span>
            </div>

            {/* 3 Dynamic Suggested Questions */}
            <div className="flex flex-col items-start gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => answerQuestionLocally(q)}
                  className="w-fit max-w-full rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-left text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Conversation Replies */}
            {messages.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3 text-xs ${
                      msg.role === "user"
                        ? "ml-6 border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[var(--ff-text)]"
                        : "border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] text-[var(--ff-text-secondary)]"
                    }`}
                  >
                    <p className="leading-relaxed">{msg.text}</p>

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        {msg.citations.map((c, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onSeek(c.timestamp)}
                            className="block w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-canvas)] p-2 text-left transition hover:border-[var(--ff-accent-soft-border)]"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[var(--ff-text)]">
                                {c.speaker}
                              </span>
                              <span className="font-mono font-medium text-[#A78BFA]">
                                {formatTimestamp(c.timestamp)}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] text-[var(--ff-text-secondary)]">
                              {c.snippet}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Pinned AskFred Composer */}
          <div className="shrink-0 p-3 pt-2">
            <form
              onSubmit={handleSubmit}
              className="rounded-lg border border-[var(--ff-composer-border)] bg-[var(--ff-composer-bg)] p-2.5 focus-within:border-[var(--ff-accent)]"
            >
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Ask anything. Type / to run AI Skills"
                aria-label="Ask Fred about this meeting"
                className="w-full resize-none bg-transparent text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:outline-none"
              />
              <div className="mt-1 flex justify-end">
                <button
                  type="submit"
                  disabled={!prompt.trim()}
                  aria-label="Send question"
                  className="flex h-6 w-6 items-center justify-center rounded-md bg-[#7C3AED] text-white transition hover:bg-[#6D28D9] disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
});
