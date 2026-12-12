"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Menu,
  Plus,
  Radio,
  Search,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";

interface TopNavbarProps {
  onOpenMobileSidebar: () => void;
  onOpenCreateModal: () => void;
  onOpenLiveBot: () => void;
}

export function TopNavbar({
  onOpenMobileSidebar,
  onOpenCreateModal,
  onOpenLiveBot,
}: TopNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";

  const [draftSearch, setDraftSearch] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const searchValue = draftSearch !== null ? draftSearch : urlSearch;

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Debounced live sync when typing on the Meetings Library page (`/`)
  useEffect(() => {
    if (pathname !== "/" || draftSearch === null) return;
    const timer = setTimeout(() => {
      const trimmed = draftSearch.trim();
      if (trimmed !== urlSearch) {
        const next = new URLSearchParams(searchParams.toString());
        if (trimmed) next.set("search", trimmed);
        else next.delete("search");
        const qs = next.toString();
        router.replace(qs ? `/?${qs}` : "/", { scroll: false });
      }
      setDraftSearch(null);
    }, 220);
    return () => clearTimeout(timer);
  }, [draftSearch, urlSearch, pathname, router, searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    setDraftSearch(null);
    if (pathname === "/") {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) next.set("search", trimmed);
      else next.delete("search");
      const qs = next.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    } else {
      router.push(trimmed ? `/?search=${encodeURIComponent(trimmed)}` : "/");
    }
  };

  const clearSearch = () => {
    setDraftSearch(null);
    if (pathname === "/") {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("search");
      const qs = next.toString();
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setDraftSearch(e.target.value)}
            placeholder="Search meetings, speakers, or transcripts..."
            aria-label="Global meeting search"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {searchValue && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenLiveBot}
          className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 md:inline-flex"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <Radio className="h-3.5 w-3.5 text-indigo-600" />
          <span>Add to Live Meeting</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:from-indigo-700 hover:to-violet-700"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Meeting</span>
          <span className="sm:hidden">New</span>
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-2.5 transition hover:bg-slate-50"
            aria-expanded={profileOpen}
            aria-label="User profile menu"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              AR
            </span>
            <span className="hidden text-left text-xs font-medium text-slate-700 sm:block">
              Alex Rivera
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">Alex Rivera</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                    <Sparkles className="h-2.5 w-2.5" />
                    Pro
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  alex.rivera@fireflies-clone.io
                </p>
              </div>

              <div className="py-1">
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 hover:text-indigo-700"
                >
                  <Settings className="h-4 w-4 text-slate-400" />
                  <span>Workspace Settings</span>
                </Link>
              </div>

              <div className="border-t border-slate-100 px-3 py-2 text-[11px] text-slate-400 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Default Demo User Session</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
