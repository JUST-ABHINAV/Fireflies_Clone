"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { usePathname } from "next/navigation";
import { Toaster, toast } from "sonner";
import { FeedbackModal } from "@/components/detail/FeedbackModal";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { CreateChannelModal } from "@/components/layout/CreateChannelModal";
import { InviteTeammatesModal } from "@/components/layout/InviteTeammatesModal";
import { PromoBanner } from "@/components/layout/PromoBanner";
import {
  Sidebar,
  type LibraryChannelView,
} from "@/components/layout/Sidebar";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { useThemeMode } from "@/lib/theme";

interface ComingSoonConfig {
  title: string;
  description: string;
  badgeText?: string;
}

export interface MeetingChannel {
  id: string;
  name: string;
  isPrivate: boolean;
  meetingIds: string[];
}

const CHANNELS_KEY = "fireflies-channels";
const EMPTY_CHANNELS: MeetingChannel[] = [];
const channelListeners = new Set<() => void>();
let cachedRawChannels: string | null = null;
let cachedParsedChannels: MeetingChannel[] = EMPTY_CHANNELS;

function readChannelsSnapshot(): MeetingChannel[] {
  if (typeof window === "undefined") return EMPTY_CHANNELS;
  try {
    const raw = window.localStorage.getItem(CHANNELS_KEY);
    if (raw === cachedRawChannels) {
      return cachedParsedChannels;
    }
    cachedRawChannels = raw;
    if (!raw) {
      cachedParsedChannels = EMPTY_CHANNELS;
      return cachedParsedChannels;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsedChannels = Array.isArray(parsed)
      ? (parsed as MeetingChannel[])
      : EMPTY_CHANNELS;
    return cachedParsedChannels;
  } catch {
    return EMPTY_CHANNELS;
  }
}

function subscribeChannels(cb: () => void): () => void {
  channelListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CHANNELS_KEY) cb();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    channelListeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getChannelsServerSnapshot(): MeetingChannel[] {
  return EMPTY_CHANNELS;
}

function writeChannels(next: MeetingChannel[]) {
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawChannels = serialized;
    cachedParsedChannels = next;
    try {
      window.localStorage.setItem(CHANNELS_KEY, serialized);
    } catch {
      // Ignore storage failures
    }
  }
  channelListeners.forEach((cb) => cb());
}

interface WorkspaceContextValue {
  openCreateMeeting: () => void;
  openComingSoon: (config: ComingSoonConfig) => void;
  openCreateChannel: () => void;
  openInviteModal: () => void;
  openFeedbackModal: (initialRating?: number) => void;
  libraryView: LibraryChannelView;
  setLibraryView: (view: LibraryChannelView) => void;
  channels: MeetingChannel[];
  activeChannelId: string | null;
  setActiveChannelId: (id: string | null) => void;
  toggleMeetingInChannel: (channelId: string, meetingId: string) => void;
  meetingCount: number;
  setMeetingCount: (count: number) => void;
  detailTitle: string | null;
  setDetailTitle: (title: string | null) => void;
  librarySearchOpen: boolean;
  setLibrarySearchOpen: Dispatch<SetStateAction<boolean>>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspaceModals(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspaceModals must be used inside AppShell");
  }
  return ctx;
}

