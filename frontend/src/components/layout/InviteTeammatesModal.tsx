"use client";

import { useState } from "react";
import { Check, Copy, Mail, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

interface InviteTeammatesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const INVITE_URL = "https://app.fireflies.ai/invite/alex-rivera";

export function InviteTeammatesModal({
  isOpen,
  onClose,
}: InviteTeammatesModalProps) {
  const [emails, setEmails] = useState("");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(INVITE_URL).catch(() => {});
    setCopied(true);
    toast.success("Invite link copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const list = emails
      .split(/[,\t\n\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (list.length === 0) {
      toast.error("Enter at least one teammate email address.");
      return;
    }

    toast.success(
      `Invitation sent to ${list.length} ${list.length === 1 ? "teammate" : "teammates"}`
    );
    setEmails("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Invite your teammates"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ff-accent-soft)] text-[#A78BFA]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--ff-text)]">
                Invite your teammates
              </h2>
              <p className="text-[11px] text-[var(--ff-text-secondary)]">
                Collaborate on meeting notes, channels, and action items.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite modal"
            className="rounded-lg p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSend} className="mt-5 space-y-4">
          {/* Invite Link Copy Row */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
              Invite Link
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-1.5 pl-3">
              <span className="min-w-0 flex-1 truncate text-xs text-[var(--ff-text-secondary)]">
                {INVITE_URL}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Emails Input */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--ff-text-secondary)]">
              <Mail className="h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
              Emails separated by comma or tab
            </label>
            <textarea
              rows={3}
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              placeholder="maya@company.com, jordan@company.com"
              className="w-full resize-none rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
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
              className="rounded-lg bg-[#7C3AED] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
            >
              Send Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
