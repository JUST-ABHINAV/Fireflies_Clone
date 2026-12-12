"use client";

import { BookOpen, ListChecks, PlayCircle, Sparkles } from "lucide-react";
import { ActionItemsList } from "@/components/detail/ActionItemsList";
import { formatTimestamp } from "@/lib/utils";
import type { ActionItem, Participant, Summary } from "@/types/meeting";

interface SummaryPanelProps {
  meetingId: string;
  summary: Summary | null;
  actionItems: ActionItem[];
  participants: Participant[];
  currentTime: number;
  onSeek: (seconds: number) => void;
  onActionItemsChange: (nextItems: ActionItem[]) => void;
}

export function SummaryPanel({
  meetingId,
  summary,
  actionItems,
  participants,
  currentTime,
  onSeek,
  onActionItemsChange,
}: SummaryPanelProps) {
  return (
    <div className="space-y-4">
      {/* AI Executive Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">AI Summary</h3>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {summary?.overview || "No summary generated for this meeting."}
        </p>

        {summary && summary.key_points.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <ListChecks className="h-3.5 w-3.5 text-indigo-500" />
              Key Points
            </h4>
            <ul className="mt-2.5 space-y-2">
              {summary.key_points.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Action Items Checklist */}
      <ActionItemsList
        meetingId={meetingId}
        items={actionItems}
        participants={participants}
        currentTime={currentTime}
        onSeek={onSeek}
        onItemsChange={onActionItemsChange}
      />

      {/* Key Topics / Outline Chapters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <BookOpen className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            Key Topics &amp; Chapters
          </h3>
        </div>

        {!summary || summary.outline_chapters.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No chapters available.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {summary.outline_chapters.map((chapter, idx) => {
              const isNearChapter =
                currentTime >= chapter.timestamp &&
                (idx === summary.outline_chapters.length - 1 ||
                  currentTime < summary.outline_chapters[idx + 1].timestamp);

              return (
                <button
                  key={`${chapter.title}-${idx}`}
                  type="button"
                  onClick={() => onSeek(chapter.timestamp)}
                  className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                    isNearChapter
                      ? "border-indigo-200 bg-indigo-50/70"
                      : "border-slate-100 bg-slate-50/60 hover:border-indigo-200 hover:bg-indigo-50/40"
                  }`}
                >
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 font-mono text-[11px] font-semibold text-indigo-700 shadow-2xs ring-1 ring-indigo-100 group-hover:bg-indigo-600 group-hover:text-white">
                    <PlayCircle className="h-3 w-3" />
                    {formatTimestamp(chapter.timestamp)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">
                      {chapter.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {chapter.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
