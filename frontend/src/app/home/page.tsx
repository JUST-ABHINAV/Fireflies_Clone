"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  AudioLines,
  Blocks,
  Bot,
  Calendar,
  CheckSquare,
  ChevronDown,
  HelpCircle,
  Layers,
  ListTodo,
  Mail,
  MessageSquare,
  Mic,
  Plus,
  Search,
  Sparkles,
  Sun,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { meetingsApi } from "@/lib/api";
import { formatMeetingDate } from "@/lib/utils";
import type { MeetingListItem } from "@/types/meeting";

const AUTO_MODES = ["Auto", "Meetings", "Tasks"] as const;

export default function HomeLauncherPage() {
  const router = useRouter();
  const { openCreateMeeting, setMeetingCount } = useWorkspaceModals();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [prompt, setPrompt] = useState("");
  const [autoMode, setAutoMode] = useState<(typeof AUTO_MODES)[number]>("Auto");
  const [autoOpen, setAutoOpen] = useState(false);
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);

  useEffect(() => {
    let active = true;
    meetingsApi
      .list({ sort: "newest" })
      .then((data) => {
        if (!active) return;
        setMeetings(data);
        setMeetingCount(data.length);
      })
      .catch(() => {
        // Keep home launcher resilient even if backend is temporarily unreachable
      })
      .finally(() => {
        if (active) setLoadingMeetings(false);
      });

    return () => {
      active = false;
    };
  }, [setMeetingCount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (cleaned) {
      router.push(`/?search=${encodeURIComponent(cleaned)}`);
    } else {
      router.push("/");
    }
  };

  const handleNewChat = () => {
    setPrompt("");
    textareaRef.current?.focus();
  };

  const recentMeetings = meetings.slice(0, 3);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Home Secondary Sidebar (220px) */}
      <aside className="hidden h-full w-[220px] shrink-0 flex-col justify-between border-r border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)] px-2.5 py-3 lg:flex">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-composer-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>

          <nav className="mt-3 space-y-0.5" aria-label="Home assistants">
            <button
              type="button"
              onClick={() => toast.info("Daily Brief — Coming Soon in this demo.")}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Sun className="h-4 w-4 shrink-0 text-amber-400" />
              <span>Daily Brief</span>
            </button>

            <button
              type="button"
              onClick={() => toast.info("Meeting Prep — Coming Soon in this demo.")}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#A78BFA]" />
              <span>Meeting Prep</span>
            </button>

            <Link
              href="/scheduler"
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Calendar className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Scheduler</span>
            </Link>

            <Link
              href="/tasks"
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <ListTodo className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Task Manager</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                toast.info("Email Assistant — Coming Soon in this demo.")
              }
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Mail className="h-4 w-4 shrink-0 text-rose-400" />
              <span>Email Assistant</span>
            </button>

            <button
              type="button"
              onClick={() =>
                toast.info("Slack Assistant — Coming Soon in this demo.")
              }
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <MessageSquare className="h-4 w-4 shrink-0 text-fuchsia-400" />
              <span>Slack Assistant</span>
            </button>

            <button
              type="button"
              onClick={() => toast.info("Fred Bots — Coming Soon in this demo.")}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Bot className="h-4 w-4 shrink-0 text-indigo-400" />
              <span>Fred Bots</span>
            </button>
          </nav>

          {/* Chats Section */}
          <div className="mt-4 border-t border-[var(--ff-border-row)] pt-3.5">
            <div className="flex items-center justify-between px-2 text-[11px] font-semibold text-[var(--ff-text-muted)]">
              <span>Chats</span>
              <Search className="h-3 w-3" />
            </div>

            <Link
              href="/tasks"
              className="mt-2 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
              <span className="truncate">Your action items</span>
            </Link>
          </div>
        </div>

        {/* Bottom Pinned Connectors */}
        <div className="border-t border-[var(--ff-border-row)] pt-2.5">
          <Link
            href="/integrations"
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <Blocks className="h-4 w-4 shrink-0" />
            <span>Connectors</span>
          </Link>
        </div>
      </aside>

      {/* Main Centered Hub */}
      <div className="relative min-h-0 flex-1 overflow-y-auto bg-[var(--ff-canvas)] px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[680px]">
          <h1 className="mb-6 text-center text-[26px] font-semibold tracking-tight text-[var(--ff-text)]">
            How can I help you today?
          </h1>

          {/* Interactive Launcher Box */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-3.5 shadow-sm transition focus-within:border-[#7C3AED]"
          >
            <textarea
              ref={textareaRef}
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask, find, or tell me what to do next"
              aria-label="Ask, find, or tell me what to do next"
              className="w-full resize-none bg-transparent text-sm text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:outline-none"
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={openCreateMeeting}
                  title="Upload transcript or audio"
                  aria-label="Upload transcript or audio"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <Plus className="h-4 w-4" />
                </button>

                <Link
                  href="/integrations"
                  title="Connectors & Integrations"
                  aria-label="Connectors & Integrations"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <Layers className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAutoOpen((p) => !p)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:text-[var(--ff-text)]"
                  >
                    <span>{autoMode}</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  {autoOpen && (
                    <div className="absolute right-0 bottom-full z-20 mb-1.5 w-28 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1 shadow-xl">
                      {AUTO_MODES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setAutoMode(m);
                            setAutoOpen(false);
                          }}
                          className={`block w-full rounded px-2.5 py-1 text-left text-xs ${
                            autoMode === m
                              ? "bg-[var(--ff-accent-soft)] font-semibold text-[var(--ff-accent-soft-text)]"
                              : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)]"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    toast.info("Voice input — Coming Soon in this demo.")
                  }
                  title="Voice input"
                  aria-label="Voice input"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <Mic className="h-4 w-4" />
                </button>

                <button
                  type="submit"
                  aria-label="Submit search"
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-[#7C3AED] text-white transition hover:bg-[#6D28D9]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          {/* 4-Card Quick-Action Grid */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Link
              href="/integrations"
              className="group rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-3.5 transition hover:border-[var(--ff-accent-soft-border)] hover:bg-[var(--ff-row-hover)]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
                <Mail className="h-4 w-4" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[var(--ff-text)]">
                Connect Gmail
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ff-text-muted)]">
                Sort &amp; draft replies
              </p>
            </Link>

            <Link
              href="/integrations"
              className="group rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-3.5 transition hover:border-[var(--ff-accent-soft-border)] hover:bg-[var(--ff-row-hover)]"
            >
              <div className="flex items-center gap-1">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-fuchsia-500/15 text-xs font-bold text-fuchsia-400">
                  #
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-xs font-bold text-orange-400">
                  H
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-[var(--ff-text)]">
                Connect your tools
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ff-text-muted)]">
                Let Fred do more
              </p>
            </Link>

            <Link
              href="/integrations"
              className="group rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-3.5 transition hover:border-[var(--ff-accent-soft-border)] hover:bg-[var(--ff-row-hover)]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Video className="h-4 w-4" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[var(--ff-text)]">
                Connect Zoom
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ff-text-muted)]">
                Capture every call
              </p>
            </Link>

            <Link
              href="/"
              className="group rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-3.5 transition hover:border-[var(--ff-accent-soft-border)] hover:bg-[var(--ff-row-hover)]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ff-accent-soft)] text-[#A78BFA]">
                <AudioLines className="h-4 w-4" />
              </div>
              <p className="mt-3 text-xs font-semibold text-[var(--ff-text)]">
                Recent meetings
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ff-text-muted)]">
                {loadingMeetings
                  ? "Loading..."
                  : `${meetings.length} ${meetings.length === 1 ? "meeting" : "meetings"}`}
              </p>
            </Link>
          </div>

          {/* Recent Meetings Preview */}
          <section className="mt-8 pb-14">
            <div className="mb-2.5 flex items-center justify-between px-0.5">
              <h2 className="text-xs font-medium text-[var(--ff-text-muted)]">
                Recent
              </h2>
              <Link
                href="/"
                className="text-xs font-medium text-[#A78BFA] hover:underline"
              >
                View all
              </Link>
            </div>

            {loadingMeetings ? (
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 animate-pulse rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)]"
                  />
                ))}
              </div>
            ) : recentMeetings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-4 py-6 text-center text-xs text-[var(--ff-text-muted)]">
                No meetings yet. Click + above to upload a transcript.
              </div>
            ) : (
              <div className="space-y-2">
                {recentMeetings.map((m) => (
                  <Link
                    key={m.id}
                    href={`/meetings/${m.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-3.5 py-3 transition hover:bg-[var(--ff-row-hover)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[#A78BFA]">
                        <AudioLines className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-[13.5px] font-medium text-[var(--ff-text)]">
                        {m.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-[var(--ff-text-muted)]">
                      {formatMeetingDate(m.date)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Bottom-Right Floating Pill & Help */}
        <div className="fixed bottom-4 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--ff-border-row)] bg-[var(--ff-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text-secondary)] shadow-lg transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
          >
            <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
            <span>Get started · 1/7</span>
          </button>

          <button
            type="button"
            onClick={() =>
              toast.info("Tip: Type any keyword above to search your meetings.")
            }
            aria-label="Help"
            title="Help"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ff-border-row)] bg-[var(--ff-surface)] text-[var(--ff-text-secondary)] shadow-lg transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
