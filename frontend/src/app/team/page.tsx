"use client";

import { Mail, ShieldCheck, UserPlus, Users } from "lucide-react";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { getInitials } from "@/lib/utils";

const TEAM_MEMBERS = [
  {
    name: "Alex Rivera",
    email: "alex.rivera@fireflies-clone.io",
    role: "Workspace Owner",
    color: "#6366F1",
  },
  {
    name: "Maya Lin",
    email: "maya.lin@fireflies-clone.io",
    role: "Product Engineering",
    color: "#EC4899",
  },
  {
    name: "Jordan Patel",
    email: "jordan.patel@fireflies-clone.io",
    role: "Product Marketing",
    color: "#10B981",
  },
  {
    name: "Samira Khan",
    email: "samira.khan@fireflies-clone.io",
    role: "Platform Architecture",
    color: "#7C3AED",
  },
];

export default function TeamPage() {
  const { openComingSoon } = useWorkspaceModals();

  const triggerTeamSoon = () =>
    openComingSoon({
      title: "Team Collaboration & Shared Channels",
      badgeText: "Coming Soon",
      description:
        "Invite teammates, configure private vs. shared meeting channels, and collaborate with inline transcript comments in an upcoming release.",
    });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Team &amp; Channels
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              Coming Soon
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Manage workspace members, shared meeting channels, and access roles.
          </p>
        </div>

        <button
          type="button"
          onClick={triggerTeamSoon}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          <UserPlus className="h-4 w-4" />
          Invite Teammate
        </button>
      </div>

      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-900 flex items-center gap-3">
        <Users className="h-5 w-5 shrink-0 text-indigo-600" />
        <span>
          Multi-user team management and live collaboration permissions are mocked as
          a placeholder preview. All meetings are currently accessible in your local
          workspace.
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Workspace Roster ({TEAM_MEMBERS.length})
          </h2>
        </div>

        <ul className="divide-y divide-slate-100">
          {TEAM_MEMBERS.map((member) => (
            <li
              key={member.email}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: member.color }}
                >
                  {getInitials(member.name)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {member.name}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Mail className="h-3 w-3 text-slate-400" />
                    {member.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  {member.role}
                </span>
                <button
                  type="button"
                  onClick={triggerTeamSoon}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Manage
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
