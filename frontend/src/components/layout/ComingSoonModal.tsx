"use client";

import { Sparkles, X } from "lucide-react";

interface ComingSoonModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  badgeText?: string;
  onClose: () => void;
}

export function ComingSoonModal({
  isOpen,
  title,
  description,
  badgeText = "Coming Soon",
  onClose,
}: ComingSoonModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="coming-soon-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ff-accent-soft-text)]">
                {badgeText}
              </span>
              <h2
                id="coming-soon-title"
                className="mt-1 text-lg font-semibold text-[var(--ff-text)]"
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--ff-text-secondary)]">
          {description}
        </p>

        <div className="mt-5 rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] p-3.5 text-xs text-[var(--ff-accent-soft-text)]">
          This workspace runs in offline demo mode. Live meeting bots, real-time
          speech-to-text, and external OAuth integrations are preview surfaces.
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#6D28D9]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
