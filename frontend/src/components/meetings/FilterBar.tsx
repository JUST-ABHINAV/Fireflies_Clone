"use client";

import { ArrowDownUp, Calendar, FilterX, Users } from "lucide-react";

interface FilterBarProps {
  participants: string[];
  selectedParticipant: string;
  dateFrom: string;
  dateTo: string;
  sort: "newest" | "oldest";
  searchQuery: string;
  onParticipantChange: (val: string) => void;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  onSortChange: (val: "newest" | "oldest") => void;
  onClearAll: () => void;
}

export function FilterBar({
  participants,
  selectedParticipant,
  dateFrom,
  dateTo,
  sort,
  searchQuery,
  onParticipantChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
  onClearAll,
}: FilterBarProps) {
  const hasFilters = Boolean(
    selectedParticipant || dateFrom || dateTo || searchQuery.trim()
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex items-center">
          <Users className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
          <select
            value={selectedParticipant}
            onChange={(e) => onParticipantChange(e.target.value)}
            aria-label="Filter by participant"
            className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-8 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
          >
            <option value="">All Participants</option>
            {participants.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            aria-label="Filter from date"
            className="bg-transparent text-xs text-slate-700 focus:outline-none"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            aria-label="Filter to date"
            className="bg-transparent text-xs text-slate-700 focus:outline-none"
          />
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <ArrowDownUp className="h-3.5 w-3.5 text-slate-400" />
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as "newest" | "oldest")}
          aria-label="Sort meetings by recency"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:outline-none"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>
    </div>
  );
}
