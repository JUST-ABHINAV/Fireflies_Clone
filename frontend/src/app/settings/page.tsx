"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  Bot,
  CreditCard,
  Globe,
  KeyRound,
  Moon,
  Shield,
  Sparkles,
  Sun,
  User,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useThemeMode } from "@/lib/theme";

type SettingsSection =
  | "language"
  | "recording"
  | "ai"
  | "mcp"
  | "billing"
  | "account";

interface RecordingSettingsState {
  autoRecord: boolean;
  captureVideo: boolean;
  meetingLanguage: string;
  autoDelete: string;
}

const SETTINGS_KEY = "fireflies-recording-settings";
const DEFAULT_SETTINGS: RecordingSettingsState = {
  autoRecord: true,
  captureVideo: false,
  meetingLanguage: "English (US)",
  autoDelete: "Never",
};

const listeners = new Set<() => void>();
let cachedRawSettings: string | null = null;
let cachedParsedSettings: RecordingSettingsState = DEFAULT_SETTINGS;

function readSettingsSnapshot(): RecordingSettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === cachedRawSettings) return cachedParsedSettings;
    cachedRawSettings = raw;
    if (!raw) {
      cachedParsedSettings = DEFAULT_SETTINGS;
      return cachedParsedSettings;
    }
    cachedParsedSettings = {
      ...DEFAULT_SETTINGS,
      ...(JSON.parse(raw) as Partial<RecordingSettingsState>),
    };
    return cachedParsedSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function subscribeSettings(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_KEY) cb();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSettingsServerSnapshot(): RecordingSettingsState {
  return DEFAULT_SETTINGS;
}

function writeSettings(next: RecordingSettingsState) {
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawSettings = serialized;
    cachedParsedSettings = next;
    try {
      window.localStorage.setItem(SETTINGS_KEY, serialized);
    } catch {
      // Ignore storage failures
    }
  }
  listeners.forEach((cb) => cb());
}

const MENU_ITEMS: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof Globe;
}> = [
  { id: "language", label: "Language & Appearance", icon: Globe },
  { id: "recording", label: "Recording & Privacy", icon: Video },
  { id: "ai", label: "AI Settings", icon: Sparkles },
  { id: "mcp", label: "MCP & API", icon: KeyRound },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "account", label: "Account", icon: User },
];

