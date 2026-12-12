"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  Radio,
  Search,
  Sparkles,
  Sun,
  Upload,
  Video,
} from "lucide-react";
import { useThemeMode } from "@/lib/theme";

interface TopNavbarProps {
  meetingCount: number;
  detailTitle?: string | null;
  onOpenMobileSidebar: () => void;
  onOpenCreateModal: () => void;
  onOpenLiveBot: () => void;
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
  onRequestSearch: () => void;
}

export function TopNavbar({
  meetingCount,
  detailTitle,
  onOpenMobileSidebar,
  onOpenCreateModal,
  onOpenLiveBot,
  onOpenComingSoon,
  onRequestSearch,
}: TopNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useThemeMode();

  const [captureOpen, setCaptureOpen] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        captureRef.current &&
        !captureRef.current.contains(event.target as Node)
      ) {
        setCaptureOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSearchTrigger = () => {
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("fireflies:toggle-library-search"));
    } else {
      onRequestSearch();
      router.push("/");
    }
  };

  const pageLabel = pathname.startsWith("/home")
    ? "Home"
    : pathname.startsWith("/upgrade")
      ? "Plan"
      : pathname.startsWith("/scheduler")
        ? "Scheduler"
        : pathname.startsWith("/analytics")
          ? "Analytics"
          : pathname.startsWith("/tasks")
            ? "Tasks"
            : pathname.startsWith("/integrations")
              ? "Integrations"
              : pathname.startsWith("/team")
                ? "Team & Channels"
                : pathname.startsWith("/settings")
                  ? "Settings"
                  : "Meetings";

  return (
    <header className="z-30 flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-[var(--ff-border)] bg-[var(--ff-canvas)] px-4 sm:px-5">
      {/* Left: View title / breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {pathname.startsWith("/meetings/") ? (
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-[14px]"
          >
            <Link
              href="/"
              className="font-medium text-[var(--ff-text-secondary)] transition hover:text-[var(--ff-text)]"
            >
              Meetings
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--ff-text-muted)]" />
            <span className="max-w-[180px] truncate font-medium text-[var(--ff-header-title)] sm:max-w-xs md:max-w-md">
              {detailTitle || "Meeting Notepad"}
            </span>
          </nav>
        ) : (
          <h1 className="text-[14px] font-medium text-[var(--ff-header-title)]">
            {pageLabel}
          </h1>
        )}
      </div>

      {/* Right: Search Icon, Green Meeting Count Pill, Upgrade, Monochrome Theme Toggle, Bell, Capture ▾ */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSearchTrigger}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          aria-label="Search meetings"
          title="Search meetings"
        >
          <Search className="h-4 w-4" />
        </button>

        <div
          className="hidden h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium md:inline-flex"
          style={{
            backgroundColor: "var(--ff-green-pill-bg)",
            borderColor: "var(--ff-green-pill-border)",
            color: "var(--ff-green-pill-text)",
          }}
        >
          <span
            className="inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[11px] font-semibold"
            style={{
              backgroundColor: "var(--ff-green-square-bg)",
              color: "var(--ff-green-pill-text)",
            }}
          >
            {meetingCount}
          </span>
          <span className="pr-0.5 text-[12px]">Free meetings</span>
        </div>

        {!pathname.startsWith("/upgrade") && (
          <Link
            href="/upgrade"
            className="hidden h-8 items-center rounded-lg border px-3 text-xs font-medium transition hover:brightness-110 sm:inline-flex"
            style={{
              backgroundColor: "var(--ff-green-pill-bg)",
              borderColor: "var(--ff-green-pill-border)",
              color: "var(--ff-green-pill-text)",
            }}
          >
            Upgrade
          </Link>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenComingSoon({
              title: "Workspace Notifications",
              description:
                "Receive real-time alerts when transcripts finish processing, teammates mention you, or action items are assigned.",
            })
          }
          className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
        </button>

        {/* Electric Violet Capture ▾ Dropdown (32px height) */}
        <div className="relative" ref={captureRef}>
          <button
            type="button"
            onClick={() => setCaptureOpen((prev) => !prev)}
            aria-expanded={captureOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#6D28D9]"
          >
            <Video className="h-3.5 w-3.5" />
            <span>Capture</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-90" />
          </button>

          {captureOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setCaptureOpen(false);
                  onOpenCreateModal();
                }}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition hover:bg-[var(--ff-surface-2)]"
              >
                <Upload className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ff-text)]">
                    Upload Transcript / Audio
                  </p>
                  <p className="text-[11px] text-[var(--ff-text-secondary)]">
                    Import .txt, .vtt, .json or paste text
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCaptureOpen(false);
                  onOpenLiveBot();
                }}
                className="mt-0.5 flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition hover:bg-[var(--ff-surface-2)]"
              >
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ff-text)]">
                    Add to Live Meeting
                    <Sparkles className="h-3 w-3 text-[#A78BFA]" />
                  </p>
                  <p className="text-[11px] text-[var(--ff-text-secondary)]">
                    Invite Fred bot to a live call
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
