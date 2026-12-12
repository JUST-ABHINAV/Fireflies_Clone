"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AudioLines,
  Blocks,
  LayoutGrid,
  Radio,
  Settings,
  Upload,
  Users,
  X,
} from "lucide-react";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenUploads: () => void;
  onOpenLiveBot: () => void;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  onOpenUploads,
  onOpenLiveBot,
}: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/meetings");
    }
    return pathname.startsWith(href);
  };

  const navLinkClass = (active: boolean) =>
    `group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      active
        ? "bg-indigo-50 text-indigo-700 shadow-xs ring-1 ring-indigo-100"
        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
    }`;

  const content = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <AudioLines className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-slate-900">
              fireflies<span className="text-indigo-600">.ai</span>
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Notepad Workspace
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Primary Navigation">
        <Link
          href="/"
          onClick={onCloseMobile}
          className={navLinkClass(isActive("/"))}
        >
          <LayoutGrid className="h-4.5 w-4.5 shrink-0" />
          <span>Meetings</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenUploads();
          }}
          className={navLinkClass(false)}
        >
          <Upload className="h-4.5 w-4.5 shrink-0" />
          <span>Uploads</span>
          <span className="ml-auto rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
            + New
          </span>
        </button>

        <Link
          href="/integrations"
          onClick={onCloseMobile}
          className={navLinkClass(isActive("/integrations"))}
        >
          <Blocks className="h-4.5 w-4.5 shrink-0" />
          <span>Integrations</span>
        </Link>

        <Link
          href="/team"
          onClick={onCloseMobile}
          className={navLinkClass(isActive("/team"))}
        >
          <Users className="h-4.5 w-4.5 shrink-0" />
          <span>Team</span>
        </Link>

        <Link
          href="/settings"
          onClick={onCloseMobile}
          className={navLinkClass(isActive("/settings"))}
        >
          <Settings className="h-4.5 w-4.5 shrink-0" />
          <span>Settings</span>
        </Link>
      </nav>

      <div className="border-t border-slate-200 p-3.5">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-violet-50/70 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
            <Radio className="h-4 w-4 text-indigo-600" />
            <span>Fred Notetaker Bot</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Invite Fireflies to automatically record and transcribe live calls.
          </p>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenLiveBot();
            }}
            className="mt-3 w-full rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-xs ring-1 ring-indigo-200 transition hover:bg-indigo-600 hover:text-white"
          >
            Add to Live Meeting
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">{content}</div>
        </div>
      )}
    </>
  );
}
