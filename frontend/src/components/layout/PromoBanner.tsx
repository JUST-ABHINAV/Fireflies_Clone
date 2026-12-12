"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { X } from "lucide-react";

interface PromoBannerProps {
  onDismiss: () => void;
}

interface ConfettiParticle {
  left: string;
  width: string;
  height: string;
  rounded: "rounded-[1px]" | "rounded-full";
  color: string;
  duration: string;
  delay: string;
  driftX: string;
  spin: string;
}

const CONFETTI_PARTICLES: ConfettiParticle[] = [
  { left: "2.4%", width: "6px", height: "2.5px", rounded: "rounded-[1px]", color: "#7A6FD6", duration: "3.4s", delay: "-1.2s", driftX: "9px", spin: "210deg" },
  { left: "6.2%", width: "3px", height: "3px", rounded: "rounded-full", color: "#9F8DFB", duration: "4.6s", delay: "-3.1s", driftX: "-8px", spin: "-160deg" },
  { left: "10.5%", width: "5px", height: "2.5px", rounded: "rounded-[1px]", color: "#5F55A8", duration: "3.9s", delay: "-0.5s", driftX: "12px", spin: "245deg" },
  { left: "14.8%", width: "7px", height: "2.5px", rounded: "rounded-[1px]", color: "#A78BFA", duration: "5.1s", delay: "-2.7s", driftX: "-11px", spin: "-220deg" },
  { left: "19.2%", width: "2.5px", height: "2.5px", rounded: "rounded-full", color: "#7A6FD6", duration: "3.1s", delay: "-1.8s", driftX: "7px", spin: "180deg" },
  { left: "23.6%", width: "5.5px", height: "2px", rounded: "rounded-[1px]", color: "#9F8DFB", duration: "4.3s", delay: "-3.8s", driftX: "-14px", spin: "260deg" },
  { left: "28.4%", width: "4.5px", height: "2.5px", rounded: "rounded-[1px]", color: "#5F55A8", duration: "3.7s", delay: "-0.9s", driftX: "10px", spin: "-195deg" },
  // Center third — subtle translucent tones so promo copy remains crisp
  { left: "34.5%", width: "5px", height: "2px", rounded: "rounded-[1px]", color: "rgba(122, 111, 214, 0.34)", duration: "4.8s", delay: "-2.3s", driftX: "-9px", spin: "175deg" },
  { left: "41.8%", width: "2.5px", height: "2.5px", rounded: "rounded-full", color: "rgba(167, 139, 250, 0.30)", duration: "5.4s", delay: "-4.1s", driftX: "8px", spin: "-150deg" },
  { left: "50.2%", width: "4.5px", height: "2px", rounded: "rounded-[1px]", color: "rgba(159, 141, 251, 0.30)", duration: "4.2s", delay: "-1.5s", driftX: "-6px", spin: "200deg" },
  { left: "58.6%", width: "3px", height: "3px", rounded: "rounded-full", color: "rgba(95, 85, 168, 0.35)", duration: "5.6s", delay: "-3.4s", driftX: "11px", spin: "-210deg" },
  { left: "65.8%", width: "5px", height: "2px", rounded: "rounded-[1px]", color: "rgba(122, 111, 214, 0.34)", duration: "4.5s", delay: "-0.7s", driftX: "-10px", spin: "230deg" },
  // Right third
  { left: "72.4%", width: "6px", height: "2.5px", rounded: "rounded-[1px]", color: "#A78BFA", duration: "3.5s", delay: "-2.1s", driftX: "13px", spin: "-240deg" },
  { left: "76.9%", width: "2.5px", height: "2.5px", rounded: "rounded-full", color: "#9F8DFB", duration: "4.9s", delay: "-3.9s", driftX: "-12px", spin: "190deg" },
  { left: "81.2%", width: "6.5px", height: "2.5px", rounded: "rounded-[1px]", color: "#7A6FD6", duration: "2.9s", delay: "-1.1s", driftX: "9px", spin: "255deg" },
  { left: "85.5%", width: "5px", height: "2px", rounded: "rounded-[1px]", color: "#5F55A8", duration: "4.1s", delay: "-2.9s", driftX: "-13px", spin: "-185deg" },
  { left: "89.4%", width: "3px", height: "3px", rounded: "rounded-full", color: "#A78BFA", duration: "3.3s", delay: "-0.4s", driftX: "14px", spin: "220deg" },
  { left: "92.8%", width: "5.5px", height: "2.5px", rounded: "rounded-[1px]", color: "#9F8DFB", duration: "4.4s", delay: "-3.5s", driftX: "-7px", spin: "-225deg" },
  { left: "95.8%", width: "4.5px", height: "2.5px", rounded: "rounded-[1px]", color: "#7A6FD6", duration: "2.8s", delay: "-1.9s", driftX: "8px", spin: "240deg" },
];

