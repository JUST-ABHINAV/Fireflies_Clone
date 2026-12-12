"use client";

import { useState } from "react";
import { Star, X } from "lucide-react";
import { toast } from "sonner";

interface FeedbackModalProps {
  isOpen: boolean;
  initialRating: number;
  onClose: () => void;
}

export function FeedbackModal({
  isOpen,
  initialRating,
  onClose,
}: FeedbackModalProps) {
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedback, setFeedback] = useState("");

  if (!isOpen) return null;

  const activeStars = hoverRating || rating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Thanks for your feedback!");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Love the New Notepad?"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--ff-text)]">
              Love the New Notepad?
            </h2>
            <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
              Your feedback matters! Help us make Fireflies even better for you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="rounded-lg p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* 5-Star Rating Box with Violet Outline */}
          <div className="flex items-center justify-center gap-2 rounded-lg border border-[#7C3AED]/70 bg-[var(--ff-detail-surface)] px-4 py-3.5">
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= activeStars;
              return (
                <button
                  key={value}
                  type="button"
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5 stars`}
                  className="rounded p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-6 w-6 transition ${
                      filled
                        ? "fill-amber-400 text-amber-400"
                        : "text-[var(--ff-text-muted)]"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
              Feedback <span className="text-[var(--ff-text-muted)]">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us what worked well or what we can improve..."
              className="w-full resize-none rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#7C3AED] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
            >
              Share
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
