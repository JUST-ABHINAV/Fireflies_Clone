"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { ApiError, meetingsApi } from "@/lib/api";

interface DeleteMeetingModalProps {
  meeting: { id: string; title: string } | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteMeetingModal({
  meeting,
  onClose,
  onDeleted,
}: DeleteMeetingModalProps) {
  const [deleting, setDeleting] = useState(false);

  if (!meeting) return null;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await meetingsApi.remove(meeting.id);
      toast.success(`Deleted "${meeting.title}"`);
      onDeleted(meeting.id);
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Failed to delete meeting.";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={() => !deleting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-meeting-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-meeting-title"
                className="text-base font-semibold text-[var(--ff-text)]"
              >
                Delete Meeting?
              </h2>
              <p className="text-xs text-[var(--ff-text-secondary)]">
                This action cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !deleting && onClose()}
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[var(--ff-text-secondary)]">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-[var(--ff-text)]">
            &ldquo;{meeting.title}&rdquo;
          </span>
          ? Its transcript segments, AI summary, and action items will also be deleted.
        </p>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-4 py-2 text-sm font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete Meeting
          </button>
        </div>
      </div>
    </div>
  );
}
