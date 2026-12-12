"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AudioLines, Plus, RefreshCw, SearchX } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { DeleteMeetingModal } from "@/components/meetings/DeleteMeetingModal";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { FilterBar } from "@/components/meetings/FilterBar";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { ApiError, meetingsApi } from "@/lib/api";
import type { MeetingDetail, MeetingListItem } from "@/types/meeting";

function MeetingsLibraryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchFromUrl = searchParams.get("search") ?? "";
  const { openCreateMeeting } = useWorkspaceModals();

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [allKnownParticipants, setAllKnownParticipants] = useState<string[]>([]);
  const [participantFilter, setParticipantFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<MeetingListItem | null>(null);
  const [deletingMeeting, setDeletingMeeting] = useState<MeetingListItem | null>(null);

  const loadMeetings = useCallback(
    async (opts?: { showLoading?: boolean }) => {
      if (opts?.showLoading) {
        setLoading(true);
      }
      setErrorMsg(null);
      try {
        const data = await meetingsApi.list({
          search: searchFromUrl,
          participant: participantFilter,
          date_from: dateFrom,
          date_to: dateTo,
          sort,
        });
        setMeetings(data);

        // Keep participant dropdown populated even when filtered down
        if (!searchFromUrl && !participantFilter && !dateFrom && !dateTo) {
          const names = Array.from(
            new Set(data.flatMap((m) => m.participants.map((p) => p.name)))
          ).sort((a, b) => a.localeCompare(b));
          setAllKnownParticipants(names);
        } else {
          setAllKnownParticipants((prev) => {
            const merged = new Set(prev);
            for (const m of data) {
              for (const p of m.participants) merged.add(p.name);
            }
            return Array.from(merged).sort((a, b) => a.localeCompare(b));
          });
        }
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : "Unable to reach the Fireflies backend API.";
        setErrorMsg(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [searchFromUrl, participantFilter, dateFrom, dateTo, sort]
  );

  useEffect(() => {
    let active = true;
    meetingsApi
      .list({
        search: searchFromUrl,
        participant: participantFilter,
        date_from: dateFrom,
        date_to: dateTo,
        sort,
      })
      .then((data) => {
        if (!active) return;
        setMeetings(data);
        setErrorMsg(null);
        setAllKnownParticipants((prev) => {
          const base =
            !searchFromUrl && !participantFilter && !dateFrom && !dateTo
              ? new Set<string>()
              : new Set(prev);
          for (const m of data) {
            for (const p of m.participants) base.add(p.name);
          }
          return Array.from(base).sort((a, b) => a.localeCompare(b));
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : "Unable to reach the Fireflies backend API.";
        setErrorMsg(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchFromUrl, participantFilter, dateFrom, dateTo, sort]);

  useEffect(() => {
    const handleChanged = () => {
      void loadMeetings({ showLoading: true });
    };
    window.addEventListener("fireflies:meetings-changed", handleChanged);
    return () =>
      window.removeEventListener("fireflies:meetings-changed", handleChanged);
  }, [loadMeetings]);

  const clearAllFilters = () => {
    setParticipantFilter("");
    setDateFrom("");
    setDateTo("");
    setSort("newest");
    if (searchFromUrl) {
      router.replace("/", { scroll: false });
    }
  };

  const handleMeetingUpdated = (updated: MeetingDetail) => {
    setMeetings((prev) =>
      prev.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              title: updated.title,
              participants: updated.participants,
              updated_at: updated.updated_at,
            }
          : item
      )
    );
  };

  const handleMeetingDeleted = (deletedId: string) => {
    setMeetings((prev) => prev.filter((item) => item.id !== deletedId));
  };

  const statsLabel = useMemo(() => {
    if (loading) return "Loading meetings...";
    if (meetings.length === 1) return "1 meeting";
    return `${meetings.length} meetings`;
  }, [loading, meetings.length]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Meetings
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {statsLabel}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Browse transcripts, AI summaries, chapters, and action items across your calls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadMeetings({ showLoading: true })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateMeeting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Upload Transcript
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        participants={allKnownParticipants}
        selectedParticipant={participantFilter}
        dateFrom={dateFrom}
        dateTo={dateTo}
        sort={sort}
        searchQuery={searchFromUrl}
        onParticipantChange={setParticipantFilter}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
        onSortChange={setSort}
        onClearAll={clearAllFilters}
      />

      {searchFromUrl && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2 text-xs text-indigo-900">
          <span>
            Showing results matching{" "}
            <strong className="font-semibold">&ldquo;{searchFromUrl}&rdquo;</strong>
          </span>
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-semibold text-indigo-700 hover:underline"
          >
            Reset
          </button>
        </div>
      )}

      {/* Meetings List / Skeletons / Empty States */}
      {loading ? (
        <div className="space-y-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-2/5 rounded bg-slate-200" />
                  <div className="h-3 w-3/5 rounded bg-slate-100" />
                  <div className="h-3 w-4/5 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-rose-700">{errorMsg}</p>
          <p className="mt-1 text-xs text-slate-500">
            Ensure FastAPI is running on port 8000 and refresh.
          </p>
          <button
            type="button"
            onClick={() => void loadMeetings({ showLoading: true })}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      ) : meetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            {searchFromUrl || participantFilter || dateFrom || dateTo ? (
              <SearchX className="h-6 w-6" />
            ) : (
              <AudioLines className="h-6 w-6" />
            )}
          </div>
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {searchFromUrl || participantFilter || dateFrom || dateTo
              ? "No meetings match your filters"
              : "No meetings yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {searchFromUrl || participantFilter || dateFrom || dateTo
              ? "Try adjusting your search keywords, participant filter, or date range."
              : "Upload a .txt, .vtt, or .json transcript or paste your meeting notes to generate summaries and action items."}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            {(searchFromUrl || participantFilter || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear All Filters
              </button>
            )}
            <button
              type="button"
              onClick={openCreateMeeting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              + New Meeting
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {meetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              onEdit={setEditingMeeting}
              onDelete={setDeletingMeeting}
            />
          ))}
        </div>
      )}

      <EditMeetingModal
        meeting={editingMeeting}
        onClose={() => setEditingMeeting(null)}
        onSaved={handleMeetingUpdated}
      />

      <DeleteMeetingModal
        meeting={deletingMeeting}
        onClose={() => setDeletingMeeting(null)}
        onDeleted={handleMeetingDeleted}
      />
    </div>
  );
}

export default function MeetingsLibraryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200" />
        </div>
      }
    >
      <MeetingsLibraryContent />
    </Suspense>
  );
}