export default function SettingsPage() {
  const { theme, setTheme } = useThemeMode();
  const settings = useSyncExternalStore(
    subscribeSettings,
    readSettingsSnapshot,
    getSettingsServerSnapshot
  );

  const [scope, setScope] = useState<"personal" | "team">("personal");
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("recording");

  const updateSettings = (patch: Partial<RecordingSettingsState>) => {
    writeSettings({ ...settings, ...patch });
    toast.success("Preference saved locally");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 md:flex-row">
        {/* Left Settings Menu */}
        <aside className="w-full shrink-0 space-y-4 md:w-60">
          <div className="grid grid-cols-2 rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-0.5">
            <button
              type="button"
              onClick={() => setScope("personal")}
              className={`rounded-md py-1.5 text-xs font-medium transition ${
                scope === "personal"
                  ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                  : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              }`}
            >
              Personal
            </button>
            <button
              type="button"
              onClick={() => setScope("team")}
              className={`rounded-md py-1.5 text-xs font-medium transition ${
                scope === "team"
                  ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                  : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
              }`}
            >
              Team
            </button>
          </div>

          <nav className="space-y-1" aria-label="Settings sections">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                    active
                      ? "bg-[var(--ff-active-pill)] text-[var(--ff-accent-soft-text)]"
                      : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Panel */}
        <div className="min-w-0 flex-1 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-6">
          {activeSection === "recording" && (
            <div className="space-y-5">
              <div className="border-b border-[var(--ff-border-row)] pb-4">
                <h1 className="text-base font-semibold text-[var(--ff-text)]">
                  Recording
                </h1>
                <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                  Configure how Fred joins and captures {scope} calendar calls.
                  Live meeting capture is a placeholder in this offline demo.
                </p>
              </div>

              {/* Auto-record meetings */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--ff-text)]">
                    Auto-record meetings
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ff-text-secondary)]">
                    Automatically send Fred Notetaker to scheduled calendar
                    events with video links.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autoRecord}
                  aria-label="Auto-record meetings"
                  onClick={() =>
                    updateSettings({ autoRecord: !settings.autoRecord })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    settings.autoRecord
                      ? "bg-[#7C3AED]"
                      : "bg-[var(--ff-track-empty)]"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      settings.autoRecord ? "translate-x-4.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Capture meeting video */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--ff-text)]">
                    Capture meeting video
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ff-text-secondary)]">
                    Record screen share and speaker video alongside audio
                    (requires Business or Enterprise plan).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.captureVideo}
                  aria-label="Capture meeting video"
                  onClick={() =>
                    updateSettings({ captureVideo: !settings.captureVideo })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    settings.captureVideo
                      ? "bg-[#7C3AED]"
                      : "bg-[var(--ff-track-empty)]"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      settings.captureVideo
                        ? "translate-x-4.5"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Meeting language & Auto-delete */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                  <label className="block text-xs font-semibold text-[var(--ff-text)]">
                    Meeting language
                  </label>
                  <p className="mt-0.5 text-[11px] text-[var(--ff-text-secondary)]">
                    Default spoken language for transcription.
                  </p>
                  <select
                    value={settings.meetingLanguage}
                    onChange={(e) =>
                      updateSettings({ meetingLanguage: e.target.value })
                    }
                    aria-label="Meeting language"
                    className="mt-2.5 w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                  >
                    <option value="English (US)">English (US)</option>
                    <option value="English (India)">English (India)</option>
                    <option value="English (UK)">English (UK)</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                  </select>
                </div>

                <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                  <label className="block text-xs font-semibold text-[var(--ff-text)]">
                    Auto-delete meetings
                  </label>
                  <p className="mt-0.5 text-[11px] text-[var(--ff-text-secondary)]">
                    Retention policy for archived call recordings.
                  </p>
                  <select
                    value={settings.autoDelete}
                    onChange={(e) =>
                      updateSettings({ autoDelete: e.target.value })
                    }
                    aria-label="Auto-delete meetings"
                    className="mt-2.5 w-full rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-input-bg)] px-3 py-1.5 text-xs text-[var(--ff-text)] focus:border-[var(--ff-accent)] focus:outline-none"
                  >
                    <option value="Never">Never</option>
                    <option value="After 30 days">After 30 days</option>
                    <option value="After 90 days">After 90 days</option>
                    <option value="After 1 year">After 1 year</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeSection === "language" && (
            <div className="space-y-5">
              <div className="border-b border-[var(--ff-border-row)] pb-4">
                <h1 className="text-base font-semibold text-[var(--ff-text)]">
                  Language &amp; Appearance
                </h1>
                <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                  Switch between Fireflies Dark Obsidian and Light themes.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                    theme === "dark"
                      ? "border-[#7C3AED] bg-[var(--ff-accent-soft)]"
                      : "border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] hover:border-[var(--ff-accent)]"
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16161B] text-zinc-200">
                    <Moon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--ff-text)]">
                      Dark Mode
                    </p>
                    <p className="text-[11px] text-[var(--ff-text-secondary)]">
                      Obsidian workspace palette
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                    theme === "light"
                      ? "border-[#7C3AED] bg-[var(--ff-accent-soft)]"
                      : "border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] hover:border-[var(--ff-accent)]"
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                    <Sun className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--ff-text)]">
                      Light Mode
                    </p>
                    <p className="text-[11px] text-[var(--ff-text-secondary)]">
                      High-clarity daylight palette
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {activeSection === "account" && (
            <div className="space-y-5">
              <div className="border-b border-[var(--ff-border-row)] pb-4">
                <h1 className="text-base font-semibold text-[var(--ff-text)]">
                  Account
                </h1>
                <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                  Default logged-in workspace member profile.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--ff-avatar-rail-border)] bg-[var(--ff-avatar-rail-bg)] text-sm font-bold text-[var(--ff-avatar-rail-text)]">
                    AR
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--ff-text)]">
                      Alex Rivera
                    </p>
                    <p className="text-xs text-[var(--ff-text-secondary)]">
                      alex.rivera@company.com
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                  <Shield className="h-3.5 w-3.5" />
                  Local Session
                </span>
              </div>
            </div>
          )}

          {(activeSection === "ai" ||
            activeSection === "mcp" ||
            activeSection === "billing") && (
            <div className="space-y-4">
              <div className="border-b border-[var(--ff-border-row)] pb-4">
                <h1 className="text-base font-semibold text-[var(--ff-text)]">
                  {MENU_ITEMS.find((m) => m.id === activeSection)?.label}
                </h1>
                <p className="mt-1 text-xs text-[var(--ff-text-secondary)]">
                  Workspace configuration preview for Alex Rivera
                  (alex.rivera@company.com).
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-detail-surface)] p-4">
                <Bot className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
                <div className="text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                  {activeSection === "billing" ? (
                    <div className="space-y-3">
                      <p>
                        You are currently on the{" "}
                        <strong className="text-[var(--ff-text)]">Free</strong>{" "}
                        plan (demo mode).
                      </p>
                      <Link
                        href="/upgrade"
                        className="inline-flex rounded-lg bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                      >
                        View Plans
                      </Link>
                    </div>
                  ) : (
                    <p>
                      Advanced AI Super Summaries, API keys, and MCP endpoints
                      are mocked in this local build.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
