"use client";

import { useState } from "react";
import { Lock, X } from "lucide-react";

interface CreateChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, isPrivate: boolean) => void;
}

export function CreateChannelModal({
  isOpen,
  onClose,
  onCreate,
}: CreateChannelModalProps) {
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name
      .trim()
      .replace(/^#+/, "")
      .trim();
    if (!cleaned) return;
    onCreate(cleaned, isPrivate);
    setName("");
    setIsPrivate(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Channel"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--ff-text)]">
            Create Channel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
              Channel Name
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-xs font-semibold text-[var(--ff-text-muted)]">
                #
              </span>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. product-reviews"
                className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] py-2 pl-7 pr-3 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-[var(--ff-text-secondary)]" />
              <div>
                <p className="text-xs font-medium text-[var(--ff-text)]">
                  Make Private
                </p>
                <p className="text-[11px] text-[var(--ff-text-muted)]">
                  Only invited workspace members can view
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isPrivate}
              aria-label="Make Private"
              onClick={() => setIsPrivate((prev) => !prev)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                isPrivate ? "bg-[#7C3AED]" : "bg-[var(--ff-track-empty)]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  isPrivate ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-lg bg-[#7C3AED] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6D28D9] disabled:opacity-40"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
