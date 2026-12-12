"use client";

import { useState } from "react";
import { Bell, Globe, Shield, Sparkles, User } from "lucide-react";
import { useWorkspaceModals } from "@/components/layout/AppShell";

export default function SettingsPage() {
  const { openComingSoon } = useWorkspaceModals();
  const [autoJoinMode, setAutoJoinMode] = useState("Only meetings I host");
  const [language, setLanguage] = useState("English (US)");
  const [digestEnabled, setDigestEnabled] = useState(true);

  const handleSavePreview = () => {
    openComingSoon({
      title: "Persistent Workspace Preferences",
      badgeText: "Coming Soon",
      description:
        "Account authentication and persistent user preferences are mocked for the default demo user (Alex Rivera).",
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Workspace Settings
          </h1>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            Coming Soon
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Profile details and mocked preferences for your Fireflies.ai demo account.
        </p>
      </div>

      {/* Logged-in Profile Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-lg font-bold text-white shadow-sm">
              AR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Alex Rivera
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  <Sparkles className="h-3 w-3" />
                  Pro Plan (Demo)
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                alex.rivera@fireflies-clone.io · Default Logged-In User
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Shield className="h-3.5 w-3.5" />
            Local Session Active
          </span>
        </div>
      </section>

      {/* Mocked Preferences */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <User className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Meeting Assistant Preferences (Mocked)
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              Default Transcription Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
            >
              <option>English (US)</option>
              <option>English (UK)</option>
              <option>Spanish</option>
              <option>French</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-slate-400" />
              Auto-Join Calendar Rules
            </label>
            <select
              value={autoJoinMode}
              onChange={(e) => setAutoJoinMode(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
            >
              <option>Only meetings I host</option>
              <option>All calendar meetings with video links</option>
              <option>Manual invite only</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 cursor-pointer">
          <div className="flex items-center gap-3">
            <Bell className="h-4 w-4 text-indigo-600" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Email Summary Recaps
              </p>
              <p className="text-[11px] text-slate-500">
                Receive AI summary and action items after each call ends.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={digestEnabled}
            onChange={(e) => setDigestEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
        </label>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleSavePreview}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save Preferences
          </button>
        </div>
      </section>
    </div>
  );
}
