"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Copy,
  GripVertical,
  Plus,
  Smile,
  Sparkles,
  Star,
  Video,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { ActionItemsList } from "@/components/detail/ActionItemsList";
import { formatTimestamp } from "@/lib/utils";
import type { ActionItem, Participant, Summary } from "@/types/meeting";

interface SummaryPanelProps {
  meetingId: string;
  title: string;
  date: string;
  summary: Summary | null;
  actionItems: ActionItem[];
  participants: Participant[];
  currentTime: number;
  showVideoCard: boolean;
  onSeek: (seconds: number) => void;
  onActionItemsChange: (nextItems: ActionItem[]) => void;
  onOpenFeedback: (initialStars: number) => void;
  onAskFredFollowUp: (prompt: string) => void;
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
}

const LANGUAGES = [
  "English (India)",
  "English (US)",
  "English (UK)",
] as const;

function formatDetailHeaderDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const datePart = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
  return `${datePart} · ${timePart}`;
}

export function SummaryPanel({
  meetingId,
  title,
  date,
  summary,
  actionItems,
  participants,
  currentTime,
  showVideoCard,
  onSeek,
  onActionItemsChange,
  onOpenFeedback,
  onAskFredFollowUp,
  onOpenComingSoon,
}: SummaryPanelProps) {
  const [centerTab, setCenterTab] = useState<"notes" | "skills">("notes");
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>("English (India)");
  const [langOpen, setLangOpen] = useState(false);
  const [hoverStar, setHoverStar] = useState(0);

  const hostName = participants[0]?.name || "Alex Rivera";

  const chapterBullets = useMemo(() => {
    const chapters = summary?.outline_chapters ?? [];
    const points = summary?.key_points ?? [];

    return chapters.map((ch, idx) => {
      const sentences = ch.summary
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const matchedPoint = points[idx];
      const bullets =
        matchedPoint && !sentences.includes(matchedPoint)
          ? [...sentences, matchedPoint]
          : sentences;
      return {
        ...ch,
        bullets,
      };
    });
  }, [summary]);

  const handleCopyNotes = () => {
    const lines: string[] = [title, ""];
    if (summary?.overview) {
      lines.push(summary.overview, "");
    }
    for (const ch of chapterBullets) {
      lines.push(`${ch.title} (${formatTimestamp(ch.timestamp)})`);
      for (const b of ch.bullets) {
        lines.push(`  • ${b}`);
      }
      lines.push("");
    }
    navigator.clipboard
      ?.writeText(lines.join("\n").trim())
      .then(() => toast.success("Notes copied to clipboard"))
      .catch(() => toast.error("Could not copy notes"));
  };

  return (
    <div className="mx-auto w-full max-w-[740px] px-5 py-5 pb-36 sm:px-8">
      {/* Top Segmented Pill: Notes | AI Skills · 0 */}
      <div className="mb-5 flex items-center">
        <div className="inline-flex rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-0.5">
          <button
            type="button"
            onClick={() => setCenterTab("notes")}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              centerTab === "notes"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            Notes
          </button>
          <button
            type="button"
            onClick={() => setCenterTab("skills")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
              centerTab === "skills"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            <span>AI Skills</span>
            <span className="rounded bg-[var(--ff-badge-bg)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--ff-text-muted)]">
              0
            </span>
          </button>
        </div>
      </div>

      {/* Toggleable Video Placeholder Card */}
      {showVideoCard && (
        <div className="mb-6 rounded-xl border border-[var(--ff-composer-border)] bg-[var(--ff-composer-bg)] p-5 transition-all">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[#A78BFA]">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--ff-text)]">
                  Capture meeting videos
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                  Upgrade to capture videos to follow every moment in your
                  meetings.
                </p>
              </div>
            </div>

            <Link
              href="/upgrade"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              Unlock Video
            </Link>
          </div>
        </div>
      )}

      {centerTab === "skills" ? (
        <div className="rounded-xl border border-dashed border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-6 py-14 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ff-accent-soft)] text-[#A78BFA]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-[var(--ff-text)]">
            No AI Skills run on this meeting yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--ff-text-secondary)]">
            Run specialized prompt apps for MEDDIC sales qualification,
            engineering retrospectives, or executive briefs.
          </p>
          <button
            type="button"
            onClick={() =>
              onOpenComingSoon({
                title: "AI Apps & Custom Skills",
                badgeText: "Coming Soon",
                description:
                  "Run one-click AI prompt skills directly against any meeting transcript.",
              })
            }
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Browse AI Skills
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Meeting Header */}
          <header className="border-b border-[var(--ff-border-row)] pb-5">
            <h1 className="text-[22px] font-semibold leading-snug tracking-tight text-[var(--ff-text)]">
              {title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-[var(--ff-text-secondary)]">
              <span className="font-medium text-[var(--ff-text)] underline decoration-[var(--ff-text-muted)] underline-offset-4">
                {hostName}
              </span>
              <span className="text-[var(--ff-text-muted)]">·</span>
              <span>{formatDetailHeaderDate(date)}</span>
              <span className="text-[var(--ff-text-muted)]">·</span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen((p) => !p)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[12px] text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <span>{language}</span>
                  <ChevronDown className="h-3 w-3" />
                </button>

                {langOpen && (
                  <div className="absolute left-0 z-20 mt-1 w-36 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1 shadow-xl">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setLanguage(lang);
                          setLangOpen(false);
                          toast.info(`Transcript language: ${lang}`);
                        }}
                        className={`block w-full rounded px-2.5 py-1 text-left text-xs ${
                          language === lang
                            ? "bg-[var(--ff-accent-soft)] font-semibold text-[var(--ff-accent-soft-text)]"
                            : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)]"
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* :: Notes Section */}
          <section className="space-y-4 border-b border-[var(--ff-border-row)] pb-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <GripVertical
                  className="h-4 w-4 text-[var(--ff-text-muted)]"
                  aria-hidden="true"
                />
                <h2 className="text-[15px] font-semibold text-[var(--ff-text)]">
                  Notes
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCopyNotes}
                title="Copy Notes"
                aria-label="Copy Notes"
                className="rounded-md p-1.5 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>

            {summary?.overview && (
              <p className="pl-5 text-[13.5px] leading-relaxed text-[var(--ff-text-secondary)]">
                {summary.overview}
              </p>
            )}

            {chapterBullets.length > 0 ? (
              <div className="space-y-4 pl-5">
                {chapterBullets.map((chapter, idx) => {
                  const isNearChapter =
                    currentTime >= chapter.timestamp &&
                    (idx === chapterBullets.length - 1 ||
                      currentTime < chapterBullets[idx + 1].timestamp);

                  return (
                    <div
                      key={`${chapter.title}-${idx}`}
                      className={`rounded-lg transition ${
                        isNearChapter ? "bg-[var(--ff-accent-soft)]/35 px-2.5 py-2 -mx-2.5" : ""
                      }`}
                    >
                      <h3 className="text-[13.5px] font-semibold text-[var(--ff-text)]">
                        <span>{chapter.title}</span>
                        <button
                          type="button"
                          onClick={() => onSeek(chapter.timestamp)}
                          className="ml-1.5 font-mono text-[12px] font-medium text-[#A78BFA] hover:underline"
                          title={`Jump audio to ${formatTimestamp(chapter.timestamp)}`}
                        >
                          ({formatTimestamp(chapter.timestamp)})
                        </button>
                      </h3>

                      {chapter.bullets.length > 0 && (
                        <ul className="mt-1.5 space-y-1.5 pl-1">
                          {chapter.bullets.map((bullet, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[var(--ff-text-secondary)]"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full border border-[var(--ff-text-muted)]"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              summary &&
              summary.key_points.length > 0 && (
                <ul className="space-y-1.5 pl-6">
                  {summary.key_points.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[var(--ff-text-secondary)]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full border border-[var(--ff-text-muted)]"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )
            )}
          </section>

          {/* :: Action Items Section */}
          <ActionItemsList
            meetingId={meetingId}
            items={actionItems}
            participants={participants}
            currentTime={currentTime}
            onSeek={onSeek}
            onItemsChange={onActionItemsChange}
          />

          {/* Summary Rating Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ff-text)]">
              <Smile className="h-4 w-4 text-[var(--ff-text-secondary)]" />
              <span>Did you like the summary?</span>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverStar(star)}
                  onMouseLeave={() => setHoverStar(0)}
                  onClick={() => onOpenFeedback(star)}
                  aria-label={`Rate summary ${star} stars`}
                  className="rounded p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-4 w-4 transition ${
                      star <= hoverStar
                        ? "fill-amber-400 text-amber-400"
                        : "text-[var(--ff-text-muted)] hover:text-amber-400"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Continue From This Meeting */}
          <section className="space-y-3 pt-1">
            <h3 className="text-xs font-semibold text-[var(--ff-text)]">
              Continue from this meeting...
            </h3>
            {summary?.overview && (
              <p className="line-clamp-3 text-[12.5px] leading-relaxed text-[var(--ff-text-secondary)]">
                {summary.overview}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  onAskFredFollowUp("Analyze Attendee Contributions")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                <span>Attendee Contributions</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskFredFollowUp("Evaluate Meeting Effectiveness")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5 text-sky-400" />
                <span>Meeting Effectiveness</span>
              </button>

              <button
                type="button"
                onClick={() => onAskFredFollowUp("Summarize Key Takeaways")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5 text-pink-400" />
                <span>Key Takeaways</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
