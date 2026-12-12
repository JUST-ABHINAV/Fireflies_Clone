"use client";

import { useRouter } from "next/navigation";
import { AudioLines, Pencil, Trash2 } from "lucide-react";
import { getInitials } from "@/lib/utils";
import type { MeetingListItem } from "@/types/meeting";

interface MeetingCardProps {
  meeting: MeetingListItem;
  onEdit: (meeting: MeetingListItem) => void;
  onDelete: (meeting: MeetingListItem) => void;
}

function formatCompactMeta(
  isoDate: string,
  durationSeconds: number,
  hostName: string
): string {
  const parsed = new Date(isoDate);
  const datePart = Number.isNaN(parsed.getTime())
    ? isoDate
    : new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }).format(parsed);
  const timePart = Number.isNaN(parsed.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(parsed);
  const mins = Math.max(1, Math.round(durationSeconds / 60));
  return [datePart, timePart, `${mins} min`, hostName]
    .filter(Boolean)
    .join(" · ");
}

export function MeetingCard({ meeting, onEdit, onDelete }: MeetingCardProps) {
  const router = useRouter();
  const hostName = meeting.participants[0]?.name || "Alex Rivera";
  const visibleParticipants = meeting.participants.slice(0, 4);
  const extraCount = Math.max(
    0,
    meeting.participants.length - visibleParticipants.length
  );

  const navigateToMeeting = () => {
    router.push(`/meetings/${meeting.id}`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={navigateToMeeting}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigateToMeeting();
        }
      }}
      className="group flex min-h-[68px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-4 py-3 transition hover:bg-[var(--ff-row-hover)] focus:outline-none focus:ring-1 focus:ring-[var(--ff-accent)]"
    >
      {/* Left + Middle: Small Rounded-Md Purple Waveform Badge + Semibold Title + Single Metadata Line */}
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[#A78BFA]">
          <AudioLines className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-semibold leading-snug text-[var(--ff-text)]">
            {meeting.title}
          </h3>
          <p className="mt-1 truncate text-[12px] text-[var(--ff-text-secondary)]">
            {formatCompactMeta(
              meeting.date,
              meeting.duration_seconds,
              hostName
            )}
          </p>
        </div>
      </div>

      {/* Right: Muted Participant Initial Badges + Hover-Revealed Edit / Delete */}
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="hidden items-center -space-x-1.5 sm:flex">
          {visibleParticipants.map((p) => (
            <span
              key={p.id}
              title={p.name}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--ff-row-bg)] bg-[var(--ff-badge-bg)] text-[10px] font-medium text-[var(--ff-text-secondary)]"
            >
              {getInitials(p.name)}
            </span>
          ))}
          {extraCount > 0 && (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--ff-row-bg)] bg-[var(--ff-surface-2)] text-[10px] font-medium text-[var(--ff-text-muted)]">
              +{extraCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(meeting);
            }}
            className="rounded-md p-1.5 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            title="Edit meeting title & participants"
            aria-label={`Edit ${meeting.title}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(meeting);
            }}
            className="rounded-md p-1.5 text-[var(--ff-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-400"
            title="Delete meeting"
            aria-label={`Delete ${meeting.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
