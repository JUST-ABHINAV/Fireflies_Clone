"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  Calendar,
  FilterX,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { useWorkspaceModals } from "@/components/layout/AppShell";

export type OwnershipTab = "hosted" | "shared";

interface FilterBarProps {
  ownership: OwnershipTab;
  onOwnershipChange: (tab: OwnershipTab) => void;
  participants: string[];
  selectedParticipant: string;
  dateFrom: string;
  dateTo: string;
  sort: "newest" | "oldest";
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onParticipantChange: (val: string) => void;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  onSortChange: (val: "newest" | "oldest") => void;
  onClearAll: () => void;
}

export function FilterBar({
  ownership,
  onOwnershipChange,
  participants,
  selectedParticipant,
  dateFrom,
  dateTo,
  sort,
  searchQuery,
  onSearchChange,
  onParticipantChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
  onClearAll,
}: FilterBarProps) {
  const { librarySearchOpen, setLibrarySearchOpen } = useWorkspaceModals();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setPopoverOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (librarySearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [librarySearchOpen]);

  useEffect(() => {
    const handleToggleSearch = () => {
      setLibrarySearchOpen((prev) => {
        if (!prev || searchQuery.trim()) {
          requestAnimationFrame(() => searchInputRef.current?.focus());
          return true;
        }
        return false;
      });
    };
    window.addEventListener("fireflies:toggle-library-search", handleToggleSearch);
    return () =>
      window.removeEventListener(
        "fireflies:toggle-library-search",
        handleToggleSearch
      );
  }, [searchQuery, setLibrarySearchOpen]);

  const activeFilterCount =
    (selectedParticipant ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (sort !== "newest" ? 1 : 0);

  const isSearchExpanded = librarySearchOpen || Boolean(searchQuery);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Segmented Toggle */}
      <div className="inline-flex rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] p-0.5">
        <button
          type="button"
          onClick={() => onOwnershipChange("hosted")}
          className={`rounded-md px-3 py-1 text-xs font-medium transition ${
            ownership === "hosted"
              ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
              : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          }`}
        >
          Hosted by me
        </button>
        <button
          type="button"
          onClick={() => onOwnershipChange("shared")}
          className={`rounded-md px-3 py-1 text-xs font-medium transition ${
            ownership === "shared"
              ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
              : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          }`}
        >
          Shared with me
        </button>
      </div>

      {/* Filters Popover Trigger */}
      <div className="relative" ref={popoverRef}>
        <button
          type="button"
          onClick={() => setPopoverOpen((prev) => !prev)}
          aria-expanded={popoverOpen}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
            activeFilterCount > 0 || popoverOpen
              ? "border-[var(--ff-accent)] bg-[var(--ff-accent-soft)] text-[var(--ff-accent-soft-text)]"
              : "border-[var(--ff-border)] bg-[var(--ff-surface)] text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {popoverOpen && (
          <div className="absolute left-0 z-20 mt-2 w-80 space-y-3.5 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ff-text)]">
                Filter &amp; Sort Meetings
              </span>
              {(activeFilterCount > 0 || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setPopoverOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A78BFA] hover:underline"
                >
                  <FilterX className="h-3 w-3" />
                  Reset all
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ff-text-secondary)]">
                <Users className="h-3 w-3" />
                Participant
              </label>
              <select
                value={selectedParticipant}
                onChange={(e) => onParticipantChange(e.target.value)}
                aria-label="Filter by participant"
                className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
              >
                <option value="">All Participants</option>
                {participants.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  <Calendar className="h-3 w-3" />
                  From
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => onDateFromChange(e.target.value)}
                  aria-label="Filter from date"
                  className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--ff-text-secondary)]">
                  <Calendar className="h-3 w-3" />
                  To
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => onDateToChange(e.target.value)}
                  aria-label="Filter to date"
                  className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ff-text-secondary)]">
                <ArrowDownUp className="h-3 w-3" />
                Sort by Recency
              </label>
              <select
                value={sort}
                onChange={(e) =>
                  onSortChange(e.target.value as "newest" | "oldest")
                }
                aria-label="Sort meetings by recency"
                className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Inline Search Right Beside Filters */}
      <div className="flex items-center">
        {isSearchExpanded ? (
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search meetings..."
              aria-label="Search meetings library"
              className="h-8 w-44 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] pl-8 pr-7 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none sm:w-56"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                setLibrarySearchOpen(false);
              }}
              className="absolute right-2 rounded p-0.5 text-[var(--ff-text-muted)] hover:text-[var(--ff-text)]"
              aria-label="Close inline search"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setLibrarySearchOpen(true);
              requestAnimationFrame(() => searchInputRef.current?.focus());
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ff-border)] bg-[var(--ff-surface)] text-[var(--ff-text-secondary)] transition hover:border-[var(--ff-accent-soft-border)] hover:text-[var(--ff-text)]"
            aria-label="Open inline library search"
            title="Search meetings"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
