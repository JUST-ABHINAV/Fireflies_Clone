"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  LayoutList,
  Pause,
  Play,
  Sliders,
  Sparkles,
  Video,
  VideoOff,
} from "lucide-react";
import { toast } from "sonner";
import { formatTimestamp, resolveAudioUrl } from "@/lib/utils";

export interface MediaPlayerHandle {
  seekTo: (seconds: number, autoPlay?: boolean) => void;
}

interface MediaPlayerProps {
  audioUrl: string | null;
  fallbackDuration: number;
  showVideoCard: boolean;
  onToggleVideoCard: () => void;
  onCopySummary: () => void;
  onExport: (format: "md" | "txt") => void;
  onTimeUpdate: (currentTime: number) => void;
  onOpenComingSoon: (config: {
    title: string;
    description: string;
    badgeText?: string;
  }) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3] as const;

export const MediaPlayer = forwardRef<MediaPlayerHandle, MediaPlayerProps>(
  function MediaPlayer(
    {
      audioUrl,
      fallbackDuration,
      showVideoCard,
      onToggleVideoCard,
      onCopySummary,
      onExport,
      onTimeUpdate,
      onOpenComingSoon,
    },
    ref
  ) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const pendingSeekRef = useRef<{ time: number; autoPlay: boolean } | null>(
      null
    );
    const controlsRef = useRef<HTMLDivElement>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(fallbackDuration);
    const [playbackRate, setPlaybackRate] = useState<number>(1);
    const [audioError, setAudioError] = useState(false);

    const [speedOpen, setSpeedOpen] = useState(false);
    const [summaryMenuOpen, setSummaryMenuOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState("General Summary");

    const resolvedUrl = resolveAudioUrl(audioUrl);

    useImperativeHandle(
      ref,
      () => ({
        seekTo(seconds: number, autoPlay = true) {
          const audio = audioRef.current;
          const maxDur =
            audio && Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : duration;
          const clamped = Math.max(0, Math.min(seconds, maxDur));

          if (!audio) return;

          if (audio.readyState < 1) {
            pendingSeekRef.current = { time: clamped, autoPlay };
            setCurrentTime(clamped);
            onTimeUpdate(clamped);
          } else {
            audio.currentTime = clamped;
            setCurrentTime(clamped);
            onTimeUpdate(clamped);
            if (autoPlay) {
              void audio.play().catch(() => {});
            }
          }
        },
      }),
      [duration, onTimeUpdate]
    );

    const skipBy = useCallback(
      (delta: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        const maxDur =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : duration;
        const next = Math.max(0, Math.min(audio.currentTime + delta, maxDur));
        audio.currentTime = next;
        setCurrentTime(next);
        onTimeUpdate(next);
      },
      [duration, onTimeUpdate]
    );

    useEffect(() => {
      function handleOutside(event: MouseEvent) {
        if (
          controlsRef.current &&
          !controlsRef.current.contains(event.target as Node)
        ) {
          setSpeedOpen(false);
          setSummaryMenuOpen(false);
          setExportOpen(false);
        }
      }
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    useEffect(() => {
      function handleKeyDown(event: KeyboardEvent) {
        const target = event.target as HTMLElement | null;
        if (target) {
          const tag = target.tagName;
          if (
            tag === "INPUT" ||
            tag === "TEXTAREA" ||
            tag === "SELECT" ||
            target.isContentEditable
          ) {
            return;
          }
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          skipBy(-10);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          skipBy(10);
        }
      }
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [skipBy]);

    const togglePlay = () => {
      const audio = audioRef.current;
      if (!audio || !resolvedUrl) return;
      if (audio.paused) {
        void audio.play().catch(() => {
          setAudioError(true);
        });
      } else {
        audio.pause();
      }
    };

    const handleScrub = (value: number) => {
      const audio = audioRef.current;
      setCurrentTime(value);
      onTimeUpdate(value);
      if (audio) {
        audio.currentTime = value;
      }
    };

    const selectSpeed = (rate: number) => {
      setPlaybackRate(rate);
      if (audioRef.current) {
        audioRef.current.playbackRate = rate;
      }
      setSpeedOpen(false);
    };

    const effectiveDuration = Math.max(1, duration);
    const progressPercent = Math.min(
      100,
      Math.max(0, (currentTime / effectiveDuration) * 100)
    );

    return (
      <div
        ref={controlsRef}
        className="pointer-events-none absolute bottom-4 left-1/2 z-20 w-[calc(100%-2rem)] max-w-[650px] -translate-x-1/2"
      >
        <audio
          ref={audioRef}
          src={resolvedUrl ?? undefined}
          preload="metadata"
          onLoadedMetadata={() => {
            const audio = audioRef.current;
            if (!audio) return;
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              setDuration(audio.duration);
            }
            audio.playbackRate = playbackRate;
            if (pendingSeekRef.current) {
              const { time, autoPlay } = pendingSeekRef.current;
              pendingSeekRef.current = null;
              audio.currentTime = time;
              setCurrentTime(time);
              onTimeUpdate(time);
              if (autoPlay) {
                void audio.play().catch(() => {});
              }
            }
          }}
          onTimeUpdate={() => {
            const audio = audioRef.current;
            if (!audio) return;
            setCurrentTime(audio.currentTime);
            onTimeUpdate(audio.currentTime);
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onError={() => setAudioError(true)}
        />

        <div className="pointer-events-auto flex flex-col items-center">
          {/* Floating Interactive Seek Bar */}
          <div className="group mb-2.5 w-full px-3">
            <div className="relative flex h-3 items-center">
              <div className="relative h-1.5 w-full rounded-full bg-[var(--ff-track-empty)]">
                <div
                  className="h-full rounded-full bg-[#7C3AED]"
                  style={{ width: `${progressPercent}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7C3AED] ring-2 ring-white/85 shadow-sm transition-transform group-hover:scale-110"
                  style={{ left: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={Math.min(currentTime, effectiveDuration)}
                onChange={(e) => handleScrub(Number(e.target.value))}
                disabled={!resolvedUrl}
                aria-label="Audio seek bar"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
          </div>

          {/* Two Floating Dark Pills Side by Side */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {/* Left Pill: Play/Pause, Video Toggle, MM:SS / MM:SS, Speed */}
            <div
              className="relative flex items-center gap-2 rounded-full border px-2.5 py-1.5 shadow-xl backdrop-blur-md"
              style={{
                backgroundColor: "var(--ff-pill-bg)",
                borderColor: "var(--ff-pill-border)",
              }}
            >
              <button
                type="button"
                onClick={togglePlay}
                disabled={!resolvedUrl}
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm transition hover:bg-[#6D28D9] disabled:opacity-40"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleVideoCard}
                title={
                  showVideoCard
                    ? "Hide video capture card"
                    : "Show video capture card"
                }
                aria-label="Toggle video capture card"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  showVideoCard
                    ? "bg-[var(--ff-accent-soft)] text-[#A78BFA]"
                    : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                }`}
              >
                {showVideoCard ? (
                  <VideoOff className="h-3.5 w-3.5" />
                ) : (
                  <Video className="h-3.5 w-3.5" />
                )}
              </button>

              <span className="px-1 font-mono text-[12px] tabular-nums text-[var(--ff-text-secondary)]">
                <span className="text-[var(--ff-text)]">
                  {formatTimestamp(currentTime)}
                </span>{" "}
                <span className="text-[var(--ff-text-muted)]">/</span>{" "}
                {formatTimestamp(effectiveDuration)}
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSpeedOpen((p) => !p);
                    setSummaryMenuOpen(false);
                    setExportOpen(false);
                  }}
                  aria-expanded={speedOpen}
                  title="Playback speed"
                  className="rounded-full px-2 py-1 text-xs font-semibold text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  {playbackRate}x
                </button>

                {speedOpen && (
                  <div className="absolute bottom-full right-0 mb-2.5 w-28 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1 shadow-2xl">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => selectSpeed(rate)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                          playbackRate === rate
                            ? "bg-[var(--ff-accent-soft)] font-semibold text-[var(--ff-accent-soft-text)]"
                            : "text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                        }`}
                      >
                        <span>{rate}x</span>
                        {playbackRate === rate && (
                          <Check className="h-3 w-3 text-[#A78BFA]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Pill: General Summary v, Copy Summary, Export */}
            <div
              className="relative flex items-center gap-1 rounded-full border px-2.5 py-1.5 shadow-xl backdrop-blur-md"
              style={{
                backgroundColor: "var(--ff-pill-bg)",
                borderColor: "var(--ff-pill-border)",
              }}
            >
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSummaryMenuOpen((p) => !p);
                    setSpeedOpen(false);
                    setExportOpen(false);
                  }}
                  aria-expanded={summaryMenuOpen}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--ff-text)] transition hover:bg-[var(--ff-surface-2)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>{selectedTemplate}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
                </button>

                {summaryMenuOpen && (
                  <div className="absolute bottom-full left-0 mb-2.5 w-52 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTemplate("General Summary");
                        setSummaryMenuOpen(false);
                        toast.info("Summary template: General Summary");
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-[#A78BFA]" />
                        Template
                      </span>
                      <span className="text-[10px] text-[var(--ff-text-muted)]">
                        Default
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSummaryMenuOpen(false);
                        onOpenComingSoon({
                          title: "Notes Length Controls",
                          description:
                            "Switch between Concise, Standard, and Detailed AI note verbosity levels.",
                        });
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      Notes Length
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSummaryMenuOpen(false);
                        onOpenComingSoon({
                          title: "Custom Note Sections",
                          description:
                            "Enable or reorder Overview, Chapters, Key Decisions, and Action Items.",
                        });
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <LayoutList className="h-3.5 w-3.5" />
                      Note Sections
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSummaryMenuOpen(false);
                        onOpenComingSoon({
                          title: "Custom Summary Prompt",
                          description:
                            "Define custom instructions for how Fred summarizes this meeting.",
                        });
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                      Custom Summary
                    </button>
                  </div>
                )}
              </div>

              <span className="h-4 w-px bg-[var(--ff-border-row)]" />

              <button
                type="button"
                onClick={onCopySummary}
                title="Copy Summary"
                aria-label="Copy Summary"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen((p) => !p);
                    setSpeedOpen(false);
                    setSummaryMenuOpen(false);
                  }}
                  aria-expanded={exportOpen}
                  title="Export meeting"
                  aria-label="Export meeting"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ff-text-secondary)] transition hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                {exportOpen && (
                  <div className="absolute bottom-full right-0 mb-2.5 w-48 rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] p-1.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => {
                        setExportOpen(false);
                        onExport("md");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text)] hover:bg-[var(--ff-surface-2)]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#A78BFA]" />
                      Export Markdown (.md)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExportOpen(false);
                        onExport("txt");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ff-text-secondary)] hover:bg-[var(--ff-surface-2)] hover:text-[var(--ff-text)]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Export Plain Text (.txt)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {audioError && (
            <p className="mt-1.5 rounded-full bg-[var(--ff-pill-bg)] px-3 py-0.5 text-[11px] text-rose-400">
              Audio file unavailable for playback.
            </p>
          )}
        </div>
      </div>
    );
  }
);
