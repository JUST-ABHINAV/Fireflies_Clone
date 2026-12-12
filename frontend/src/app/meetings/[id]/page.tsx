"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  BarChart3,
  Blocks,
  Calendar,
  Copy,
  Download,
  Eye,
  FolderInput,
  Globe,
  Home,
  Info,
  LayoutGrid,
  Moon,
  MoreHorizontal,
  PanelLeft,
  Pencil,
  RefreshCw,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DetailToolDrawer,
  type DetailToolTab,
} from "@/components/detail/DetailToolDrawer";
import {
  MediaPlayer,
  type MediaPlayerHandle,
} from "@/components/detail/MediaPlayer";
import {
  MeetingRightPanel,
  type MeetingRightPanelHandle,
} from "@/components/detail/MeetingRightPanel";
import { SummaryPanel } from "@/components/detail/SummaryPanel";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { DeleteMeetingModal } from "@/components/meetings/DeleteMeetingModal";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { ApiError, meetingsApi } from "@/lib/api";
import { useThemeMode } from "@/lib/theme";
import {
  formatDuration,
  formatMeetingDate,
  formatTimestamp,
} from "@/lib/utils";
import type { ActionItem, MeetingDetail } from "@/types/meeting";

function buildMarkdownExport(meeting: MeetingDetail): string {
  const lines: string[] = [
    `# ${meeting.title}`,
    "",
    `- **Date:** ${formatMeetingDate(meeting.date)}`,
    `- **Duration:** ${formatDuration(meeting.duration_seconds)}`,
    `- **Participants:** ${meeting.participants.map((p) => p.name).join(", ")}`,
    "",
    "## AI Summary",
    meeting.summary?.overview || "No summary available.",
    "",
  ];

  if (meeting.summary?.key_points.length) {
    lines.push("## Key Points");
    for (const kp of meeting.summary.key_points) {
      lines.push(`- ${kp}`);
    }
    lines.push("");
  }

  if (meeting.summary?.outline_chapters.length) {
    lines.push("## Chapters");
    for (const ch of meeting.summary.outline_chapters) {
      lines.push(
        `- **[${formatTimestamp(ch.timestamp)}] ${ch.title}**: ${ch.summary}`
      );
    }
    lines.push("");
  }

  if (meeting.action_items.length) {
    lines.push("## Action Items");
    for (const item of meeting.action_items) {
      const box = item.is_completed ? "[x]" : "[ ]";
      const owner = item.assignee ? ` (${item.assignee})` : "";
      lines.push(`- ${box} ${item.text}${owner}`);
    }
    lines.push("");
  }

  lines.push("## Transcript");
  for (const seg of meeting.transcript_segments) {
    lines.push(
      `[${formatTimestamp(seg.start_time)}] **${seg.speaker_name}**: ${seg.text}`
    );
  }
  return lines.join("\n");
}

function buildTextExport(meeting: MeetingDetail): string {
  const lines: string[] = [
    meeting.title,
    `Date: ${formatMeetingDate(meeting.date)} | Duration: ${formatDuration(meeting.duration_seconds)}`,
    `Participants: ${meeting.participants.map((p) => p.name).join(", ")}`,
    "",
    "--- SUMMARY ---",
    meeting.summary?.overview || "No summary available.",
    "",
    "--- ACTION ITEMS ---",
    ...meeting.action_items.map(
      (i) =>
        `[${i.is_completed ? "DONE" : "TODO"}] ${i.text}${i.assignee ? ` (${i.assignee})` : ""}`
    ),
    "",
    "--- TRANSCRIPT ---",
    ...meeting.transcript_segments.map(
      (s) => `[${formatTimestamp(s.start_time)}] ${s.speaker_name}: ${s.text}`
    ),
  ];
  return lines.join("\n");
}

