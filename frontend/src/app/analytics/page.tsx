"use client";

import Link from "next/link";
import { BarChart3, Lock, Sparkles, TrendingUp, Users } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <div className="relative flex h-full min-h-[540px] items-center justify-center overflow-hidden px-4 py-10">
      {/* Blurred Mock Analytics Preview Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto max-w-6xl select-none p-8 opacity-45 blur-[5px]"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-5">
            <div className="flex items-center gap-2 text-xs text-[var(--ff-text-muted)]">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span>Total Talk Time</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[var(--ff-text)]">
              42h 18m
            </p>
            <div className="mt-4 h-20 rounded-lg bg-[var(--ff-surface-2)]" />
          </div>

          <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-5">
            <div className="flex items-center gap-2 text-xs text-[var(--ff-text-muted)]">
              <Users className="h-4 w-4 text-[#A78BFA]" />
              <span>Average WPM</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[var(--ff-text)]">
              146 wpm
            </p>
            <div className="mt-4 h-20 rounded-lg bg-[var(--ff-surface-2)]" />
          </div>

          <div className="rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-5">
            <div className="flex items-center gap-2 text-xs text-[var(--ff-text-muted)]">
              <BarChart3 className="h-4 w-4 text-sky-400" />
              <span>Positive Sentiment</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[var(--ff-text)]">68%</p>
            <div className="mt-4 h-20 rounded-lg bg-[var(--ff-surface-2)]" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-56 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-5" />
          <div className="h-56 rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-5" />
        </div>
      </div>

      {/* Centered Upgrade Gate Card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--ff-border)] bg-[var(--ff-surface)]/95 p-7 text-center shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] text-[#A78BFA]">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="mt-4 text-lg font-semibold text-[var(--ff-text)]">
          Unlock Deal Intelligence &amp; Team Analytics
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--ff-text-secondary)]">
          Track talk-to-listen ratios, filler words, coaching scorecards, and
          sentiment trends across every team conversation.
        </p>

        <Link
          href="/upgrade"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6D28D9]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Upgrade now
        </Link>
      </div>
    </div>
  );
}
