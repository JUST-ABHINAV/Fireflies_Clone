"use client";

import Link from "next/link";
import {
  AudioLines,
  Calendar,
  CheckSquare,
  Clock,
  MessageSquareText,
  Pencil,
  Trash2,
} from "lucide-react";
import { formatDuration, formatMeetingDate, getInitials } from "@/lib/utils";
import type { MeetingListItem } from "@/types/meeting";

interface MeetingCardProps {
  meeting: MeetingListItem;
  onEdit: (meeting: MeetingListItem) => void;
  onDelete: (meeting: MeetingListItem) => void;
}

export function MeetingCard({ meeting, onEdit, onDelete }: MeetingCardProps) {
  const visibleParticipants = meeting.participants.slice(0, 4);
  const extraCount = Math.max(0, meeting.participants.length - visibleParticipants.length);

  return (
    <div className="group relative rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs transition hover:border-indigo-200 hover:shadow-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <Link
            href={`/meetings/${meeting.id}`}
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition group-hover:bg-indigo-600 group-hover:text-white"
            aria-label={`Open ${meeting.title}`}
          >
            <AudioLines className="h-5 w-5" />
          </Link>

          <div className="min-w-0 flex-1">
            <Link
              href={`/meetings/${meeting.id}`}
              className="block truncate text-base font-semibold text-slate-900 transition hover:text-indigo-600"
            >
              {meeting.title}
            </Link>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatMeetingDate(meeting.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatDuration(meeting.duration_seconds)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText className="h-3.5 w-3.5 text-slate-400" />
                {meeting.segment_count} segments
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600">
                <CheckSquare className="h-3.5 w-3.5" />
                {meeting.completed_action_item_count}/{meeting.action_item_count} tasks
              </span>
            </div>

            {meeting.overview_preview && (
              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                {meeting.overview_preview}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="flex -space-x-1.5">
                {visibleParticipants.map((p) => (
                  <span
                    key={p.id}
                    title={p.name}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white shadow-2xs"
                    style={{ backgroundColor: p.avatar_color }}
                  >
                    {getInitials(p.name)}
                  </span>
                ))}
                {extraCount > 0 && (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-semibold text-slate-700">
                    +{extraCount}
                  </span>
                )}
              </div>
              <span className="truncate text-xs text-slate-500">
                {meeting.participants.map((p) => p.name).join(", ")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-start">
          <Link
            href={`/meetings/${meeting.id}`}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            Open Notepad
          </Link>
          <button
            type="button"
            onClick={() => onEdit(meeting)}
            className="rounded-xl border border-slate-200 p-1.5 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            title="Edit meeting title & participants"
            aria-label={`Edit ${meeting.title}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(meeting)}
            className="rounded-xl border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            title="Delete meeting"
            aria-label={`Delete ${meeting.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