function triggerClientDownload(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

const QUICK_CONNECTORS = [
  { name: "Ashby", initial: "A", bg: "bg-indigo-600" },
  { name: "Slack", initial: "#", bg: "bg-fuchsia-600" },
  { name: "ActiveCampaign", initial: "AC", bg: "bg-blue-600" },
  { name: "Affinity", initial: "Af", bg: "bg-sky-600" },
  { name: "Attio", initial: "At", bg: "bg-zinc-700" },
  { name: "Close", initial: "C", bg: "bg-emerald-600" },
  { name: "Folk", initial: "F", bg: "bg-amber-600" },
] as const;

function MeetingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const meetingId = params.id;
  const {
    openComingSoon,
    openInviteModal,
    openFeedbackModal,
    setDetailTitle,
  } = useWorkspaceModals();
  const { theme, toggleTheme } = useThemeMode();

  const playerRef = useRef<MediaPlayerHandle>(null);
  const rightPanelRef = useRef<MeetingRightPanelHandle>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const connectorsRef = useRef<HTMLDivElement>(null);

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  // Layout & Drawer State
  const [activeTool, setActiveTool] = useState<DetailToolTab>("search");
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<"notes" | "right">("notes");
  const [showVideoCard, setShowVideoCard] = useState(false);

  // Transcript Filters & Menus
  const [selectedSpeaker, setSelectedSpeaker] = useState<string | null>(null);
  const [transcriptSearch, setTranscriptSearch] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [connectorsOpen, setConnectorsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target as Node)
      ) {
        setMoreMenuOpen(false);
      }
      if (
        connectorsRef.current &&
        !connectorsRef.current.contains(event.target as Node)
      ) {
        setConnectorsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    meetingsApi
      .get(meetingId)
      .then((data) => {
        if (!active) return;
        setMeeting(data);
        setDetailTitle(data.title);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : "Failed to load meeting details.";
        setErrorMsg(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      setDetailTitle(null);
    };
  }, [meetingId, setDetailTitle]);

  const handleSeek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
  }, []);

  const handleActionItemsChange = useCallback((nextItems: ActionItem[]) => {
    setMeeting((prev) => (prev ? { ...prev, action_items: nextItems } : prev));
  }, []);

  const handleSelectTool = (tool: DetailToolTab) => {
    if (window.innerWidth < 1024) {
      if (mobileDrawerOpen && activeTool === tool) {
        setMobileDrawerOpen(false);
      } else {
        setActiveTool(tool);
        setMobileDrawerOpen(true);
      }
      return;
    }

    if (drawerOpen && activeTool === tool) {
      setDrawerOpen(false);
    } else {
      setActiveTool(tool);
      setDrawerOpen(true);
    }
  };

  const handleCopySummary = useCallback(() => {
    if (!meeting) return;
    const lines: string[] = [
      meeting.title,
      meeting.summary?.overview || "",
      "",
      ...(meeting.summary?.outline_chapters.map(
        (ch) => `${ch.title} (${formatTimestamp(ch.timestamp)}): ${ch.summary}`
      ) ?? []),
    ];
    navigator.clipboard
      ?.writeText(lines.join("\n").trim())
      .then(() => toast.success("Summary copied to clipboard"))
      .catch(() => toast.error("Could not copy summary"));
  }, [meeting]);

  const handleExport = useCallback(
    (format: "md" | "txt") => {
      if (!meeting) return;
      const slug =
        meeting.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "meeting";
      if (format === "md") {
        triggerClientDownload(
          `${slug}.md`,
          buildMarkdownExport(meeting),
          "text/markdown;charset=utf-8"
        );
        toast.success("Exported meeting notes as Markdown (.md)");
      } else {
        triggerClientDownload(
          `${slug}.txt`,
          buildTextExport(meeting),
          "text/plain;charset=utf-8"
        );
        toast.success("Exported meeting transcript as Text (.txt)");
      }
    },
    [meeting]
  );

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
    }
    toast.success("Meeting link copied to clipboard");
    openComingSoon({
      title: "Team Sharing & Permissions",
      badgeText: "Link Copied",
      description:
        "Share meeting recaps via public links, Slack channels, or role-based workspace permissions.",
    });
  };

  if (loading) {
    return (
      <div className="flex h-full flex-col bg-[var(--ff-detail-canvas)]">
        <div className="h-12 shrink-0 border-b border-[var(--ff-border-row)] px-4" />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div className="hidden w-[44px] border-r border-[var(--ff-border-row)] bg-[var(--ff-rail)] lg:block" />
          <div className="hidden w-[260px] border-r border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)] p-4 lg:block">
            <div className="h-5 w-28 animate-pulse rounded bg-[var(--ff-surface-2)]" />
            <div className="mt-4 space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-8 animate-pulse rounded-lg bg-[var(--ff-surface-2)]"
                />
              ))}
            </div>
          </div>
          <div className="flex-1 p-8">
            <div className="mx-auto max-w-[740px] space-y-4">
              <div className="h-7 w-2/3 animate-pulse rounded bg-[var(--ff-surface-2)]" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--ff-surface-2)]" />
              <div className="mt-6 h-40 animate-pulse rounded-xl bg-[var(--ff-detail-surface)]" />
            </div>
          </div>
          <div className="hidden w-[380px] border-l border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)] p-4 lg:block">
            <div className="h-8 w-full animate-pulse rounded-lg bg-[var(--ff-surface-2)]" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !meeting) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--ff-detail-canvas)] px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-[var(--ff-surface)] p-8 text-center">
          <h1 className="text-lg font-semibold text-[var(--ff-text)]">
            Meeting Not Found
          </h1>
          <p className="mt-1 text-sm text-[var(--ff-text-secondary)]">
            {errorMsg || "This meeting may have been deleted."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Meetings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--ff-detail-canvas)]">
      {/* Dedicated Meeting Detail Header (48px) */}
      <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--ff-border-row)] bg-[var(--ff-detail-canvas)] px-3.5 sm:px-4">
        {/* Left: Nav Drawer Toggle, Divider, Back Arrow */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setNavDrawerOpen((prev) => !prev)}
            title="Open navigation menu"
            aria-label="Open navigation menu"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <span
            className="h-4 w-px bg-[var(--ff-border-row)]"
            aria-hidden="true"
          />

          <Link
            href="/"
            title="Back to Meetings"
            aria-label="Back to Meetings"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        {/* Right: ... Dropdown, 1 View, App Menu + Theme Toggle, Upgrade, Share */}
        <div className="flex items-center gap-2">
          {/* ... Dropdown (Edit Meeting, Delete Meeting) */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((p) => !p)}
              aria-expanded={moreMenuOpen}
              aria-label="Meeting options"
              title="More options"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 z-40 mt-1.5 w-52 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    toast.info("Move to channel is mocked in this demo.");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <FolderInput className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Move to channel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setEditOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <Pencil className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Rename
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    handleExport("md");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    handleCopySummary();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <Copy className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Copy summary
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    toast.info("Re-generating AI notes is mocked in this demo.");
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <RefreshCw className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                    Re-generate notes
                  </span>
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                    NEW
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    toast.info("Transcript language updated to English (US).");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <Globe className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Update language
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    openComingSoon({
                      title: "Meeting Info",
                      badgeText: "Metadata",
                      description: `${meeting.title} · ${formatMeetingDate(meeting.date)} · ${formatDuration(meeting.duration_seconds)} · ${meeting.participants.length} participants · ${meeting.transcript_segments.length} transcript segments.`,
                    });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                >
                  <Info className="h-3.5 w-3.5 text-[var(--ff-text-secondary)]" />
                  Meeting info
                </button>

                <div className="my-1 border-t border-[var(--ff-border-row)]" />

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>

          {/* Muted Eye + 1 View */}
          <div className="hidden items-center gap-1.5 px-1.5 text-xs text-[var(--ff-text-muted)] sm:inline-flex">
            <Eye className="h-3.5 w-3.5" />
            <span>1 View</span>
          </div>

          {/* Quick-Connectors Dropdown */}
          <div className="relative" ref={connectorsRef}>
            <button
              type="button"
              onClick={() => {
                setConnectorsOpen((p) => !p);
                setMoreMenuOpen(false);
              }}
              aria-expanded={connectorsOpen}
              title="Apps & Connectors"
              aria-label="Apps & Connectors"
              className={`hidden h-7 w-7 items-center justify-center rounded-md transition sm:flex ${
                connectorsOpen
                  ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)]"
                  : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            {connectorsOpen && (
              <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ff-text-muted)]">
                  Connectors
                </p>
                {QUICK_CONNECTORS.map((conn) => (
                  <button
                    key={conn.name}
                    type="button"
                    onClick={() => {
                      setConnectorsOpen(false);
                      toast.info(
                        "Coming Soon — CRM & app integrations are placeholders in this demo"
                      );
                    }}
                    className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-[var(--ff-surface-2)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white ${conn.bg}`}
                      >
                        {conn.initial}
                      </span>
                      <span className="text-xs font-medium text-[var(--ff-text)]">
                        {conn.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--ff-text-muted)]">
                      Connect
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={
              theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"
            }
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>

          {/* Dark-Green Upgrade Button */}
          <Link
            href="/upgrade"
            className="hidden h-7 items-center rounded-md border px-2.5 text-xs font-medium transition hover:brightness-110 sm:inline-flex"
            style={{
              backgroundColor: "var(--ff-green-pill-bg)",
              borderColor: "var(--ff-green-pill-border)",
              color: "var(--ff-green-pill-text)",
            }}
          >
            Upgrade
          </Link>

          {/* Electric Violet Share Button */}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#7C3AED] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#6D28D9]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Mobile Pane Switcher (< lg) */}
      <div className="flex shrink-0 border-b border-[var(--ff-border-row)] bg-[var(--ff-detail-sidebar)] px-4 py-1.5 lg:hidden">
        <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-[var(--ff-detail-canvas)] p-0.5">
          <button
            type="button"
            onClick={() => setMobilePane("notes")}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mobilePane === "notes"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)]"
                : "text-[var(--ff-text-secondary)]"
            }`}
          >
            Notes &amp; Tasks
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("right")}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mobilePane === "right"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)]"
                : "text-[var(--ff-text-secondary)]"
            }`}
          >
            Transcript &amp; AskFred
          </button>
        </div>
      </div>

      {/* 3-Pane Fireflies Detail Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* 1. Far-Left Tool Rail (44px) + Collapsible Drawer (260px) */}
        <DetailToolDrawer
          segments={meeting.transcript_segments}
          participants={meeting.participants}
          actionItems={meeting.action_items}
          durationSeconds={meeting.duration_seconds}
          currentTime={currentTime}
          activeTool={activeTool}
          drawerOpen={drawerOpen}
          mobileDrawerOpen={mobileDrawerOpen}
          selectedSpeaker={selectedSpeaker}
          onSelectTool={handleSelectTool}
          onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
          onSelectSpeaker={(sp) => {
            setSelectedSpeaker(sp);
            if (window.innerWidth < 1024 && sp) {
              setMobilePane("right");
              setMobileDrawerOpen(false);
            }
          }}
          onSeek={handleSeek}
          onFilterTranscriptQuery={(q) => setTranscriptSearch(q)}
          onOpenFeedback={() => openFeedbackModal(5)}
          onOpenComingSoon={openComingSoon}
        />

        {/* 2. Center Document Column + Floating Pill Player */}
        <div
          className={`relative min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${
            mobilePane === "notes" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <SummaryPanel
              meetingId={meeting.id}
              title={meeting.title}
              date={meeting.date}
              summary={meeting.summary}
              actionItems={meeting.action_items}
              participants={meeting.participants}
              currentTime={currentTime}
              showVideoCard={showVideoCard}
              onSeek={handleSeek}
              onActionItemsChange={handleActionItemsChange}
              onOpenFeedback={(stars) => openFeedbackModal(stars)}
              onAskFredFollowUp={(followUpPrompt) => {
                if (window.innerWidth < 1024) {
                  setMobilePane("right");
                }
                rightPanelRef.current?.askFollowUp(followUpPrompt);
              }}
              onOpenComingSoon={openComingSoon}
            />
          </div>

          <MediaPlayer
            key={meeting.id}
            ref={playerRef}
            audioUrl={meeting.audio_url}
            fallbackDuration={meeting.duration_seconds}
            showVideoCard={showVideoCard}
            onToggleVideoCard={() => setShowVideoCard((prev) => !prev)}
            onCopySummary={handleCopySummary}
            onExport={handleExport}
            onTimeUpdate={setCurrentTime}
            onOpenComingSoon={openComingSoon}
          />
        </div>

        {/* 3. Right Docked Panel (Transcript default + AskFred) */}
        <div
          className={`min-h-0 overflow-hidden ${
            mobilePane === "right"
              ? "flex flex-1 lg:flex-none"
              : "hidden lg:flex"
          }`}
        >
          <MeetingRightPanel
            ref={rightPanelRef}
            meeting={meeting}
            currentTime={currentTime}
            selectedSpeaker={selectedSpeaker}
            transcriptSearch={transcriptSearch}
            onTranscriptSearchChange={setTranscriptSearch}
            onClearSpeaker={() => setSelectedSpeaker(null)}
            onSeek={handleSeek}
          />
        </div>
      </div>

      {/* Left Slide-Over Navigation Drawer */}
      {navDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setNavDrawerOpen(false)}
          />
          <nav
            aria-label="Workspace navigation"
            className="relative z-10 flex h-full w-64 flex-col justify-between border-r border-[var(--ff-border)] bg-[var(--ff-sidebar)] p-3 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[var(--ff-border-row)] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--ff-avatar-rail-border)] bg-[var(--ff-avatar-rail-bg)] text-[11px] font-semibold text-[var(--ff-avatar-rail-text)]">
                    AR
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ff-text)]">
                      Alex Rivera
                    </p>
                    <p className="truncate text-[10px] text-[var(--ff-text-muted)]">
                      alex.rivera@company.com
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNavDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-md p-1 text-[var(--ff-text-muted)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 space-y-1">
                <Link
                  href="/home"
                  onClick={() => setNavDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <Home className="h-4 w-4" />
                  Home
                </Link>
                <Link
                  href="/"
                  onClick={() => setNavDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg bg-[var(--ff-active-pill)] px-2.5 py-2 text-xs font-medium text-[var(--ff-accent-soft-text)]"
                >
                  <Video className="h-4 w-4" />
                  Meetings
                </Link>
                <Link
                  href="/scheduler"
                  onClick={() => setNavDrawerOpen(false)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Calendar className="h-4 w-4" />
                    Scheduler
                  </span>
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                    NEW
                  </span>
                </Link>
                <Link
                  href="/analytics"
                  onClick={() => setNavDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <BarChart3 className="h-4 w-4" />
                  Analytics
                </Link>
                <Link
                  href="/upgrade"
                  onClick={() => setNavDrawerOpen(false)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-[#A78BFA]" />
                    Upgrade
                  </span>
                  <span
                    className="rounded border px-1.5 py-0.5 text-[9px] font-bold"
                    style={{
                      backgroundColor: "var(--ff-green-pill-bg)",
                      borderColor: "var(--ff-green-pill-border)",
                      color: "var(--ff-green-pill-text)",
                    }}
                  >
                    40% OFF
                  </span>
                </Link>
              </div>
            </div>

            <div className="space-y-1 border-t border-[var(--ff-border-row)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setNavDrawerOpen(false);
                  openInviteModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              >
                <UserPlus className="h-4 w-4" />
                Invite
              </button>
              <Link
                href="/integrations"
                onClick={() => setNavDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              >
                <Blocks className="h-4 w-4" />
                Integrations
              </Link>
              <Link
                href="/settings"
                onClick={() => setNavDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </div>
          </nav>
        </div>
      )}

      <EditMeetingModal
        meeting={editOpen ? meeting : null}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setMeeting(updated);
          setDetailTitle(updated.title);
        }}
      />

      <DeleteMeetingModal
        meeting={deleteOpen ? { id: meeting.id, title: meeting.title } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push("/")}
      />
    </div>
  );
}

export default function MeetingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center bg-[var(--ff-detail-canvas)]">
          <div className="h-8 w-40 animate-pulse rounded-xl bg-[var(--ff-surface)]" />
        </div>
      }
    >
      <MeetingDetailContent />
    </Suspense>
  );
}
