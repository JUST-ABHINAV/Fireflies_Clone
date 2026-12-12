"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import {
  MediaPlayer,
  type MediaPlayerHandle,
} from "@/components/detail/MediaPlayer";
import { SummaryPanel } from "@/components/detail/SummaryPanel";
import { TranscriptPanel } from "@/components/detail/TranscriptPanel";
import { DeleteMeetingModal } from "@/components/meetings/DeleteMeetingModal";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { ApiError, meetingsApi } from "@/lib/api";
import {
  formatDuration,
  formatMeetingDate,
  formatTimestamp,
  getInitials,
} from "@/lib/utils";
import type { ActionItem, MeetingDetail } from "@/types/meeting";

function buildMarkdownExport(meeting: MeetingDetail): string {
  const lines: string[] = [
    `# ${meeting.title}`,
    "",
    `- **Date:** ${formatMeetingDate(meeting.date)}`,
    `- **Duration:** ${formatDuration(meeting.duration_seconds)}`,
    `- **Participants:** ${meeting.participants.map((p) => p.name).join(", ")}`,
    "",
    "## AI Summary",
    meeting.summary?.overview || "No summary available.",
    "",
  ];

  if (meeting.summary?.key_points.length) {
    lines.push("## Key Points");
    for (const kp of meeting.summary.key_points) {
      lines.push(`- ${kp}`);
    }
    lines.push("");
  }

  if (meeting.summary?.outline_chapters.length) {
    lines.push("## Chapters");
    for (const ch of meeting.summary.outline_chapters) {
      lines.push(`- **[${formatTimestamp(ch.timestamp)}] ${ch.title}**: ${ch.summary}`);
    }
    lines.push("");
  }

  if (meeting.action_items.length) {
    lines.push("## Action Items");
    for (const item of meeting.action_items) {
      const box = item.is_completed ? "[x]" : "[ ]";
      const owner = item.assignee ? ` (${item.assignee})` : "";
      lines.push(`- ${box} ${item.text}${owner}`);
    }
    lines.push("");
  }

  lines.push("## Transcript");
  for (const seg of meeting.transcript_segments) {
    lines.push(
      `[${formatTimestamp(seg.start_time)}] **${seg.speaker_name}**: ${seg.text}`
    );
  }
  return lines.join("\n");
}

function buildTextExport(meeting: MeetingDetail): string {
  const lines: string[] = [
    meeting.title,
    `Date: ${formatMeetingDate(meeting.date)} | Duration: ${formatDuration(meeting.duration_seconds)}`,
    `Participants: ${meeting.participants.map((p) => p.name).join(", ")}`,
    "",
    "--- SUMMARY ---",
    meeting.summary?.overview || "No summary available.",
    "",
    "--- ACTION ITEMS ---",
    ...meeting.action_items.map(
      (i) => `[${i.is_completed ? "DONE" : "TODO"}] ${i.text}${i.assignee ? ` (${i.assignee})` : ""}`
    ),
    "",
    "--- TRANSCRIPT ---",
    ...meeting.transcript_segments.map(
      (s) => `[${formatTimestamp(s.start_time)}] ${s.speaker_name}: ${s.text}`
    ),
  ];
  return lines.join("\n");
}

function triggerClientDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function MeetingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const meetingId = params.id;
  const { openComingSoon } = useWorkspaceModals();

  const playerRef = useRef<MediaPlayerHandle>(null);

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [mobileTab, setMobileTab] = useState<"summary" | "transcript">("summary");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    meetingsApi
      .get(meetingId)
      .then((data) => {
        if (!active) return;
        setMeeting(data);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof ApiError ? err.message : "Failed to load meeting details.";
        setErrorMsg(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [meetingId]);

  const handleSeek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
  }, []);

  const handleActionItemsChange = useCallback((nextItems: ActionItem[]) => {
    setMeeting((prev) => (prev ? { ...prev, action_items: nextItems } : prev));
  }, []);

  const activeSpeaker = useMemo(() => {
    if (!meeting || meeting.transcript_segments.length === 0) return null;
    for (const seg of meeting.transcript_segments) {
      if (currentTime >= seg.start_time && currentTime < seg.end_time) {
        return seg.speaker_name;
      }
    }
    return meeting.transcript_segments[0]?.speaker_name ?? null;
  }, [meeting, currentTime]);

  const handleExport = (format: "md" | "txt") => {
    if (!meeting) return;
    const slug = meeting.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "meeting";
    if (format === "md") {
      triggerClientDownload(
        `${slug}.md`,
        buildMarkdownExport(meeting),
        "text/markdown;charset=utf-8"
      );
      toast.success("Exported meeting notes as Markdown (.md)");
    } else {
      triggerClientDownload(
        `${slug}.txt`,
        buildTextExport(meeting),
        "text/plain;charset=utf-8"
      );
      toast.success("Exported meeting transcript as Text (.txt)");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (errorMsg || !meeting) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-2xl border border-rose-200 bg-white p-8">
          <h1 className="text-lg font-semibold text-slate-900">
            Meeting Not Found
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {errorMsg || "This meeting may have been deleted."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Meetings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-5 sm:px-6">
        {/* Top Metadata & Action Header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Meetings
              </Link>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {meeting.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatMeetingDate(meeting.date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {formatDuration(meeting.duration_seconds)}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {meeting.participants.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-1 pr-2.5 text-[11px] font-medium text-slate-700"
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                        style={{ backgroundColor: p.avatar_color }}
                      >
                        {getInitials(p.name)}
                      </span>
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExport("md")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                title="Download summary & transcript as Markdown"
              >
                <Download className="h-3.5 w-3.5 text-indigo-600" />
                Export .md
              </button>
              <button
                type="button"
                onClick={() => handleExport("txt")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                title="Download transcript as plain text"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                .txt
              </button>
              <button
                type="button"
                onClick={() =>
                  openComingSoon({
                    title: "Team Sharing & Permissions",
                    badgeText: "Coming Soon",
                    description:
                      "Share meeting recaps via public links, Slack channels, or role-based workspace permissions.",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* Mobile View Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("summary")}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === "summary"
                ? "bg-white text-indigo-700 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            AI Summary &amp; Tasks
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("transcript")}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === "transcript"
                ? "bg-white text-indigo-700 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Transcript ({meeting.transcript_segments.length})
          </button>
        </div>

        {/* Fireflies Split-Pane Notepad */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div
            className={`lg:col-span-5 lg:max-h-[calc(100vh-14.5rem)] lg:overflow-y-auto lg:pr-1 ${
              mobileTab === "summary" ? "block" : "hidden lg:block"
            }`}
          >
            <SummaryPanel
              meetingId={meeting.id}
              summary={meeting.summary}
              actionItems={meeting.action_items}
              participants={meeting.participants}
              currentTime={currentTime}
              onSeek={handleSeek}
              onActionItemsChange={handleActionItemsChange}
            />
          </div>

          <div
            className={`lg:col-span-7 ${
              mobileTab === "transcript" ? "block" : "hidden lg:block"
            }`}
          >
            <TranscriptPanel
              segments={meeting.transcript_segments}
              participants={meeting.participants}
              currentTime={currentTime}
              durationSeconds={meeting.duration_seconds}
              onSeek={handleSeek}
            />
          </div>
        </div>
      </div>

      {/* Sticky Bottom Media Player */}
      <MediaPlayer
        key={meeting.id}
        ref={playerRef}
        audioUrl={meeting.audio_url}
        fallbackDuration={meeting.duration_seconds}
        activeSpeaker={activeSpeaker}
        onTimeUpdate={setCurrentTime}
      />

      <EditMeetingModal
        meeting={editOpen ? meeting : null}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => setMeeting(updated)}
      />

      <DeleteMeetingModal
        meeting={deleteOpen ? { id: meeting.id, title: meeting.title } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push("/")}
      />
    </div>
  );
}

export default function MeetingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
          <div className="h-8 w-40 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <MeetingDetailContent />
    </Suspense>
  );
}
