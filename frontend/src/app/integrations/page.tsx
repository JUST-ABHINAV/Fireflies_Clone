"use client";

import { useMemo, useState } from "react";
import {
  Blocks,
  Bot,
  Briefcase,
  Database,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Video,
} from "lucide-react";
import { toast } from "sonner";

type IntegrationCategory =
  | "All"
  | "Audio recording"
  | "CRM"
  | "MCP"
  | "Applicant tracking system";

interface IntegrationItem {
  name: string;
  category: Exclude<IntegrationCategory, "All">;
  description: string;
  badgeText: string;
  badgeBg: string;
  icon: typeof Video;
}

const CATEGORIES: IntegrationCategory[] = [
  "All",
  "Audio recording",
  "CRM",
  "MCP",
  "Applicant tracking system",
];

const INTEGRATIONS: IntegrationItem[] = [
  {
    name: "ActiveCampaign",
    category: "CRM",
    description:
      "Sync call summaries, contact notes, and follow-up deals automatically.",
    badgeText: "AC",
    badgeBg: "bg-blue-600",
    icon: Database,
  },
  {
    name: "Slack",
    category: "Audio recording",
    description:
      "Post meeting recaps, action items, and soundbites directly to channels.",
    badgeText: "#",
    badgeBg: "bg-fuchsia-600",
    icon: MessageSquare,
  },
  {
    name: "Zoom",
    category: "Audio recording",
    description:
      "Auto-join Zoom meetings with Fred Notetaker and import cloud recordings.",
    badgeText: "Z",
    badgeBg: "bg-sky-600",
    icon: Video,
  },
  {
    name: "Google Meet",
    category: "Audio recording",
    description:
      "Capture Google Meet calls automatically from your Google Calendar.",
    badgeText: "GM",
    badgeBg: "bg-emerald-600",
    icon: Video,
  },
  {
    name: "HubSpot",
    category: "CRM",
    description:
      "Log call transcripts, AI summaries, and tasks under HubSpot deals.",
    badgeText: "H",
    badgeBg: "bg-orange-600",
    icon: Database,
  },
  {
    name: "Notion",
    category: "MCP",
    description:
      "Export structured meeting notes and action items to Notion databases.",
    badgeText: "N",
    badgeBg: "bg-zinc-700",
    icon: FileText,
  },
  {
    name: "Salesforce",
    category: "CRM",
    description:
      "Push MEDDIC fields and call highlights straight into Salesforce objects.",
    badgeText: "SF",
    badgeBg: "bg-cyan-600",
    icon: Database,
  },
  {
    name: "Affinity",
    category: "CRM",
    description:
      "Enrich relationship intelligence lists with automatic meeting summaries.",
    badgeText: "Af",
    badgeBg: "bg-indigo-600",
    icon: Database,
  },
  {
    name: "Ashby",
    category: "Applicant tracking system",
    description:
      "Attach structured interview notes and scorecards to candidate profiles.",
    badgeText: "As",
    badgeBg: "bg-violet-600",
    icon: Briefcase,
  },
];

export default function IntegrationsPage() {
  const [tab, setTab] = useState<"discover" | "connected">("discover");
  const [category, setCategory] = useState<IntegrationCategory>("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INTEGRATIONS.filter((item) => {
      const catMatch = category === "All" || item.category === category;
      const textMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [category, search]);

  const handleConnect = (name: string) => {
    toast.info(`Coming Soon — ${name} integration is a placeholder in this demo.`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Tabs: Discover | Connected */}
      <div className="flex flex-col gap-3 border-b border-[var(--ff-border-row)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-0.5">
          <button
            type="button"
            onClick={() => setTab("discover")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
              tab === "discover"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => setTab("connected")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
              tab === "connected"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            Connected
          </button>
        </div>

        {tab === "discover" && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ff-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations..."
              aria-label="Search integrations"
              className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
          </div>
        )}
      </div>

      {tab === "connected" ? (
        <div className="rounded-xl border border-dashed border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--ff-accent-soft)] text-[#A78BFA]">
            <Blocks className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-[var(--ff-text)]">
            No integrations connected yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--ff-text-secondary)]">
            Browse available video conferencing, CRM, and MCP connectors to
            automate your meeting workflows.
          </p>
          <button
            type="button"
            onClick={() => setTab("discover")}
            className="mt-4 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
          >
            Browse integrations
          </button>
        </div>
      ) : (
        <>
          {/* Featured Fireflies MCP for Claude Card */}
          <div
            className="flex flex-col justify-between gap-4 rounded-xl border border-[#2C2252] p-5 text-white sm:flex-row sm:items-center"
            style={{
              background:
                "linear-gradient(135deg, #16112B 0%, #111118 65%, #1A1336 100%)",
            }}
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#7C3AED]/40 bg-[#7C3AED]/20 text-[#C4B5FD]">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-white">
                    Fireflies MCP for Claude
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#7C3AED]/40 bg-[#7C3AED]/20 px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                    <Sparkles className="h-2.5 w-2.5" />
                    Featured
                  </span>
                </div>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-300">
                  Query meeting transcripts, action items, and deal insights
                  directly inside Claude Desktop or Claude Code via the Model
                  Context Protocol.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleConnect("Fireflies MCP for Claude")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9]"
            >
              <Plus className="h-3.5 w-3.5" />
              Connect
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-[#7C3AED] bg-[var(--ff-accent-soft)] text-[var(--ff-accent-soft-text)]"
                      : "border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* 3-Column Integration Cards Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-4 transition hover:border-[var(--ff-accent-soft-border)] hover:bg-[var(--ff-row-hover)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white ${item.badgeBg}`}
                    >
                      {item.badgeText}
                    </div>
                    <span className="rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--ff-text-muted)]">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-[var(--ff-text)]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleConnect(item.name)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-accent-soft)] hover:text-[var(--ff-accent-soft-text)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Connect
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
