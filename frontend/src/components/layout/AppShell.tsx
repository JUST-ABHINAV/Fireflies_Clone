"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { Toaster } from "sonner";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";

interface ComingSoonConfig {
  title: string;
  description: string;
  badgeText?: string;
}

interface WorkspaceModalContextValue {
  openCreateMeeting: () => void;
  openComingSoon: (config: ComingSoonConfig) => void;
}

const WorkspaceModalContext = createContext<WorkspaceModalContextValue | null>(
  null
);

export function useWorkspaceModals(): WorkspaceModalContextValue {
  const ctx = useContext(WorkspaceModalContext);
  if (!ctx) {
    throw new Error("useWorkspaceModals must be used inside AppShell");
  }
  return ctx;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [comingSoon, setComingSoon] = useState<ComingSoonConfig | null>(null);

  const openCreateMeeting = useCallback(() => setCreateOpen(true), []);
  const openComingSoon = useCallback((config: ComingSoonConfig) => {
    setComingSoon(config);
  }, []);

  const handleOpenLiveBot = useCallback(() => {
    setComingSoon({
      title: "Live Meeting Notetaker Bot",
      badgeText: "Coming Soon",
      description:
        "Fred, the Fireflies.ai live call bot, automatically joins Zoom, Google Meet, and Microsoft Teams calls to record and transcribe in real time.",
    });
  }, []);

  return (
    <WorkspaceModalContext.Provider value={{ openCreateMeeting, openComingSoon }}>
      <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <Suspense
          fallback={
            <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block" />
          }
        >
          <Sidebar
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
            onOpenUploads={openCreateMeeting}
            onOpenLiveBot={handleOpenLiveBot}
          />
        </Suspense>

        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense
            fallback={
              <div className="h-16 border-b border-slate-200 bg-white px-6" />
            }
          >
            <TopNavbar
              onOpenMobileSidebar={() => setMobileOpen(true)}
              onOpenCreateModal={openCreateMeeting}
              onOpenLiveBot={handleOpenLiveBot}
            />
          </Suspense>

          <main className="flex-1">{children}</main>
        </div>
      </div>

      <CreateMeetingModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <ComingSoonModal
        isOpen={Boolean(comingSoon)}
        title={comingSoon?.title ?? ""}
        description={comingSoon?.description ?? ""}
        badgeText={comingSoon?.badgeText}
        onClose={() => setComingSoon(null)}
      />

      <Toaster position="bottom-right" richColors closeButton />
    </WorkspaceModalContext.Provider>
  );
}
