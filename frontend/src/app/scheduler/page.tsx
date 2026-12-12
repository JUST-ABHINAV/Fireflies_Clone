"use client";

import { useState } from "react";
import {
  ArrowUp,
  Bot,
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Plus,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  BookingLinkModal,
  type BookingLinkConfig,
} from "@/components/scheduler/BookingLinkModal";

const SCHEDULE_PROMPTS = [
  "Am I double-booked this week?",
  "Only let people book in the mornings",
  "Block my calendar",
] as const;

export default function SchedulerPage() {
  const [linkConfig, setLinkConfig] = useState<BookingLinkConfig>({
    pageTitle: "Meet with Alex",
    meetingTitle: "30 Min Chat with Alex Rivera",
    description:
      "Book a 30-minute sync to review roadmap milestones, product feedback, or architecture questions.",
    durationMins: 30,
    timeZone: "America/Los_Angeles (PST)",
    meetOver: "Google Meet",
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [newLinkMenuOpen, setNewLinkMenuOpen] = useState(false);
  const [fredPrompt, setFredPrompt] = useState("");
  const [fredReplies, setFredReplies] = useState<
    Array<{ id: string; role: "user" | "assistant"; text: string }>
  >([]);

  const bookingUrl = "https://fireflies.ai/@alex-rivera/meet-with-alex";

  const copyBookingUrl = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(bookingUrl).catch(() => {});
    toast.success("Booking link copied to clipboard");
  };

  const handleScheduleAsk = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;

    let reply =
      "Your calendar looks clear this week. Automated calendar rules are mocked in this offline demo.";
    const lower = cleaned.toLowerCase();
    if (lower.includes("double-booked")) {
      reply =
        "No double-bookings detected on alex.rivera@company.com this week. Tuesday 2:00 PM – 4:00 PM is completely open.";
    } else if (lower.includes("morning")) {
      reply =
        "Morning-only booking rules (9:00 AM – 12:00 PM) can be configured under Link Settings → Availability.";
    } else if (lower.includes("block")) {
      reply =
        "Focus block preview ready! Connecting Google Calendar or Outlook lets Fred hold focus time automatically.";
    }

    setFredReplies((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: "user", text: cleaned },
      { id: `${Date.now()}-a`, role: "assistant", text: reply },
    ]);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Main Center Column */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-8">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--ff-text)]">
                Scheduler
              </h1>
              <button
                type="button"
                onClick={() => copyBookingUrl()}
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:underline"
              >
                <span>fireflies.ai/@alex-rivera</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                title="Scheduler settings"
                aria-label="Scheduler settings"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] text-[var(--ff-text-secondary)] transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
              >
                <Settings className="h-4 w-4" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNewLinkMenuOpen((p) => !p)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#6D28D9]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Link</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-90" />
                </button>

                {newLinkMenuOpen && (
                  <div className="absolute right-0 z-20 mt-1.5 w-52 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => {
                        setNewLinkMenuOpen(false);
                        setModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                    >
                      <User className="h-3.5 w-3.5 text-[#A78BFA]" />
                      Individual Booking Link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewLinkMenuOpen(false);
                        toast.info("Round-robin team links are mocked in this demo.");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Team Round-Robin Link
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Booking Links Section */}
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--ff-text-muted)]">
              Booking Links
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModalOpen(true);
                  }
                }}
                className="group cursor-pointer rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-4 transition hover:border-[#7C3AED]/60 hover:bg-[var(--ff-row-hover)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
                    <h3 className="text-sm font-semibold text-[var(--ff-text)]">
                      {linkConfig.pageTitle}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={copyBookingUrl}
                      title="Copy booking link"
                      aria-label="Copy booking link"
                      className="rounded-md p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalOpen(true);
                      }}
                      title="Edit booking link"
                      aria-label="Edit booking link"
                      className="rounded-md p-1 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--ff-text-secondary)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
                  <span>{linkConfig.durationMins} mins · Individual</span>
                </div>
              </div>
            </div>
          </section>

          {/* Upcoming Meetings Section */}
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--ff-text-muted)]">
              Upcoming Meetings
            </h2>

            <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-6 py-10 text-center">
              {/* Subtle Skeleton Bars */}
              <div
                aria-hidden="true"
                className="mx-auto mb-5 max-w-xs space-y-2 opacity-50"
              >
                <div className="mx-auto h-3 w-4/5 rounded-full bg-[var(--ff-surface-2)]" />
                <div className="mx-auto h-3 w-3/5 rounded-full bg-[var(--ff-surface-2)]" />
              </div>

              <h3 className="text-sm font-semibold text-[var(--ff-text)]">
                No upcoming meetings
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                Share your booking link and new meetings will show up here.
              </p>

              <button
                type="button"
                onClick={() => copyBookingUrl()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy booking link
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Right Docked AskFred Panel */}
      <aside className="hidden h-full shrink-0 flex-col justify-between border-l border-[var(--ff-border)] bg-[var(--ff-canvas)] lg:flex lg:w-[340px]">
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-[var(--ff-border)] px-4">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--ff-accent-soft)] text-[#A78BFA]">
            <Bot className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs font-semibold text-[var(--ff-text)]">
            Ask Fred
          </span>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <Sparkles className="h-4.5 w-4.5 text-emerald-400" />
            <h2 className="mt-2 text-sm font-semibold text-[var(--ff-text)]">
              Manage your schedule
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ff-text-secondary)]">
              Ask Fred to check availability or adjust booking preferences.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2">
            {SCHEDULE_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleScheduleAsk(q)}
                className="w-fit rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-left text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
              >
                {q}
              </button>
            ))}
          </div>

          {fredReplies.length > 0 && (
            <div className="space-y-2.5">
              {fredReplies.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "ml-6 border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[var(--ff-text)]"
                      : "border-[var(--ff-border)] bg-[var(--ff-surface)] text-[var(--ff-text-secondary)]"
                  }`}
                >
                  {msg.text}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 p-3 pt-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleScheduleAsk(fredPrompt);
              setFredPrompt("");
            }}
            className="rounded-lg border border-[var(--ff-composer-border)] bg-[var(--ff-composer-bg)] p-2.5 focus-within:border-[var(--ff-accent)]"
          >
            <textarea
              rows={2}
              value={fredPrompt}
              onChange={(e) => setFredPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleScheduleAsk(fredPrompt);
                  setFredPrompt("");
                }
              }}
              placeholder="Ask anything about your calendar..."
              aria-label="Ask Fred scheduler"
              className="w-full resize-none bg-transparent text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:outline-none"
            />
            <div className="mt-1 flex justify-end">
              <button
                type="submit"
                disabled={!fredPrompt.trim()}
                aria-label="Send schedule prompt"
                className="flex h-6 w-6 items-center justify-center rounded-md bg-[#7C3AED] text-white transition hover:bg-[#6D28D9] disabled:opacity-40"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      </aside>

      <BookingLinkModal
        key={`${modalOpen}-${linkConfig.pageTitle}`}
        isOpen={modalOpen}
        initialConfig={linkConfig}
        onClose={() => setModalOpen(false)}
        onSave={setLinkConfig}
      />
    </div>
  );
}
