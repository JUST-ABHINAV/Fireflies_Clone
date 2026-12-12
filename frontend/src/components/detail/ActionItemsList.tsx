"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ApiError, actionItemsApi } from "@/lib/api";
import { formatTimestamp } from "@/lib/utils";
import type { ActionItem, Participant } from "@/types/meeting";

interface ActionItemsListProps {
  meetingId: string;
  items: ActionItem[];
  participants: Participant[];
  currentTime: number;
  onSeek: (seconds: number) => void;
  onItemsChange: (nextItems: ActionItem[]) => void;
}

export function ActionItemsList({
  meetingId,
  items,
  participants,
  currentTime,
  onSeek,
  onItemsChange,
}: ActionItemsListProps) {
  const [newText, setNewText] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [attachTimestamp, setAttachTimestamp] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const groupedItems = useMemo(() => {
    const groups = new Map<string, ActionItem[]>();
    for (const item of items) {
      const key = item.assignee?.trim() || "Unassigned";
      const list = groups.get(key);
      if (list) list.push(item);
      else groups.set(key, [item]);
    }
    return Array.from(groups.entries());
  }, [items]);

  const handleCopyTasks = () => {
    if (items.length === 0) {
      toast.info("No action items to copy.");
      return;
    }
    const text = groupedItems
      .map(([assignee, list]) => {
        const lines = list.map((item) => {
          const box = item.is_completed ? "[x]" : "[ ]";
          const ts =
            item.timestamp !== null ? ` (${formatTimestamp(item.timestamp)})` : "";
          return `  - ${box} ${item.text}${ts}`;
        });
        return `${assignee}\n${lines.join("\n")}`;
      })
      .join("\n\n");
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success("Action items copied to clipboard"))
      .catch(() => toast.error("Could not copy action items"));
  };

  const handleToggleComplete = async (item: ActionItem) => {
    setBusyId(item.id);
    const nextState = !item.is_completed;
    try {
      const updated = await actionItemsApi.update(item.id, {
        is_completed: nextState,
      });
      onItemsChange(items.map((i) => (i.id === item.id ? updated : i)));
      toast.success(
        nextState ? "Action item marked completed" : "Action item reopened"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update action item."
      );
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (item: ActionItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditAssignee(item.assignee ?? "");
  };

  const handleSaveEdit = async (itemId: number) => {
    const trimmed = editText.trim();
    if (!trimmed) {
      toast.error("Action item text cannot be empty.");
      return;
    }
    setBusyId(itemId);
    try {
      const updated = await actionItemsApi.update(itemId, {
        text: trimmed,
        assignee: editAssignee.trim() || null,
      });
      onItemsChange(items.map((i) => (i.id === itemId ? updated : i)));
      setEditingId(null);
      toast.success("Action item updated");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update action item."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (itemId: number) => {
    setBusyId(itemId);
    try {
      await actionItemsApi.remove(itemId);
      onItemsChange(items.filter((i) => i.id !== itemId));
      toast.success("Action item removed");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete action item."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) {
      toast.error("Enter an action item description.");
      return;
    }
    setCreating(true);
    try {
      const created = await actionItemsApi.create(meetingId, {
        text: trimmed,
        assignee: newAssignee.trim() || null,
        is_completed: false,
        timestamp: attachTimestamp ? Math.round(currentTime * 100) / 100 : null,
      });
      onItemsChange([...items, created]);
      setNewText("");
      setNewAssignee("");
      setAttachTimestamp(false);
      setShowAddForm(false);
      toast.success("Action item added");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to add action item."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section id="action-items-section" className="pt-2">
      {/* :: Action Items Heading Row */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-1.5">
          <GripVertical
            className="h-4 w-4 text-[var(--ff-text-muted)]"
            aria-hidden="true"
          />
          <h2 className="text-[15px] font-semibold text-[var(--ff-text)]">
            Action Items
          </h2>
          <span className="ml-1 rounded-full border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ff-text-secondary)]">
            {items.filter((i) => i.is_completed).length}/{items.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ff-text-secondary)] transition hover:border-[var(--ff-accent)] hover:text-[var(--ff-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
          <button
            type="button"
            onClick={handleCopyTasks}
            title="Copy Action Items"
            aria-label="Copy Action Items"
            className="rounded-md p-1.5 text-[var(--ff-text-muted)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="mb-4 space-y-2.5 rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-detail-surface)] p-3.5"
        >
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Describe the follow-up task..."
            className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-3 py-1.5 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              list={`assignees-${meetingId}`}
              value={newAssignee}
              onChange={(e) => setNewAssignee(e.target.value)}
              placeholder="Assignee (optional)"
              className="min-w-[140px] flex-1 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] placeholder:text-[var(--ff-text-muted)] focus:border-[var(--ff-accent)] focus:outline-none"
            />
            <datalist id={`assignees-${meetingId}`}>
              {participants.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1.5 text-[11px] text-[var(--ff-text-secondary)]">
              <input
                type="checkbox"
                checked={attachTimestamp}
                onChange={(e) => setAttachTimestamp(e.target.checked)}
                className="rounded border-[var(--ff-border)] accent-[#7C3AED]"
              />
              <span>Tag {formatTimestamp(currentTime)}</span>
            </label>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-3 py-1 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {creating && <Loader2 className="h-3 w-3 animate-spin" />}
              Save Task
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="pl-5 text-[13px] text-[var(--ff-text-muted)]">
          No action items recorded yet. Click &ldquo;+ Add Task&rdquo; to create one.
        </p>
      ) : (
        <div className="space-y-4 pl-5">
          {groupedItems.map(([assigneeName, groupTasks]) => (
            <div key={assigneeName} className="space-y-1.5">
              <h3 className="text-[13px] font-semibold text-[var(--ff-text)]">
                {assigneeName}
              </h3>

              <ul className="space-y-1">
                {groupTasks.map((item) => {
                  const isEditing = editingId === item.id;
                  const isBusy = busyId === item.id;

                  return (
                    <li
                      key={item.id}
                      className="group rounded-lg px-2 py-1.5 transition hover:bg-[var(--ff-detail-surface)]"
                    >
                      {isEditing ? (
                        <div className="space-y-2 py-1">
                          <input
                            type="text"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              list={`assignees-edit-${meetingId}`}
                              value={editAssignee}
                              onChange={(e) => setEditAssignee(e.target.value)}
                              placeholder="Assignee"
                              className="flex-1 rounded-lg border border-[var(--ff-border)] bg-[var(--ff-input-bg)] px-2.5 py-1 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                            />
                            <datalist id={`assignees-edit-${meetingId}`}>
                              {participants.map((p) => (
                                <option key={p.id} value={p.name} />
                              ))}
                            </datalist>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSaveEdit(item.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg p-1 text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)]"
                              aria-label="Cancel editing"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleComplete(item)}
                            className="mt-0.5 shrink-0 text-[var(--ff-text-muted)] transition hover:text-[#A78BFA]"
                            aria-label={
                              item.is_completed
                                ? "Mark action item incomplete"
                                : "Mark action item complete"
                            }
                          >
                            {item.is_completed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1 text-[13.5px] leading-relaxed">
                            <span
                              className={
                                item.is_completed
                                  ? "text-[var(--ff-text-muted)] line-through"
                                  : "text-[var(--ff-text-secondary)]"
                              }
                            >
                              {item.text}
                            </span>
                            {item.timestamp !== null && (
                              <button
                                type="button"
                                onClick={() => onSeek(item.timestamp as number)}
                                className="ml-1.5 inline-block font-mono text-[12px] font-medium text-[#A78BFA] hover:underline"
                                title="Jump audio to this moment"
                              >
                                ({formatTimestamp(item.timestamp)})
                              </button>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEditing(item)}
                              className="rounded p-1 text-[var(--ff-text-muted)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                              aria-label="Edit action item"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(item.id)}
                              className="rounded p-1 text-[var(--ff-text-muted)] hover:bg-rose-500/15 hover:text-rose-400"
                              aria-label="Delete action item"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
