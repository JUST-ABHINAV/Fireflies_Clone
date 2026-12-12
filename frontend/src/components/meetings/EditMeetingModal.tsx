"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ApiError, meetingsApi } from "@/lib/api";
import { pickAvatarColor } from "@/lib/utils";
import type { MeetingDetail, MeetingListItem, Participant } from "@/types/meeting";

interface EditMeetingModalProps {
  meeting: MeetingListItem | MeetingDetail | null;
  onClose: () => void;
  onSaved: (updated: MeetingDetail) => void;
}

interface EditableParticipant {
  name: string;
  email: string;
  avatar_color: string;
}

function EditMeetingModalInner({
  meeting,
  onClose,
  onSaved,
}: {
  meeting: MeetingListItem | MeetingDetail;
  onClose: () => void;
  onSaved: (updated: MeetingDetail) => void;
}) {
  const [title, setTitle] = useState(meeting.title);
  const [participants, setParticipants] = useState<EditableParticipant[]>(() =>
    meeting.participants.map((p: Participant) => ({
      name: p.name,
      email: p.email ?? "",
      avatar_color: p.avatar_color,
    }))
  );
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddParticipant = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (participants.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`"${trimmed}" is already in the participant list.`);
      return;
    }
    setParticipants((prev) => [
      ...prev,
      {
        name: trimmed,
        email: "",
        avatar_color: pickAvatarColor(trimmed),
      },
    ]);
    setNewName("");
    setErrorMsg(null);
  };

  const handleRemoveParticipant = (index: number) => {
    setParticipants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleParticipantNameChange = (index: number, value: string) => {
    setParticipants((prev) =>
      prev.map((p, idx) =>
        idx === index
          ? { ...p, name: value, avatar_color: pickAvatarColor(value) }
          : p
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setErrorMsg("Meeting title cannot be empty.");
      return;
    }

    const validParticipants = participants
      .map((p) => ({
        name: p.name.trim(),
        email: p.email.trim() || null,
        avatar_color: p.avatar_color,
      }))
      .filter((p) => p.name.length > 0);

    if (validParticipants.length === 0) {
      setErrorMsg("At least one participant is required.");
      return;
    }

    setSaving(true);
    try {
      const updated = await meetingsApi.update(meeting.id, {
        title: cleanedTitle,
        participants: validParticipants,
      });
      toast.success("Meeting details updated");
      onSaved(updated);
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Failed to update meeting metadata.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-meeting-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--ff-border)] px-6 py-4">
          <h2
            id="edit-meeting-title"
            className="text-base font-semibold text-[var(--ff-text)]"
          >
            Edit Meeting Metadata
          </h2>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          <div>
            <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
              Meeting Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3.5 py-2 text-sm text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
              Participants
            </label>
            <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
              {participants.map((p, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                    style={{ backgroundColor: p.avatar_color }}
                  />
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) =>
                      handleParticipantNameChange(index, e.target.value)
                    }
                    className="flex-1 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3 py-1.5 text-sm text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={participants.length <= 1}
                    onClick={() => handleRemoveParticipant(index)}
                    className="rounded-lg p-1.5 text-[var(--ff-text-muted)] hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30"
                    aria-label={`Remove ${p.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddParticipant();
                  }
                }}
                placeholder="Add participant name..."
                className="flex-1 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3 py-1.5 text-sm text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddParticipant}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-400">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[var(--ff-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-4 py-2 text-sm font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditMeetingModal({
  meeting,
  onClose,
  onSaved,
}: EditMeetingModalProps) {
  if (!meeting) return null;
  return (
    <EditMeetingModalInner
      key={`${meeting.id}-${meeting.updated_at}`}
      meeting={meeting}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
