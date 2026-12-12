"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AudioLines,
  Check,
  Hash,
  Lock,
  Plus,
  SearchX,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { AskFredPanel } from "@/components/meetings/AskFredPanel";
import { DeleteMeetingModal } from "@/components/meetings/DeleteMeetingModal";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { FilterBar, type OwnershipTab } from "@/components/meetings/FilterBar";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { ApiError, meetingsApi } from "@/lib/api";
import type { MeetingDetail, MeetingListItem } from "@/types/meeting";

function groupMeetingsByDate(items: MeetingListItem[]): Array<{
  label: "Today" | "This Week" | "Earlier";
  meetings: MeetingListItem[];
}> {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const today: MeetingListItem[] = [];
  const thisWeek: MeetingListItem[] = [];
  const earlier: MeetingListItem[] = [];

  for (const m of items) {
    const d = new Date(m.date);
    if (Number.isNaN(d.getTime())) {
      earlier.push(m);
      continue;
    }
    const startOfMeetingDay = new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate()
    ).getTime();
    const diffDays = Math.floor((startOfToday - startOfMeetingDay) / dayMs);
    if (diffDays <= 0) {
      today.push(m);
    } else if (diffDays <= 6) {
      thisWeek.push(m);
    } else {
      earlier.push(m);
    }
  }

  return [
    { label: "Today" as const, meetings: today },
    { label: "This Week" as const, meetings: thisWeek },
    { label: "Earlier" as const, meetings: earlier },
  ].filter((g) => g.meetings.length > 0);
}

function MeetingsLibraryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchFromUrl = searchParams.get("search") ?? "";
  const {
    openCreateMeeting,
    openComingSoon,
    openFeedbackModal,
    libraryView,
    setLibraryView,
    channels,
    activeChannelId,
    setActiveChannelId,
    toggleMeetingInChannel,
    setMeetingCount,
  } = useWorkspaceModals();

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [allKnownParticipants, setAllKnownParticipants] = useState<string[]>([]);
  const [ownership, setOwnership] = useState<OwnershipTab>("hosted");
  const [participantFilter, setParticipantFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<MeetingListItem | null>(
    null
  );
  const [deletingMeeting, setDeletingMeeting] = useState<MeetingListItem | null>(
    null
  );
  const [channelPickerOpen, setChannelPickerOpen] = useState(false);
  const channelPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        channelPickerRef.current &&
        !channelPickerRef.current.contains(e.target as Node)
      ) {
        setChannelPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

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
        setMeetingCount(data.length);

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
    [searchFromUrl, participantFilter, dateFrom, dateTo, sort, setMeetingCount]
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
        setMeetingCount(data.length);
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
  }, [searchFromUrl, participantFilter, dateFrom, dateTo, sort, setMeetingCount]);

  useEffect(() => {
    const handleChanged = () => {
      void loadMeetings({ showLoading: true });
    };
    window.addEventListener("fireflies:meetings-changed", handleChanged);
    return () =>
      window.removeEventListener("fireflies:meetings-changed", handleChanged);
  }, [loadMeetings]);

  const handleInlineSearch = (val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val.trim()) next.set("search", val);
    else next.delete("search");
    const qs = next.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  };

  const clearAllFilters = () => {
    setParticipantFilter("");
    setDateFrom("");
    setDateTo("");
    setSort("newest");
    setOwnership("hosted");
    setLibraryView("my");
    setActiveChannelId(null);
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
    setMeetings((prev) => {
      const next = prev.filter((item) => item.id !== deletedId);
      setMeetingCount(next.length);
      return next;
    });
  };

  const activeChannel = useMemo(
    () => channels.find((ch) => ch.id === activeChannelId) ?? null,
    [channels, activeChannelId]
  );

  const displayedMeetings = useMemo(() => {
    if (activeChannel) {
      const idSet = new Set(activeChannel.meetingIds);
      return meetings.filter((m) => idSet.has(m.id));
    }
    if (libraryView === "all" || ownership === "hosted") {
      return meetings;
    }
    return meetings.filter(
      (m) =>
        m.participants.length > 0 &&
        m.participants[0].name.toLowerCase() !== "alex rivera"
    );
  }, [meetings, ownership, libraryView, activeChannel]);

  const groupedMeetings = useMemo(
    () => groupMeetingsByDate(displayedMeetings),
    [displayedMeetings]
  );

  return (
    <div className="flex h-full overflow-hidden">
      {/* Center Library Column */}
      <div className="h-full min-w-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="space-y-4">
          {activeChannel ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ff-border-row)] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ff-accent-soft)] text-[#A78BFA]">
                  <Hash className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-[var(--ff-text)]">
                  {activeChannel.name}
                </h2>
                {activeChannel.isPrivate && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--ff-text-muted)]">
                    <Lock className="h-2.5 w-2.5" />
                    Private
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openComingSoon({
                      title: "Channel Auto-Rules",
                      badgeText: "Coming Soon",
                      description: `Automatically route future calls matching keywords or participants into #${activeChannel.name}.`,
                    })
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-3 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Set up auto-rules
                </button>

                <div className="relative" ref={channelPickerRef}>
                  <button
                    type="button"
                    onClick={() => setChannelPickerOpen((p) => !p)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 text-xs font-medium text-white transition hover:bg-[#6D28D9]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Meetings
                  </button>

                  {channelPickerOpen && (
                    <div className="absolute right-0 z-30 mt-1.5 w-72 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-2 shadow-2xl">
                      <p className="px-2 py-1 text-[11px] font-semibold text-[var(--ff-text-secondary)]">
                        Assign meetings to #{activeChannel.name}
                      </p>
                      <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">
                        {meetings.map((m) => {
                          const checked = activeChannel.meetingIds.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                toggleMeetingInChannel(activeChannel.id, m.id)
                              }
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-[var(--ff-surface-2)]"
                            >
                              <span className="truncate text-[var(--ff-text)]">
                                {m.title}
                              </span>
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  checked
                                    ? "border-[#7C3AED] bg-[#7C3AED] text-white"
                                    : "border-[var(--ff-border)]"
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <FilterBar
              ownership={ownership}
              onOwnershipChange={(tab) => {
                setOwnership(tab);
                if (tab === "shared") setLibraryView("my");
              }}
              participants={allKnownParticipants}
              selectedParticipant={participantFilter}
              dateFrom={dateFrom}
              dateTo={dateTo}
              sort={sort}
              searchQuery={searchFromUrl}
              onSearchChange={handleInlineSearch}
              onParticipantChange={setParticipantFilter}
              onDateFromChange={setDateFrom}
              onDateToChange={setDateTo}
              onSortChange={setSort}
              onClearAll={clearAllFilters}
            />
          )}

          {searchFromUrl && !activeChannel && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] px-4 py-2 text-xs text-[var(--ff-accent-soft-text)]">
              <span>
                Showing results matching{" "}
                <strong className="font-semibold">
                  &ldquo;{searchFromUrl}&rdquo;
                </strong>
              </span>
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-semibold hover:underline"
              >
                Reset
              </button>
            </div>
          )}

          {/* Meetings List / Skeletons / Empty States */}
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="flex h-[68px] animate-pulse items-center gap-3.5 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] px-4"
                >
                  <div className="h-8 w-8 shrink-0 rounded-md bg-[var(--ff-surface-2)]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/5 rounded bg-[var(--ff-surface-2)]" />
                    <div className="h-3 w-3/5 rounded bg-[var(--ff-surface-2)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl border border-rose-500/30 bg-[var(--ff-surface)] p-10 text-center">
              <p className="text-sm font-semibold text-rose-400">{errorMsg}</p>
              <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                Ensure FastAPI is running on port 8000 and refresh.
              </p>
              <button
                type="button"
                onClick={() => void loadMeetings({ showLoading: true })}
                className="mt-4 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
              >
                Retry
              </button>
            </div>
          ) : displayedMeetings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--ff-border)] bg-[var(--ff-surface)] px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--ff-accent-soft)] text-[var(--ff-accent-soft-text)]">
                {activeChannel ? (
                  <Hash className="h-6 w-6" />
                ) : searchFromUrl || participantFilter || dateFrom || dateTo ? (
                  <SearchX className="h-6 w-6" />
                ) : (
                  <AudioLines className="h-6 w-6" />
                )}
              </div>
              <h2 className="mt-3 text-sm font-semibold text-[var(--ff-text)]">
                {activeChannel
                  ? `No meetings in #${activeChannel.name} yet`
                  : searchFromUrl || participantFilter || dateFrom || dateTo
                    ? "No meetings match your filters"
                    : "No meetings in this view"}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                {activeChannel
                  ? "Assign existing meetings or set up auto-rules to organize conversations in this channel."
                  : searchFromUrl || participantFilter || dateFrom || dateTo
                    ? "Try adjusting your search keywords, participant filter, or date range."
                    : "Upload a .txt, .vtt, or .json transcript or paste your meeting notes to generate summaries and action items."}
              </p>
              <div className="mt-5 flex justify-center gap-2.5">
                {activeChannel ? (
                  <button
                    type="button"
                    onClick={() => setChannelPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Meetings
                  </button>
                ) : (
                  <>
                    {(searchFromUrl ||
                      participantFilter ||
                      dateFrom ||
                      dateTo ||
                      ownership === "shared") && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="rounded-lg border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-4 py-2 text-xs font-semibold text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                      >
                        Clear Filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreateMeeting}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Capture
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-5">
                {groupedMeetings.map((group, groupIdx) => (
                  <section key={group.label} className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <h2 className="text-xs font-medium text-[var(--ff-text-muted)]">
                        {group.label}
                      </h2>
                      {groupIdx === 0 && (
                        <button
                          type="button"
                          onClick={() => openFeedbackModal(5)}
                          className="text-xs font-medium text-[var(--ff-text-muted)] transition hover:text-[var(--ff-text)]"
                        >
                          Feedback
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {group.meetings.map((meeting) => (
                        <MeetingCard
                          key={meeting.id}
                          meeting={meeting}
                          onEdit={setEditingMeeting}
                          onDelete={setDeletingMeeting}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <p className="py-5 text-center text-xs text-[var(--ff-text-muted)]">
                You&apos;ve reached the end of your meetings.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Right Ask Fred Panel */}
      <AskFredPanel meetings={meetings} onOpenComingSoon={openComingSoon} />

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
        <div className="px-6 py-6">
          <div className="h-9 w-56 animate-pulse rounded-lg bg-[var(--ff-surface)]" />
        </div>
      }
    >
      <MeetingsLibraryContent />
    </Suspense>
  );
}
