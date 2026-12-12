"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  User,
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

  const completedCount = items.filter((i) => i.is_completed).length;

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
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Action Items</h3>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
            {completedCount}/{items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Task
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="mt-3 space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3"
        >
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Describe the follow-up task..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              list={`assignees-${meetingId}`}
              value={newAssignee}
              onChange={(e) => setNewAssignee(e.target.value)}
              placeholder="Assignee (optional)"
              className="flex-1 min-w-[130px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
            />
            <datalist id={`assignees-${meetingId}`}>
              {participants.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
              <input
                type="checkbox"
                checked={attachTimestamp}
                onChange={(e) => setAttachTimestamp(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Tag {formatTimestamp(currentTime)}</span>
            </label>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {creating && <Loader2 className="h-3 w-3 animate-spin" />}
              Save Task
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">
          No action items recorded yet. Click &ldquo;Add Task&rdquo; to create one.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isBusy = busyId === item.id;

            return (
              <li
                key={item.id}
                className={`group rounded-xl border p-3 transition ${
                  item.is_completed
                    ? "border-slate-100 bg-slate-50/70"
                    : "border-slate-200 bg-white hover:border-indigo-200"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        list={`assignees-edit-${meetingId}`}
                        value={editAssignee}
                        onChange={(e) => setEditAssignee(e.target.value)}
                        placeholder="Assignee"
                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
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
                      className="mt-0.5 shrink-0 text-slate-400 transition hover:text-indigo-600"
                      aria-label={
                        item.is_completed
                          ? "Mark action item incomplete"
                          : "Mark action item complete"
                      }
                    >
                      {item.is_completed ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                      ) : (
                        <Circle className="h-4.5 w-4.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs leading-relaxed ${
                          item.is_completed
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {item.text}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {item.assignee && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            <User className="h-3 w-3 text-slate-400" />
                            {item.assignee}
                          </span>
                        )}
                        {item.timestamp !== null && (
                          <button
                            type="button"
                            onClick={() => onSeek(item.timestamp as number)}
                            className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100"
                            title="Jump audio to this moment"
                          >
                            <Clock className="h-3 w-3" />
                            {formatTimestamp(item.timestamp)}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startEditing(item)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                        aria-label="Edit action item"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(item.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete action item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
