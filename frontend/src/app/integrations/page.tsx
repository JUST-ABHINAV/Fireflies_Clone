"use client";

import { Blocks, Calendar, MessageSquare, Share2, Video } from "lucide-react";
import { useWorkspaceModals } from "@/components/layout/AppShell";

const INTEGRATIONS = [
  {
    name: "Zoom",
    category: "Video Conferencing",
    description: "Auto-join Zoom meetings with Fred Notetaker and import cloud recordings.",
    icon: Video,
    color: "bg-blue-50 text-blue-600",
  },
  {
    name: "Google Meet",
    category: "Video Conferencing",
    description: "Capture Google Meet calls directly from your Google Calendar events.",
    icon: Video,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    name: "Microsoft Teams",
    category: "Video Conferencing",
    description: "Record and transcribe Teams calls with automatic speaker diarization.",
    icon: Video,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    name: "Google Calendar",
    category: "Calendar Sync",
    description: "Sync upcoming invites so Fireflies knows which meetings to attend.",
    icon: Calendar,
    color: "bg-amber-50 text-amber-600",
  },
  {
    name: "Slack",
    category: "Team Messaging",
    description: "Post AI meeting summaries and action items straight to #product or #sales.",
    icon: MessageSquare,
    color: "bg-violet-50 text-violet-600",
  },
  {
    name: "HubSpot & Salesforce CRM",
    category: "CRM Automation",
    description: "Log call notes, transcripts, and follow-up tasks under deal records.",
    icon: Share2,
    color: "bg-rose-50 text-rose-600",
  },
];

export default function IntegrationsPage() {
  const { openComingSoon } = useWorkspaceModals();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Integrations
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              Coming Soon
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Connect calendars, video conferencing apps, and CRMs to automate your meeting workflow.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {INTEGRATIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-indigo-200"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    Coming Soon
                  </span>
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  {item.name}
                </h2>
                <p className="text-[11px] font-medium text-indigo-600">
                  {item.category}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  openComingSoon({
                    title: `${item.name} Integration`,
                    badgeText: "Coming Soon",
                    description: `OAuth connection for ${item.name} is mocked in this local assignment build. Use "+ New Meeting" to upload or paste transcripts directly.`,
                  })
                }
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Blocks className="h-3.5 w-3.5" />
                Connect {item.name}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
