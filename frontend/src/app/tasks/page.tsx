"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Search,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError, actionItemsApi, meetingsApi } from "@/lib/api";
import type { ActionItem } from "@/types/meeting";

interface AggregatedTask {
  meetingId: string;
  meetingTitle: string;
  item: ActionItem;
}

export default function TasksManagerPage() {
  const [tasks, setTasks] = useState<AggregatedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "completed">("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    meetingsApi
      .list({ sort: "newest" })
      .then((list) => Promise.all(list.map((m) => meetingsApi.get(m.id))))
      .then((details) => {
        if (!active) return;
        const aggregated: AggregatedTask[] = [];
        for (const d of details) {
          for (const item of d.action_items) {
            aggregated.push({
              meetingId: d.id,
              meetingTitle: d.title,
              item,
            });
          }
        }
        setTasks(aggregated);
      })
      .catch((err: unknown) => {
        if (!active) return;
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load tasks."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (entry: AggregatedTask) => {
    setBusyId(entry.item.id);
    const nextCompleted = !entry.item.is_completed;
    try {
      const updated = await actionItemsApi.update(entry.item.id, {
        is_completed: nextCompleted,
      });
      setTasks((prev) =>
        prev.map((row) =>
          row.item.id === entry.item.id ? { ...row, item: updated } : row
        )
      );
      toast.success(
        nextCompleted ? "Task marked completed" : "Task reopened"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update task."
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((row) => {
      if (filter === "open" && row.item.is_completed) return false;
      if (filter === "completed" && !row.item.is_completed) return false;
      if (!q) return true;
      return (
        row.item.text.toLowerCase().includes(q) ||
        row.meetingTitle.toLowerCase().includes(q) ||
        (row.item.assignee || "").toLowerCase().includes(q)
      );
    });
  }, [tasks, filter, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[var(--ff-text)]">
            Task Manager
          </h1>
          <p className="mt-0.5 text-xs text-[var(--ff-text-secondary)]">
            All action items aggregated across your recorded meetings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-0.5">
            {(["all", "open", "completed"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition ${
                  filter === key
                    ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)]"
                    : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <div className="relative w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ff-text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks..."
              aria-label="Filter tasks"
              className="w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ff-text-muted)]">
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ff-border-row)]">
              {loading ? (
                [1, 2, 3, 4].map((n) => (
                  <tr key={n}>
                    <td colSpan={4} className="px-4 py-3.5">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--ff-surface-2)]" />
                    </td>
                  </tr>
                ))
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-12 text-center text-xs text-[var(--ff-text-muted)]"
                  >
                    No action items match this view.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((row) => (
                  <tr
                    key={row.item.id}
                    className="transition hover:bg-[var(--ff-row-hover)]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          disabled={busyId === row.item.id}
                          onClick={() => void handleToggle(row)}
                          aria-label={
                            row.item.is_completed
                              ? "Mark incomplete"
                              : "Mark complete"
                          }
                          className="mt-0.5 shrink-0 text-[var(--ff-text-muted)] transition hover:text-[#A78BFA]"
                        >
                          {row.item.is_completed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <span
                          className={
                            row.item.is_completed
                              ? "text-[var(--ff-text-muted)] line-through"
                              : "font-medium text-[var(--ff-text)]"
                          }
                        >
                          {row.item.text}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Link
                        href={`/meetings/${row.meetingId}`}
                        className="inline-flex max-w-[220px] items-center gap-1 truncate text-[#A78BFA] hover:underline"
                      >
                        <span className="truncate">{row.meetingTitle}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </Link>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          row.item.is_completed
                            ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                            : "border border-amber-500/30 bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        {row.item.is_completed ? "Completed" : "Open"}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-[var(--ff-text-secondary)]">
                        <User className="h-3 w-3 text-[var(--ff-text-muted)]" />
                        {row.item.assignee || "Unassigned"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
