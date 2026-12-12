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
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ff-text)]">
              Team &amp; Channels
            </h1>
            <span className="rounded-full border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ff-accent-soft-text)]">
              Coming Soon
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--ff-text-secondary)]">
            Manage workspace members, shared meeting channels, and access roles.
          </p>
        </div>

        <button
          type="button"
          onClick={triggerTeamSoon}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#6D28D9]"
        >
          <UserPlus className="h-4 w-4" />
          Invite Teammate
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-[var(--ff-accent-soft-border)] bg-[var(--ff-accent-soft)] p-4 text-xs text-[var(--ff-accent-soft-text)]">
        <Users className="h-5 w-5 shrink-0" />
        <span>
          Multi-user team management and live collaboration permissions are mocked
          as a placeholder preview. All meetings are currently accessible in your
          local workspace.
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] shadow-2xs">
        <div className="border-b border-[var(--ff-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ff-text)]">
            Workspace Roster ({TEAM_MEMBERS.length})
          </h2>
        </div>

        <ul className="divide-y divide-[var(--ff-border)]">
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
                  <p className="text-sm font-semibold text-[var(--ff-text)]">
                    {member.name}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--ff-text-secondary)]">
                    <Mail className="h-3 w-3 text-[var(--ff-text-muted)]" />
                    {member.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-3 py-1 text-xs font-medium text-[var(--ff-text-secondary)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A78BFA]" />
                  {member.role}
                </span>
                <button
                  type="button"
                  onClick={triggerTeamSoon}
                  className="rounded-lg border border-[var(--ff-border)] bg-[var(--ff-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:border-[var(--ff-accent)]"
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
