"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import {
  BarChart3,
  Blocks,
  Bot,
  Calendar,
  CheckSquare,
  Hash,
  Home,
  Layers,
  List,
  Lock,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { MeetingChannel } from "@/components/layout/AppShell";

export type LibraryChannelView = "my" | "all";

interface SidebarProps {
  mobileOpen: boolean;
  libraryView: LibraryChannelView;
  channels: MeetingChannel[];
  activeChannelId: string | null;
  onSelectLibraryView: (view: LibraryChannelView) => void;
  onSelectChannel: (channelId: string) => void;
  onOpenCreateChannel: () => void;
  onOpenInvite: () => void;
  onCloseMobile: () => void;
  onOpenUploads: () => void;
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
}

export function Sidebar({
  mobileOpen,
  libraryView,
  channels,
  activeChannelId,
  onSelectLibraryView,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenInvite,
  onCloseMobile,
  onOpenUploads,
  onOpenComingSoon,
}: SidebarProps) {
  const pathname = usePathname();
  const [channelQuery, setChannelQuery] = useState("");
  const isHomeRoute = pathname === "/";
  const isMeetingsArea = isHomeRoute || pathname.startsWith("/meetings");

  const railBtnClass = (active: boolean) =>
    `flex h-9 w-9 items-center justify-center rounded-xl transition ${
      active
        ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)] ring-1 ring-[var(--ff-accent-soft-border)]"
        : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
    }`;

  const navItems = useMemo(
    () => [
      {
        key: "my",
        label: "My Meetings",
        matchText: "my meetings",
      },
      {
        key: "all",
        label: "All Meetings",
        matchText: "all meetings",
      },
      {
        key: "voice",
        label: "Voice Agent Meetings",
        matchText: "voice agent meetings",
      },
      {
        key: "uploads",
        label: "Uploads",
        matchText: "uploads new",
      },
    ],
    []
  );

  const q = channelQuery.trim().toLowerCase();
  const showItem = (text: string) => !q || text.includes(q);

  const iconRail = (
    <div className="flex h-full w-[52px] shrink-0 flex-col items-center justify-between border-r border-[var(--ff-border)] bg-[var(--ff-rail)] py-2.5">
      <div className="flex flex-col items-center gap-1.5">
        <Link
          href="/settings"
          onClick={onCloseMobile}
          title="Alex Rivera — Workspace Settings"
          className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-md border border-[var(--ff-avatar-rail-border)] bg-[var(--ff-avatar-rail-bg)] text-[11px] font-semibold text-[var(--ff-avatar-rail-text)] transition hover:border-[var(--ff-accent)]"
        >
          AR
        </Link>

        <Link
          href="/home"
          onClick={onCloseMobile}
          title="Home"
          aria-label="Home"
          className={railBtnClass(pathname === "/home")}
        >
          <Home className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/"
          onClick={onCloseMobile}
          title="Meetings"
          aria-label="Meetings"
          className={railBtnClass(isMeetingsArea)}
        >
          <Video className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/team"
          onClick={onCloseMobile}
          title="Team"
          aria-label="Team"
          className={railBtnClass(pathname.startsWith("/team"))}
        >
          <Users className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/scheduler"
          onClick={onCloseMobile}
          title="Scheduler"
          aria-label="Scheduler"
          className={railBtnClass(pathname.startsWith("/scheduler"))}
        >
          <Calendar className="h-4.5 w-4.5" />
        </Link>

        <button
          type="button"
          title="AI Apps & Skills"
          aria-label="AI Apps & Skills"
          onClick={() =>
            onOpenComingSoon({
              title: "AI Apps & Custom Skills",
              description:
                "Run custom AI prompt templates, CRM field extractors, and coaching scorecards across every recorded meeting.",
            })
          }
          className={railBtnClass(false)}
        >
          <Sparkles className="h-4.5 w-4.5" />
        </button>

        <Link
          href="/tasks"
          onClick={onCloseMobile}
          title="Tasks"
          aria-label="Tasks"
          className={railBtnClass(pathname.startsWith("/tasks"))}
        >
          <CheckSquare className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/analytics"
          onClick={onCloseMobile}
          title="Analytics & Deal Intelligence"
          aria-label="Analytics"
          className={railBtnClass(pathname.startsWith("/analytics"))}
        >
          <BarChart3 className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/integrations"
          onClick={onCloseMobile}
          title="Integrations"
          aria-label="Integrations"
          className={railBtnClass(pathname.startsWith("/integrations"))}
        >
          <Blocks className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/upgrade"
          onClick={onCloseMobile}
          title="Upgrade"
          aria-label="Upgrade"
          className={`relative ${railBtnClass(pathname === "/upgrade")}`}
        >
          <Zap className="h-4.5 w-4.5" />
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400"
          />
        </Link>
      </div>

      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenInvite();
          }}
          title="Invite Teammate"
          aria-label="Invite Teammate"
          className={railBtnClass(false)}
        >
          <UserPlus className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenUploads();
          }}
          title="Upload Transcript / Audio"
          aria-label="Upload Transcript"
          className={railBtnClass(false)}
        >
          <Upload className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          title="Workspaces"
          aria-label="Workspaces"
          onClick={() =>
            onOpenComingSoon({
              title: "Workspace Switcher",
              description:
                "Switch between multiple organization workspaces and configure shared team storage.",
            })
          }
          className={railBtnClass(false)}
        >
          <Layers className="h-4.5 w-4.5" />
        </button>

        <Link
          href="/settings"
          onClick={onCloseMobile}
          title="Settings"
          aria-label="Settings"
          className={railBtnClass(pathname.startsWith("/settings"))}
        >
          <Settings className="h-4.5 w-4.5" />
        </Link>
      </div>
    </div>
  );

  const secondaryPanel = (
    <div className="flex h-full w-[220px] shrink-0 flex-col border-r border-[var(--ff-border)] bg-[var(--ff-sidebar)] px-2.5 py-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ff-text-muted)]" />
        <input
          type="text"
          value={channelQuery}
          onChange={(e) => setChannelQuery(e.target.value)}
          placeholder="Search channels"
          aria-label="Search channels"
          className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
        />
      </div>

      <nav className="mt-3 space-y-1" aria-label="Meeting Channels">
        {showItem(navItems[0].matchText) && (
          <Link
            href="/"
            onClick={() => {
              onSelectLibraryView("my");
              onCloseMobile();
            }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
              isHomeRoute && !activeChannelId && libraryView === "my"
                ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            }`}
          >
            <Hash className="h-3.5 w-3.5 shrink-0" />
            <span>My Meetings</span>
          </Link>
        )}

        {showItem(navItems[1].matchText) && (
          <Link
            href="/"
            onClick={() => {
              onSelectLibraryView("all");
              onCloseMobile();
            }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
              isHomeRoute && !activeChannelId && libraryView === "all"
                ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            }`}
          >
            <List className="h-3.5 w-3.5 shrink-0" />
            <span>All Meetings</span>
          </Link>
        )}

        {showItem(navItems[2].matchText) && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              toast.info("Voice Agent Meetings — Coming Soon!");
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <Bot className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Voice Agent Meetings</span>
          </button>
        )}

        {showItem(navItems[3].matchText) && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenUploads();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>Uploads</span>
            <span className="ml-auto rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-400">
              NEW
            </span>
          </button>
        )}
      </nav>

      <div className="mt-3.5 border-t border-[var(--ff-border-row)] pt-3.5">
        <div className="flex items-center justify-between px-2">
          <p className="text-[11px] font-semibold text-[var(--ff-text-secondary)]">
            All channels
          </p>
          {channels.length > 0 && (
            <button
              type="button"
              onClick={onOpenCreateChannel}
              title="Create Channel"
              aria-label="Create Channel"
              className="rounded p-0.5 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {channels.length > 0 ? (
          <div className="mt-2 space-y-1">
            {channels
              .filter((ch) => showItem(ch.name.toLowerCase()))
              .map((ch) => {
                const isSelected = isHomeRoute && activeChannelId === ch.id;
                return (
                  <Link
                    key={ch.id}
                    href="/"
                    onClick={() => {
                      onSelectChannel(ch.id);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      isSelected
                        ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                        : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    }`}
                  >
                    <Hash className="h-3.5 w-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{ch.name}</span>
                    {ch.isPrivate && (
                      <Lock className="h-3 w-3 shrink-0 text-[var(--ff-text-muted)]" />
                    )}
                  </Link>
                );
              })}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center px-3 text-center">
            <span className="text-lg font-semibold text-[var(--ff-text-muted)]">#</span>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ff-text-muted)]">
              Create channels to organize your conversations
            </p>
            <button
              type="button"
              onClick={onOpenCreateChannel}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] transition hover:border-[var(--ff-accent)] hover:bg-[var(--ff-surface-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Channel
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop: Slim Icon Rail always visible; Secondary Channel Sidebar visible on Meetings Library (/) */}
      <aside className="hidden h-full shrink-0 lg:flex">
        {iconRail}
        {isHomeRoute && secondaryPanel}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">
            {iconRail}
            {secondaryPanel}
            <button
              type="button"
              onClick={onCloseMobile}
              className="m-2 h-8 w-8 rounded-lg bg-[var(--ff-surface)] p-1.5 text-[var(--ff-text-secondary)] shadow-lg"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