function ShellWorkspace({
  children,
  mobileOpen,
  setMobileOpen,
  libraryView,
  setLibraryView,
  channels,
  activeChannelId,
  setActiveChannelId,
  openCreateChannel,
  openInviteModal,
  openCreateMeeting,
  openComingSoon,
  meetingCount,
  detailTitle,
  handleOpenLiveBot,
  setLibrarySearchOpen,
  trialBannerDismissed,
  onDismissBanner,
}: {
  children: ReactNode;
  mobileOpen: boolean;
  setMobileOpen: Dispatch<SetStateAction<boolean>>;
  libraryView: LibraryChannelView;
  setLibraryView: (view: LibraryChannelView) => void;
  channels: MeetingChannel[];
  activeChannelId: string | null;
  setActiveChannelId: (id: string | null) => void;
  openCreateChannel: () => void;
  openInviteModal: () => void;
  openCreateMeeting: () => void;
  openComingSoon: (config: ComingSoonConfig) => void;
  meetingCount: number;
  detailTitle: string | null;
  handleOpenLiveBot: () => void;
  setLibrarySearchOpen: Dispatch<SetStateAction<boolean>>;
  trialBannerDismissed: boolean;
  onDismissBanner: () => void;
}) {
  const pathname = usePathname();
  const isMeetingDetail = pathname.startsWith("/meetings/");
  const isUpgradePage = pathname === "/upgrade";

  return (
    <>
      {/* Fireflies Black Friday Promotional Banner (38px, hidden on /upgrade) */}
      {!trialBannerDismissed && !isUpgradePage && (
        <PromoBanner onDismiss={onDismissBanner} />
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!isMeetingDetail && (
          <Sidebar
            mobileOpen={mobileOpen}
            libraryView={libraryView}
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectLibraryView={(view) => {
              setActiveChannelId(null);
              setLibraryView(view);
            }}
            onSelectChannel={(channelId) => setActiveChannelId(channelId)}
            onOpenCreateChannel={openCreateChannel}
            onOpenInvite={openInviteModal}
            onCloseMobile={() => setMobileOpen(false)}
            onOpenUploads={openCreateMeeting}
            onOpenComingSoon={openComingSoon}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {!isMeetingDetail && (
            <TopNavbar
              meetingCount={meetingCount}
              detailTitle={detailTitle}
              onOpenMobileSidebar={() => setMobileOpen(true)}
              onOpenCreateModal={openCreateMeeting}
              onOpenLiveBot={handleOpenLiveBot}
              onOpenComingSoon={openComingSoon}
              onRequestSearch={() => setLibrarySearchOpen(true)}
            />
          )}

          <main
            className={`min-h-0 flex-1 ${
              isMeetingDetail ? "overflow-hidden" : "overflow-y-auto"
            }`}
          >
            {children}
          </main>
        </div>
      </div>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme } = useThemeMode();
  const channels = useSyncExternalStore(
    subscribeChannels,
    readChannelsSnapshot,
    getChannelsServerSnapshot
  );

  const [mobileOpen, setMobileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInitialRating, setFeedbackInitialRating] = useState(5);
  const [comingSoon, setComingSoon] = useState<ComingSoonConfig | null>(null);
  const [libraryView, setLibraryView] = useState<LibraryChannelView>("my");
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [meetingCount, setMeetingCount] = useState<number>(0);
  const [detailTitle, setDetailTitle] = useState<string | null>(null);
  const [trialBannerDismissed, setTrialBannerDismissed] = useState(false);
  const [librarySearchOpen, setLibrarySearchOpen] = useState(false);

  const openCreateMeeting = useCallback(() => setCreateOpen(true), []);
  const openCreateChannel = useCallback(() => setCreateChannelOpen(true), []);
  const openInviteModal = useCallback(() => setInviteOpen(true), []);
  const openFeedbackModal = useCallback((initialRating = 5) => {
    setFeedbackInitialRating(initialRating);
    setFeedbackOpen(true);
  }, []);
  const openComingSoon = useCallback((config: ComingSoonConfig) => {
    setComingSoon(config);
  }, []);

  const handleCreateChannel = useCallback(
    (name: string, isPrivate: boolean) => {
      const id = `ch-${Date.now()}`;
      const next: MeetingChannel[] = [
        ...channels,
        { id, name, isPrivate, meetingIds: [] },
      ];
      writeChannels(next);
      setActiveChannelId(id);
      toast.success(`Channel #${name} created`);
    },
    [channels]
  );

  const toggleMeetingInChannel = useCallback(
    (channelId: string, meetingId: string) => {
      const next = channels.map((ch) => {
        if (ch.id !== channelId) return ch;
        const exists = ch.meetingIds.includes(meetingId);
        return {
          ...ch,
          meetingIds: exists
            ? ch.meetingIds.filter((id) => id !== meetingId)
            : [...ch.meetingIds, meetingId],
        };
      });
      writeChannels(next);
    },
    [channels]
  );

  const handleOpenLiveBot = useCallback(() => {
    setComingSoon({
      title: "Live Meeting Notetaker Bot",
      badgeText: "Coming Soon",
      description:
        "Fred, the Fireflies.ai live call bot, automatically joins Zoom, Google Meet, and Microsoft Teams calls to record and transcribe in real time.",
    });
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        openCreateMeeting,
        openComingSoon,
        openCreateChannel,
        openInviteModal,
        openFeedbackModal,
        libraryView,
        setLibraryView,
        channels,
        activeChannelId,
        setActiveChannelId,
        toggleMeetingInChannel,
        meetingCount,
        setMeetingCount,
        detailTitle,
        setDetailTitle,
        librarySearchOpen,
        setLibrarySearchOpen,
      }}
    >
      <div className="flex h-screen flex-col overflow-hidden bg-[var(--ff-canvas)] text-[var(--ff-text)]">
        <Suspense
          fallback={
            <div className="flex min-h-0 flex-1 overflow-hidden bg-[var(--ff-canvas)]">
              <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
            </div>
          }
        >
          <ShellWorkspace
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
            libraryView={libraryView}
            setLibraryView={setLibraryView}
            channels={channels}
            activeChannelId={activeChannelId}
            setActiveChannelId={setActiveChannelId}
            openCreateChannel={openCreateChannel}
            openInviteModal={openInviteModal}
            openCreateMeeting={openCreateMeeting}
            openComingSoon={openComingSoon}
            meetingCount={meetingCount}
            detailTitle={detailTitle}
            handleOpenLiveBot={handleOpenLiveBot}
            setLibrarySearchOpen={setLibrarySearchOpen}
            trialBannerDismissed={trialBannerDismissed}
            onDismissBanner={() => setTrialBannerDismissed(true)}
          >
            {children}
          </ShellWorkspace>
        </Suspense>
      </div>

      <CreateMeetingModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <CreateChannelModal
        isOpen={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        onCreate={handleCreateChannel}
      />

      <InviteTeammatesModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
      />

      <FeedbackModal
        key={`${feedbackOpen}-${feedbackInitialRating}`}
        isOpen={feedbackOpen}
        initialRating={feedbackInitialRating}
        onClose={() => setFeedbackOpen(false)}
      />

      <ComingSoonModal
        isOpen={Boolean(comingSoon)}
        title={comingSoon?.title ?? ""}
        description={comingSoon?.description ?? ""}
        badgeText={comingSoon?.badgeText}
        onClose={() => setComingSoon(null)}
      />

      <Toaster
        theme={theme}
        position="bottom-right"
        richColors
        closeButton
      />
    </WorkspaceContext.Provider>
  );
}
