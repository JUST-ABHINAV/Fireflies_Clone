"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Pause, Play, RotateCcw, RotateCw, Volume2 } from "lucide-react";
import { formatTimestamp, resolveAudioUrl } from "@/lib/utils";

export interface MediaPlayerHandle {
  seekTo: (seconds: number, autoPlay?: boolean) => void;
}

interface MediaPlayerProps {
  audioUrl: string | null;
  fallbackDuration: number;
  activeSpeaker?: string | null;
  onTimeUpdate: (currentTime: number) => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2] as const;

export const MediaPlayer = forwardRef<MediaPlayerHandle, MediaPlayerProps>(
  function MediaPlayer(
    { audioUrl, fallbackDuration, activeSpeaker, onTimeUpdate },
    ref
  ) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const pendingSeekRef = useRef<{ time: number; autoPlay: boolean } | null>(
      null
    );

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(fallbackDuration);
    const [playbackRate, setPlaybackRate] = useState<number>(1);
    const [audioError, setAudioError] = useState(false);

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
          } else {
            audio.currentTime = clamped;
            setCurrentTime(clamped);
            onTimeUpdate(clamped);
            if (autoPlay) {
              void audio.play().catch(() => {
                // Ignore browser autoplay rejection if triggered without gesture
              });
            }
          }
        },
      }),
      [duration, onTimeUpdate]
    );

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

    const skipBy = (delta: number) => {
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
    };

    const handleScrub = (value: number) => {
      const audio = audioRef.current;
      setCurrentTime(value);
      onTimeUpdate(value);
      if (audio) {
        audio.currentTime = value;
      }
    };

    const cycleSpeed = () => {
      const currentIdx = SPEED_OPTIONS.indexOf(
        playbackRate as (typeof SPEED_OPTIONS)[number]
      );
      const nextRate = SPEED_OPTIONS[(currentIdx + 1) % SPEED_OPTIONS.length];
      setPlaybackRate(nextRate);
      if (audioRef.current) {
        audioRef.current.playbackRate = nextRate;
      }
    };

    const effectiveDuration = Math.max(1, duration);
    const progressPercent = Math.min(
      100,
      Math.max(0, (currentTime / effectiveDuration) * 100)
    );

    return (
      <div className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)] sm:px-6">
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

        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-5">
          {/* Transport Controls */}
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => skipBy(-10)}
                disabled={!resolvedUrl}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-40"
                title="Rewind 10 seconds"
                aria-label="Rewind 10 seconds"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={!resolvedUrl}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700 disabled:opacity-40"
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
              >
                {isPlaying ? (
                  <Pause className="h-4.5 w-4.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skipBy(10)}
                disabled={!resolvedUrl}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-40"
                title="Forward 10 seconds"
                aria-label="Forward 10 seconds"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 sm:hidden">
              <button
                type="button"
                onClick={cycleSpeed}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {playbackRate}x
              </button>
            </div>
          </div>

          {/* Seek Bar */}
          <div className="flex flex-1 items-center gap-3">
            <span className="w-11 text-right font-mono text-xs font-medium text-slate-600">
              {formatTimestamp(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.1}
              value={Math.min(currentTime, effectiveDuration)}
              onChange={(e) => handleScrub(Number(e.target.value))}
              disabled={!resolvedUrl}
              aria-label="Audio seek bar"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-indigo-600"
              style={{
                background: `linear-gradient(to right, #6366F1 ${progressPercent}%, #E2E8F0 ${progressPercent}%)`,
              }}
            />

            <span className="w-11 font-mono text-xs font-medium text-slate-500">
              {formatTimestamp(effectiveDuration)}
            </span>
          </div>

          {/* Speaker & Speed */}
          <div className="hidden items-center gap-3 sm:flex">
            {activeSpeaker && (
              <div className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                <Volume2 className="h-3.5 w-3.5" />
                <span className="max-w-[130px] truncate">{activeSpeaker}</span>
              </div>
            )}

            <button
              type="button"
              onClick={cycleSpeed}
              title="Cycle playback speed"
              className="w-14 rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-center text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {playbackRate}x
            </button>
          </div>
        </div>

        {audioError && (
          <p className="mt-1 text-center text-[11px] text-rose-600">
            Audio file unavailable for playback.
          </p>
        )}
      </div>
    );
  }
);
