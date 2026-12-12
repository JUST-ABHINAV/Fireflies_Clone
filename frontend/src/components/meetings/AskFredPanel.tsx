"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUp,
  Bot,
  CheckSquare,
  Layers,
  Loader2,
  Mail,
  MessageSquare,
  Mic,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  Plus,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { meetingsApi } from "@/lib/api";
import type { ActionItem, MeetingDetail, MeetingListItem } from "@/types/meeting";

interface AskFredPanelProps {
  meetings: MeetingListItem[];
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
}

interface FredMessage {
  id: string;
  role: "user" | "assistant";
  title?: string;
  text: string;
  actionItems?: Array<{
    meetingId: string;
    meetingTitle: string;
    item: ActionItem;
  }>;
  highlights?: Array<{
    meetingId: string;
    meetingTitle: string;
    snippet: string;
  }>;
}

export function AskFredPanel({
  meetings,
  onOpenComingSoon,
}: AskFredPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loadingChip, setLoadingChip] = useState(false);
  const [messages, setMessages] = useState<FredMessage[]>([]);

  const handleQuickChip = async (
    kind: "actions" | "decisions" | "initiatives"
  ) => {
    setLoadingChip(true);
    try {
      const targetMeetings = meetings.slice(0, 6);
      const details: MeetingDetail[] = await Promise.all(
        targetMeetings.map((m) => meetingsApi.get(m.id))
      );

      if (kind === "actions") {
        const openItems: Array<{
          meetingId: string;
          meetingTitle: string;
          item: ActionItem;
        }> = [];
        for (const d of details) {
          for (const item of d.action_items) {
            if (!item.is_completed) {
              openItems.push({
                meetingId: d.id,
                meetingTitle: d.title,
                item,
              });
            }
          }
        }

        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: "My action items" },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            title: `Open Action Items (${openItems.length})`,
            text:
              openItems.length > 0
                ? "Here are the open follow-up tasks from your recorded meetings:"
                : "All tracked action items are currently completed!",
            actionItems: openItems.slice(0, 6),
          },
        ]);
      } else if (kind === "decisions") {
        const highlights = details
          .filter((d) => d.summary && d.summary.key_points.length > 0)
          .slice(0, 4)
          .map((d) => ({
            meetingId: d.id,
            meetingTitle: d.title,
            snippet: d.summary!.key_points[0],
          }));

        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: "Key decisions" },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            title: "Key Decisions & Takeaways",
            text:
              highlights.length > 0
                ? "Top decisions surfaced across your recent meetings:"
                : "Upload or seed meetings to review extracted decisions.",
            highlights,
          },
        ]);
      } else {
        const highlights = details.slice(0, 4).map((d) => ({
          meetingId: d.id,
          meetingTitle: d.title,
          snippet:
            d.summary?.outline_chapters?.[0]?.summary ||
            d.summary?.overview.slice(0, 110) ||
            "Meeting notes ready to review.",
        }));

        setMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-u`, role: "user", text: "Key initiatives" },
          {
            id: `${Date.now()}-a`,
            role: "assistant",
            title: "Active Initiatives Across Meetings",
            text:
              highlights.length > 0
                ? "Primary workstreams discussed in your workspace:"
                : "No meetings found yet.",
            highlights,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: "assistant",
          text: "Could not load meeting details right now. Ensure the backend API is running.",
        },
      ]);
    } finally {
      setLoadingChip(false);
    }
  };

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) return;
    setPrompt("");

    const lower = cleaned.toLowerCase();
    const matches = meetings
      .filter(
        (m) =>
          m.title.toLowerCase().includes(lower) ||
          m.overview_preview.toLowerCase().includes(lower) ||
          m.participants.some((p) => p.name.toLowerCase().includes(lower))
      )
      .slice(0, 3)
      .map((m) => ({
        meetingId: m.id,
        meetingTitle: m.title,
        snippet: m.overview_preview || "Open Notepad to inspect full transcript.",
      }));

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: "user", text: cleaned },
      {
        id: `${Date.now()}-a`,
        role: "assistant",
        title: "Ask Fred (Demo Preview)",
        text:
          matches.length > 0
            ? `Found ${matches.length} meeting(s) matching "${cleaned}". Full conversational LLM Q&A is Coming Soon:`
            : `Conversational AI Q&A ("Ask Fred") is Coming Soon in this offline demo. Try "My action items" above or search meetings directly.`,
        highlights: matches,
      },
    ]);
  };

  if (collapsed) {
    return (
      <div className="hidden h-full shrink-0 border-l border-[var(--ff-border)] bg-[var(--ff-canvas)] p-2 lg:flex lg:flex-col lg:items-center">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex flex-col items-center gap-2 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-3 text-[var(--ff-text-secondary)] transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
          title="Expand Ask Fred"
          aria-label="Expand Ask Fred panel"
        >
          <PanelRightOpen className="h-4 w-4 text-[#A78BFA]" />
          <span className="[writing-mode:vertical-rl] text-[11px] font-semibold tracking-wide">
            Ask Fred
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside className="hidden h-full shrink-0 flex-col justify-between border-l border-[var(--ff-border)] bg-[var(--ff-canvas)] lg:flex lg:w-[340px]">
      {/* Header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--ff-border)] px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--ff-accent-soft)] text-[#A78BFA]">
            <Bot className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs font-semibold text-[var(--ff-text)]">
            Ask Fred
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMessages([])}
            title="New Ask Fred thread"
            aria-label="New Ask Fred thread"
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface)] hover:text-[var(--ff-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse Ask Fred"
            aria-label="Collapse Ask Fred panel"
            className="rounded-lg p-1.5 text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface)] hover:text-[var(--ff-text)]"
          >
            <PanelRightClose className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {!bannerDismissed && (
          <div className="relative rounded-xl border border-[var(--ff-accent-soft-border)] bg-gradient-to-br from-[#231942]/80 to-[#18181C] p-3.5 text-white">
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Dismiss integration card"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-start gap-3 pr-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/95 shadow-xs">
                <div className="flex items-center gap-0.5">
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-600" />
                  <Mail className="h-3.5 w-3.5 text-rose-500" />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold leading-snug text-white">
                  Connect Slack and Gmail{" "}
                  <span className="font-normal text-slate-300">
                    — get answers with full context.
                  </span>
                </p>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenComingSoon({
                        title: "Connect Slack & Gmail to Ask Fred",
                        description:
                          "Cross-app context from Slack threads and Gmail messages is Coming Soon.",
                      })
                    }
                    className="text-xs font-semibold text-indigo-300 transition hover:text-white"
                  >
                    Connect
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Greeting */}
        <div className="pt-1">
          <Sparkles className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-2 text-sm font-semibold text-[var(--ff-text)]">
            Hi Alex!
          </h2>
          <p className="text-sm font-semibold text-[var(--ff-text)]">
            Get ready for your meeting
          </p>
        </div>

        {/* Quick Chips */}
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            disabled={loadingChip}
            onClick={() => void handleQuickChip("actions")}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)] disabled:opacity-60"
          >
            <CheckSquare className="h-3.5 w-3.5 text-emerald-400" />
            <span>My action items</span>
          </button>

          <button
            type="button"
            disabled={loadingChip}
            onClick={() => void handleQuickChip("decisions")}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)] disabled:opacity-60"
          >
            <Target className="h-3.5 w-3.5 text-pink-400" />
            <span>Key decisions</span>
          </button>

          <button
            type="button"
            disabled={loadingChip}
            onClick={() => void handleQuickChip("initiatives")}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--ff-chip-border)] bg-[var(--ff-chip-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)] disabled:opacity-60"
          >
            <Pin className="h-3.5 w-3.5 text-rose-400" />
            <span>Key initiatives</span>
          </button>
        </div>

        {loadingChip && (
          <div className="flex items-center gap-2 text-xs text-[var(--ff-text-secondary)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A78BFA]" />
            <span>Scanning meeting notes...</span>
          </div>
        )}

        {/* Thread Replies */}
        {messages.length > 0 && (
          <div className="space-y-2.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl border p-3 text-xs ${
                  msg.role === "user"
                    ? "ml-6 border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[var(--ff-text)]"
                    : "border-[var(--ff-border)] bg-[var(--ff-surface)] text-[var(--ff-text-secondary)]"
                }`}
              >
                {msg.title && (
                  <p className="mb-1 font-semibold text-[var(--ff-text)]">
                    {msg.title}
                  </p>
                )}
                <p className="leading-relaxed">{msg.text}</p>

                {msg.actionItems && msg.actionItems.length > 0 && (
                  <ul className="mt-2.5 space-y-2">
                    {msg.actionItems.map((entry) => (
                      <li
                        key={entry.item.id}
                        className="rounded-lg border border-[var(--ff-border)] bg-[var(--ff-canvas)] p-2"
                      >
                        <p className="text-[11px] font-medium text-[var(--ff-text)]">
                          {entry.item.text}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                          <span className="text-[var(--ff-text-muted)]">
                            {entry.item.assignee || "Unassigned"}
                          </span>
                          <Link
                            href={`/meetings/${entry.meetingId}`}
                            className="truncate font-semibold text-[#A78BFA] hover:underline"
                          >
                            {entry.meetingTitle}
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {msg.highlights && msg.highlights.length > 0 && (
                  <ul className="mt-2.5 space-y-2">
                    {msg.highlights.map((h) => (
                      <li
                        key={h.meetingId}
                        className="rounded-lg border border-[var(--ff-border)] bg-[var(--ff-canvas)] p-2"
                      >
                        <Link
                          href={`/meetings/${h.meetingId}`}
                          className="block truncate text-[11px] font-semibold text-[#A78BFA] hover:underline"
                        >
                          {h.meetingTitle}
                        </Link>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ff-text-secondary)]">
                          {h.snippet}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Composer */}
      <div className="shrink-0 p-3 pt-2">
        <form
          onSubmit={handleSubmitPrompt}
          className="rounded-lg border border-[var(--ff-composer-border)] bg-[var(--ff-composer-bg)] p-2.5 focus-within:border-[var(--ff-accent)]"
        >
          <span className="inline-flex items-center rounded-md border border-[var(--ff-composer-border)] bg-[var(--ff-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--ff-text-secondary)]">
            # My Meetings
          </span>

          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmitPrompt(e);
              }
            }}
            placeholder="Ask anything. Type / to run AI skills."
            aria-label="Ask Fred prompt"
            className="mt-2 w-full resize-none bg-transparent text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:outline-none"
          />

          <div className="mt-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1 text-[var(--ff-text-muted)]">
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "Attach Files & Context",
                    description: "Attaching external docs to Ask Fred is Coming Soon.",
                  })
                }
                className="rounded p-1 hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                aria-label="Attach context"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "AI Prompt Skills",
                    description: "Custom slash skills for Ask Fred are Coming Soon.",
                  })
                }
                className="rounded p-1 hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                aria-label="AI skills"
              >
                <Layers className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onOpenComingSoon({
                    title: "Voice Input for Ask Fred",
                    description: "Voice queries are Coming Soon.",
                  })
                }
                className="rounded p-1 text-[var(--ff-text-muted)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                aria-label="Voice input"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <button
                type="submit"
                className="flex h-6 w-6 items-center justify-center rounded-md bg-[#7C3AED] text-white transition hover:bg-[#6D28D9]"
                aria-label="Send prompt"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </aside>
  );
}
