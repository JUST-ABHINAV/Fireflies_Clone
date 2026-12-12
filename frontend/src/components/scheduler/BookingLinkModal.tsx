"use client";

import { useState } from "react";
import {
  Bell,
  Blocks,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FormInput,
  Phone,
  Settings2,
  Sliders,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

export interface BookingLinkConfig {
  pageTitle: string;
  meetingTitle: string;
  description: string;
  durationMins: number;
  timeZone: string;
  meetOver: "Google Meet" | "Zoom" | "Phone" | "Custom";
}

interface BookingLinkModalProps {
  isOpen: boolean;
  initialConfig: BookingLinkConfig;
  onClose: () => void;
  onSave: (next: BookingLinkConfig) => void;
}

type ModalTab =
  | "basics"
  | "availability"
  | "limits"
  | "rules"
  | "integrations"
  | "form"
  | "notifications"
  | "confirmation"
  | "ai";

const SIDEBAR_TABS: Array<{
  id: ModalTab;
  label: string;
  icon: typeof Settings2;
}> = [
  { id: "basics", label: "Basics", icon: Settings2 },
  { id: "availability", label: "Availability", icon: Clock },
  { id: "limits", label: "Booking limits", icon: Sliders },
  { id: "rules", label: "Custom rules", icon: CheckCircle2 },
  { id: "integrations", label: "Integrations", icon: Blocks },
  { id: "form", label: "Booking form", icon: FormInput },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "confirmation", label: "Confirmation Page", icon: FileCheck2 },
  { id: "ai", label: "AI agent", icon: Bot },
];

const MEET_OVER_OPTIONS: Array<{
  id: BookingLinkConfig["meetOver"];
  label: string;
}> = [
  { id: "Google Meet", label: "Google Meet" },
  { id: "Zoom", label: "Zoom" },
  { id: "Phone", label: "Phone" },
  { id: "Custom", label: "Custom" },
];

export function BookingLinkModal({
  isOpen,
  initialConfig,
  onClose,
  onSave,
}: BookingLinkModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("basics");
  const [form, setForm] = useState<BookingLinkConfig>(initialConfig);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      pageTitle: form.pageTitle.trim() || "Meet with Alex",
      meetingTitle: form.meetingTitle.trim() || "30 Min Chat with Alex Rivera",
    });
    toast.success("Booking link settings saved");
    onClose();
  };

  const handlePreview = () => {
    const slug =
      form.pageTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "meet-with-alex";
    const url = `https://fireflies.ai/@alex-rivera/${slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast.info(`Preview link copied: fireflies.ai/@alex-rivera/${slug}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Booking Link Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[min(640px,90vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)] shadow-2xl md:flex-row"
      >
        {/* Left Modal Sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between border-b border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)] p-3 md:w-[220px] md:border-b-0 md:border-r">
          <div>
            <div className="mb-3 flex items-center justify-between px-2">
              <span className="text-xs font-semibold text-[var(--ff-text)]">
                Link Settings
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded p-1 text-[var(--ff-text-muted)] hover:text-[var(--ff-text)] md:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex gap-1 overflow-x-auto md:flex-col md:space-y-0.5">
              {SIDEBAR_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                        : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={handlePreview}
            className="mt-3 hidden w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3 py-2 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] md:inline-flex"
          >
            <span>Preview Link</span>
            <ExternalLink className="h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
          </button>
        </aside>

        {/* Right Modal Panel */}
        <form
          onSubmit={handleSave}
          className="flex min-h-0 flex-1 flex-col bg-[var(--ff-detail-canvas)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--ff-border-row)] px-6 py-3.5">
            <h2 className="text-sm font-semibold text-[var(--ff-text)]">
              {SIDEBAR_TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking link settings"
              className="hidden rounded-lg p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)] md:inline-flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            {activeTab === "basics" ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
                    Page title
                  </label>
                  <input
                    type="text"
                    value={form.pageTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, pageTitle: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
                    Meeting title
                  </label>
                  <input
                    type="text"
                    value={form.meetingTitle}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        meetingTitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Share agenda details or prep notes for invitees..."
                    className="w-full resize-none rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
                      Calendar
                    </label>
                    <div className="flex items-center justify-between rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-3 py-2 text-xs text-[var(--ff-text)]">
                      <span className="inline-flex items-center gap-2 truncate">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--ff-text-muted)]" />
                        <span className="truncate">alex.rivera@company.com</span>
                      </span>
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ff-text-secondary)]">
                      Time zone
                    </label>
                    <select
                      value={form.timeZone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, timeZone: e.target.value }))
                      }
                      aria-label="Time zone"
                      className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-2 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                    >
                      <option value="America/Los_Angeles (PST)">
                        America/Los_Angeles (PST)
                      </option>
                      <option value="America/New_York (EST)">
                        America/New_York (EST)
                      </option>
                      <option value="Europe/London (GMT)">
                        Europe/London (GMT)
                      </option>
                      <option value="Asia/Kolkata (IST)">
                        Asia/Kolkata (IST)
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-[var(--ff-text-secondary)]">
                    Meet over
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {MEET_OVER_OPTIONS.map((opt) => {
                      const selected = form.meetOver === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, meetOver: opt.id }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            selected
                              ? "border-[#7C3AED] bg-[var(--ff-accent-soft)] text-[var(--ff-accent-soft-text)]"
                              : "border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
                          }`}
                        >
                          {opt.id === "Phone" ? (
                            <Phone className="h-3.5 w-3.5" />
                          ) : (
                            <Video className="h-3.5 w-3.5" />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                  <p className="text-xs font-semibold text-[var(--ff-text)]">
                    {SIDEBAR_TABS.find((t) => t.id === activeTab)?.label}{" "}
                    Configuration
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                    Default workspace rules are active for{" "}
                    <span className="font-medium text-[var(--ff-text)]">
                      {form.pageTitle}
                    </span>
                    . Changes here are mocked in this offline demo.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-3">
                    <span className="text-[11px] font-medium text-[var(--ff-text-muted)]">
                      Default Window
                    </span>
                    <p className="mt-1 text-xs font-semibold text-[var(--ff-text)]">
                      Mon – Fri · 9:00 AM – 5:00 PM
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-3">
                    <span className="text-[11px] font-medium text-[var(--ff-text-muted)]">
                      Fred AI Notetaker
                    </span>
                    <p className="mt-1 text-xs font-semibold text-emerald-400">
                      Auto-join enabled
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--ff-border-row)] px-6 py-3.5">
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:underline md:hidden"
            >
              Preview Link
              <ExternalLink className="h-3 w-3" />
            </button>
            <div className="ml-auto flex items-center gap-2">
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
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
