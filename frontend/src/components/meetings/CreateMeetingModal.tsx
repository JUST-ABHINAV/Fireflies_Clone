"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  ListPlus,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError, meetingsApi } from "@/lib/api";
import type { ManualSegmentInput } from "@/types/meeting";

interface CreateMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type InputTab = "upload" | "paste" | "manual";

interface ManualRow {
  speaker_name: string;
  start_time: string;
  text: string;
}

export function CreateMeetingModal({ isOpen, onClose }: CreateMeetingModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<InputTab>("upload");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [participantsText, setParticipantsText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawTranscript, setRawTranscript] = useState("");
  const [manualRows, setManualRows] = useState<ManualRow[]>([
    { speaker_name: "Alex Rivera", start_time: "0", text: "" },
    { speaker_name: "Maya Lin", start_time: "8", text: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setTitle("");
    setDate("");
    setParticipantsText("");
    setSelectedFile(null);
    setRawTranscript("");
    setManualRows([
      { speaker_name: "Alex Rivera", start_time: "0", text: "" },
      { speaker_name: "Maya Lin", start_time: "8", text: "" },
    ]);
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleFileChange = (file: File | null) => {
    setSelectedFile(file);
    setErrorMsg(null);
    if (file && !title.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      setTitle(baseName);
    }
  };

  const parseParticipantsList = (): string[] =>
    participantsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const addManualRow = () => {
    const last = manualRows[manualRows.length - 1];
    const nextStart = last ? (Number(last.start_time) || 0) + 8 : 0;
    setManualRows((prev) => [
      ...prev,
      { speaker_name: "", start_time: String(nextStart), text: "" },
    ]);
  };

  const removeManualRow = (index: number) => {
    setManualRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateManualRow = (index: number, field: keyof ManualRow, value: string) => {
    setManualRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setErrorMsg("Please enter a meeting title.");
      return;
    }

    const participants = parseParticipantsList();
    const isoDate = date ? new Date(date).toISOString() : undefined;

    setSubmitting(true);
    try {
      let created;

      if (tab === "upload") {
        if (!selectedFile) {
          setErrorMsg("Please choose a .txt, .vtt, or .json transcript file.");
          setSubmitting(false);
          return;
        }
        const formData = new FormData();
        formData.append("title", cleanedTitle);
        formData.append("file", selectedFile);
        if (isoDate) formData.append("date", isoDate);
        if (participants.length > 0) {
          formData.append("participants", JSON.stringify(participants));
        }
        created = await meetingsApi.createUpload(formData);
      } else if (tab === "paste") {
        if (!rawTranscript.trim()) {
          setErrorMsg("Please paste transcript text before creating the meeting.");
          setSubmitting(false);
          return;
        }
        created = await meetingsApi.createJson({
          title: cleanedTitle,
          date: isoDate,
          participants: participants.length > 0 ? participants : undefined,
          raw_transcript: rawTranscript.trim(),
        });
      } else {
        const segments: ManualSegmentInput[] = [];
        for (let i = 0; i < manualRows.length; i += 1) {
          const row = manualRows[i];
          if (!row.text.trim()) continue;
          const speaker = row.speaker_name.trim() || "Speaker 1";
          const start = Number(row.start_time);
          if (Number.isNaN(start) || start < 0) {
            setErrorMsg(`Row ${i + 1}: start time must be a non-negative number (seconds).`);
            setSubmitting(false);
            return;
          }
          segments.push({
            speaker_name: speaker,
            start_time: start,
            text: row.text.trim(),
          });
        }
        if (segments.length === 0) {
          setErrorMsg("Add at least one transcript turn with text.");
          setSubmitting(false);
          return;
        }
        created = await meetingsApi.createJson({
          title: cleanedTitle,
          date: isoDate,
          participants: participants.length > 0 ? participants : undefined,
          segments,
        });
      }

      toast.success(`Created "${created.title}" with AI summary & action items`);
      window.dispatchEvent(new Event("fireflies:meetings-changed"));
      resetForm();
      onClose();
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to create meeting. Please verify the backend is running.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-meeting-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--ff-border)] px-6 py-4">
          <div>
            <h2
              id="create-meeting-title"
              className="text-base font-semibold text-[var(--ff-text)]"
            >
              Create or Upload Meeting
            </h2>
            <p className="text-xs text-[var(--ff-text-secondary)]">
              Import a transcript file, paste notes, or enter speaker turns manually.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* Input Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-canvas)] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("upload");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                tab === "upload"
                  ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                  : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              }`}
            >
              <UploadCloud className="h-4 w-4" />
              Upload File
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("paste");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                tab === "paste"
                  ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                  : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              }`}
            >
              <FileText className="h-4 w-4" />
              Paste Transcript
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("manual");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                tab === "manual"
                  ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                  : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              }`}
            >
              <ListPlus className="h-4 w-4" />
              Manual Entry
            </button>
          </div>

          {/* Metadata fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
                Meeting Title <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekly Engineering Architecture Sync"
                className="mt-1.5 w-full rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3.5 py-2 text-sm text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
                Date &amp; Time{" "}
                <span className="font-normal text-[var(--ff-text-muted)]">(optional)</span>
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3.5 py-2 text-sm text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
                Participants{" "}
                <span className="font-normal text-[var(--ff-text-muted)]">
                  (comma-separated)
                </span>
              </label>
              <input
                type="text"
                value={participantsText}
                onChange={(e) => setParticipantsText(e.target.value)}
                placeholder="Auto-detected if left blank"
                className="mt-1.5 w-full rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3.5 py-2 text-sm text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* Tab Body */}
          {tab === "upload" && (
            <div>
              <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
                Transcript File (.txt, .vtt, .json)
              </label>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-6 py-8 text-center transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-accent-soft)]">
                <UploadCloud className="h-8 w-8 text-[#A78BFA]" />
                <p className="mt-2 text-sm font-medium text-[var(--ff-text)]">
                  {selectedFile
                    ? selectedFile.name
                    : "Click to select a transcript file"}
                </p>
                <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                  Supports WebVTT (.vtt), plain text (.txt), or structured JSON (.json)
                </p>
                <input
                  type="file"
                  accept=".txt,.vtt,.json"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          )}

          {tab === "paste" && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[var(--ff-text-secondary)]">
                  Paste Raw Transcript
                </label>
                <span className="text-[11px] text-[var(--ff-text-muted)]">
                  Supports [MM:SS] Speaker: text or Speaker: text
                </span>
              </div>
              <textarea
                rows={7}
                value={rawTranscript}
                onChange={(e) => setRawTranscript(e.target.value)}
                placeholder={`[00:00] Alex Rivera: Let's review the sprint goals for this week.\n[00:12] Maya Lin: I will finalize the API docs by Thursday afternoon.\n[00:25] Alex Rivera: Great, let's schedule a quick QA review on Friday.`}
                className="mt-1.5 w-full rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
            </div>
          )}

          {tab === "manual" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--ff-text-secondary)]">
                  Transcript Turns
                </label>
                <button
                  type="button"
                  onClick={addManualRow}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--ff-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--ff-accent-soft-text)] hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Turn
                </button>
              </div>
              <div className="space-y-2.5">
                {manualRows.map((row, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-12 items-start gap-2 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-input-bg)] p-2.5"
                  >
                    <input
                      type="text"
                      value={row.speaker_name}
                      onChange={(e) =>
                        updateManualRow(index, "speaker_name", e.target.value)
                      }
                      placeholder="Speaker"
                      className="col-span-4 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={row.start_time}
                      onChange={(e) =>
                        updateManualRow(index, "start_time", e.target.value)
                      }
                      placeholder="Sec"
                      title="Start time in seconds"
                      className="col-span-2 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={row.text}
                      onChange={(e) => updateManualRow(index, "text", e.target.value)}
                      placeholder="What did they say?"
                      className="col-span-5 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={manualRows.length <= 1}
                      onClick={() => removeManualRow(index)}
                      className="col-span-1 flex h-7 items-center justify-center rounded-lg text-[var(--ff-text-muted)] hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30"
                      aria-label="Remove turn"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--ff-border)] pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-xl border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-4 py-2 text-sm font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Processing Transcript..." : "Create Meeting"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