export function FredMascotIcon() {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[23px] w-[23px] shrink-0"
    >
      <defs>
        <linearGradient id="fredHeadGrad" x1="6" y1="5" x2="22" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="50%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="fredBodyGrad" x1="8" y1="17" x2="20" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="55%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
      </defs>

      {/* Left & Right Antennae */}
      <path
        d="M10.5 6.2L8.6 3.1"
        stroke="#A78BFA"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="8.3" cy="2.6" r="1.4" fill="#C4B5FD" />

      <path
        d="M17.5 6.2L19.4 3.1"
        stroke="#A78BFA"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="19.7" cy="2.6" r="1.4" fill="#C4B5FD" />

      {/* Waving Right Arm */}
      <path
        d="M18.6 19.6C20.5 19.2 22.3 17.6 23.2 15.3"
        stroke="url(#fredBodyGrad)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="23.4" cy="14.9" r="1.25" fill="#B794F4" />

      {/* Left Arm */}
      <path
        d="M9.4 19.5C7.9 20.1 7.1 21.3 6.9 22.6"
        stroke="url(#fredBodyGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Torso */}
      <rect x="8.8" y="17.2" width="10.4" height="7.6" rx="3.8" fill="url(#fredBodyGrad)" />

      {/* Rounded Head */}
      <rect x="6" y="5.6" width="16" height="11.6" rx="5.4" fill="url(#fredHeadGrad)" />

      {/* Visor */}
      <rect x="8.1" y="8.1" width="11.8" height="6.8" rx="3.2" fill="#120926" />

      {/* Happy Curved Eyes */}
      <path
        d="M10.5 11.9C11.1 10.7 12.1 10.7 12.7 11.9"
        stroke="#DDD6FE"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M15.3 11.9C15.9 10.7 16.9 10.7 17.5 11.9"
        stroke="#DDD6FE"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PromoBanner({ onDismiss }: PromoBannerProps) {
  return (
    <div
      role="region"
      aria-label="Black Friday promotion"
      className="relative flex h-[38px] w-full shrink-0 items-center justify-center overflow-hidden border-b border-[#241A45]"
      style={{
        background:
          "linear-gradient(90deg, #13082B 0%, #0B051E 50%, #170B35 100%)",
      }}
    >
      {/* Animated Confetti Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none overflow-hidden"
      >
        {CONFETTI_PARTICLES.map((p, idx) => {
          const particleStyle = {
            left: p.left,
            top: "0px",
            width: p.width,
            height: p.height,
            backgroundColor: p.color,
            animationDelay: p.delay,
            "--fall-duration": p.duration,
            "--drift-x": p.driftX,
            "--spin": p.spin,
          } as CSSProperties;

          return (
            <span
              key={idx}
              className={`animate-confetti-fall absolute ${p.rounded}`}
              style={particleStyle}
            />
          );
        })}
      </div>

      {/* Centered Promo Row */}
      <div className="relative z-10 flex items-center justify-center gap-2.5 px-10 text-[13px]">
        <FredMascotIcon />
        <span className="whitespace-nowrap font-bold tracking-wide text-white uppercase">
          BLACK FRIDAY
        </span>
        <span className="hidden select-none text-white/25 sm:inline">|</span>
        <span className="hidden whitespace-nowrap font-normal text-zinc-100 sm:inline">
          Your all-in-one AI teammate
        </span>
        <span
          className="whitespace-nowrap rounded-[5px] px-2.5 py-[2px] text-[12.5px] font-semibold text-white shadow-2xs"
          style={{
            background:
              "linear-gradient(90deg, #2246CC 0%, #5131BA 50%, #8C209A 100%)",
          }}
        >
          FLAT 30% OFF
        </span>
        <Link
          href="/upgrade"
          className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap font-medium text-[#9F8DFB] transition-colors hover:text-[#BEB2FF]"
        >
          <span>Subscribe Now</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Right Dismiss Button */}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss banner"
        title="Dismiss"
        className="absolute right-3.5 top-1/2 z-10 -translate-y-1/2 rounded p-1 text-zinc-300 transition-colors hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
