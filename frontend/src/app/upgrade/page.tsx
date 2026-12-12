"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceModals } from "@/components/layout/AppShell";
import { FredMascotIcon } from "@/components/layout/PromoBanner";
import { meetingsApi } from "@/lib/api";

type BillingCycle = "monthly" | "annual";

interface FeatureLine {
  label: string;
  dotted?: boolean;
  badge?: {
    text: string;
    tone: "new" | "addon";
  };
}

interface PlanTier {
  id: string;
  name: string;
  subtitle: string;
  annualPrice: string;
  annualOriginal?: string;
  annualCaption: string;
  monthlyPrice: string;
  monthlyOriginal?: string;
  monthlyCaption: string;
  monthlyBadge?: string;
  isCurrent?: boolean;
  isPopular?: boolean;
  highlights: Array<{ label: string; dotted?: boolean }>;
  featuresTitle: string;
  features: FeatureLine[];
  showRateLimits?: boolean;
}

const INLINE_CONFETTI = [
  { left: "14px", top: "7px", color: "#7A6FD6" },
  { left: "34px", top: "24px", color: "#5F55A8" },
  { left: "62px", top: "9px", color: "#9F8DFB" },
  { right: "68px", top: "22px", color: "#7A6FD6" },
  { right: "32px", top: "8px", color: "#5F55A8" },
  { right: "14px", top: "23px", color: "#9F8DFB" },
] as const;

const PLAN_TIERS: PlanTier[] = [
  {
    id: "free",
    name: "Free",
    subtitle: "For individuals starting with Fireflies",
    annualPrice: "$0",
    annualCaption: "Free forever",
    monthlyPrice: "$0",
    monthlyCaption: "Free forever",
    isCurrent: true,
    highlights: [
      { label: "Unlimited transcription*", dotted: true },
      { label: "Limited AI summaries", dotted: true },
      { label: "400 minutes of storage/team", dotted: true },
    ],
    featuresTitle: "Features",
    features: [
      { label: "Record Zoom, GMeet, MS Teams, more" },
      { label: "Transcription in 100+ languages", dotted: true },
      { label: "Real-time notes & live transcription" },
      { label: "Meeting search" },
      { label: "AskFred - AI assistant" },
      { label: "Audio uploads" },
      { label: "Authorization extensions" },
      { label: "Chrome extension" },
      { label: "Fireflies mobile app" },
      { label: "Desktop app download" },
      { label: "API access", dotted: true },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    subtitle: "Best suited for individuals and small teams",
    annualPrice: "$7",
    annualOriginal: "$10",
    annualCaption: "Per seat/month billed annually",
    monthlyPrice: "$12.60",
    monthlyOriginal: "$18",
    monthlyCaption: "Per seat/month billed monthly",
    highlights: [
      { label: "Unlimited transcription", dotted: true },
      { label: "Unlimited AI summaries", dotted: true },
      { label: "8,000 mins of storage/seat", dotted: true },
    ],
    featuresTitle: "Everything in Free, plus",
    features: [
      { label: "Capture meeting video", dotted: true },
      { label: "Download transcripts, summaries, recordings" },
      { label: "Personal Assistant" },
      { label: "Email Assistant" },
      { label: "Action Items & Task Manager" },
      { label: "AI Skills" },
      { label: "Voice Agents" },
      { label: "Bulk Delete" },
      { label: "Unlimited public channels" },
      { label: "Unlimited Integrations" },
      { label: "30 AI credits", dotted: true },
    ],
    showRateLimits: true,
  },
  {
    id: "business",
    name: "Business",
    subtitle: "Manage your fast growing team or business",
    annualPrice: "$13.30",
    annualOriginal: "$19",
    annualCaption: "Per seat/month billed annually",
    monthlyPrice: "$20.30",
    monthlyOriginal: "$29",
    monthlyCaption: "Per seat/month billed monthly",
    isPopular: true,
    highlights: [
      { label: "Unlimited transcription", dotted: true },
      { label: "Unlimited AI summaries", dotted: true },
      { label: "Unlimited storage", dotted: true },
    ],
    featuresTitle: "Everything in Pro, plus",
    features: [
      { label: "Multi-language mode", dotted: true },
      { label: "Conversation intelligence" },
      { label: "Team analytics (for admins)" },
      { label: "Unlimited public & private channels" },
      { label: "User groups" },
      { label: "Public meeting access" },
      { label: "Priority support" },
      { label: "30 AI credits", dotted: true },
    ],
    showRateLimits: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    subtitle: "For advanced security, control & support",
    annualPrice: "$27.30",
    annualOriginal: "$39",
    annualCaption: "Per seat/month billed annually",
    monthlyPrice: "$27.30",
    monthlyOriginal: "$39",
    monthlyBadge: "ANNUAL ONLY",
    monthlyCaption: "Per seat/month billed annually",
    highlights: [
      { label: "Unlimited transcription", dotted: true },
      { label: "Unlimited AI summaries", dotted: true },
      { label: "Unlimited storage", dotted: true },
    ],
    featuresTitle: "Everything in Business, plus",
    features: [
      { label: "Custom data retention" },
      {
        label: "Rules engine",
        badge: { text: "NEW", tone: "new" },
      },
      { label: "Super admin role" },
      { label: "Private storage / ZDR" },
      { label: "Transcript + Summary only mode" },
      { label: "Onboarding program" },
      { label: "Dedicated account manager" },
      { label: "SSO + SCIM" },
      {
        label: "Audit Logs",
        badge: { text: "ADD-ON", tone: "addon" },
      },
      { label: "Private Storage" },
      { label: "HIPAA compliance" },
      { label: "Dedicated support" },
      { label: "Payments by invoice*", dotted: true },
      { label: "50 AI credits", dotted: true },
    ],
    showRateLimits: true,
  },
];

export default function UpgradePlanPage() {
  const { setMeetingCount } = useWorkspaceModals();
  const [billing, setBilling] = useState<BillingCycle>("annual");

  useEffect(() => {
    let active = true;
    meetingsApi
      .list({ sort: "newest" })
      .then((data) => {
        if (active) setMeetingCount(data.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setMeetingCount]);

  const handleUpgradeClick = () => {
    toast.info("Plan billing is mocked in this demo.");
  };

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Center Hero */}
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ff-text)] sm:text-[26px]">
          You are on the <span className="text-[#8B7CF6]">Free</span> plan
        </h1>
        <p className="mt-1.5 text-xs text-[var(--ff-text-secondary)] sm:text-[13px]">
          You need to upgrade your plan to perform this action.
        </p>

        {/* Rounded Billing Toggle Pill */}
        <div className="mt-5 inline-flex items-center rounded-full border border-[var(--ff-border-row)] bg-[var(--ff-row-bg)] p-1">
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={`rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-wide transition ${
              billing === "monthly"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            MONTHLY
          </button>

          <button
            type="button"
            onClick={() => setBilling("annual")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-wide transition ${
              billing === "annual"
                ? "bg-[var(--ff-surface-2)] text-[var(--ff-text)] shadow-2xs"
                : "text-[var(--ff-text-secondary)] hover:text-[var(--ff-text)]"
            }`}
          >
            <span>ANNUAL</span>
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-bold"
              style={{
                backgroundColor: "var(--ff-green-pill-bg)",
                borderColor: "var(--ff-green-pill-border)",
                color: "var(--ff-green-pill-text)",
              }}
            >
              40% OFF
            </span>
          </button>
        </div>

        {/* Centered Inline Black Friday Promo Pill */}
        <div className="mt-4 flex justify-center">
          <div
            className="relative inline-flex flex-wrap items-center justify-center gap-2.5 overflow-hidden rounded-lg border border-[#2A1F4D] px-6 py-2 text-xs shadow-sm"
            style={{
              background:
                "linear-gradient(90deg, #13082B 0%, #0B051E 50%, #170B35 100%)",
            }}
          >
            {INLINE_CONFETTI.map((dot, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="pointer-events-none absolute h-[2.5px] w-[2.5px] rounded-full opacity-65"
                style={{
                  left: "left" in dot ? dot.left : undefined,
                  right: "right" in dot ? dot.right : undefined,
                  top: dot.top,
                  backgroundColor: dot.color,
                }}
              />
            ))}

            <FredMascotIcon />
            <span className="relative z-10 font-bold tracking-wide text-white uppercase">
              BLACK FRIDAY
            </span>
            <span className="relative z-10 select-none text-white/25">|</span>
            <span className="relative z-10 text-zinc-200">
              One platform. Multiple{" "}
              <span className="underline decoration-zinc-400/70 decoration-dotted underline-offset-4">
                AI products.
              </span>
            </span>
            <span
              className="relative z-10 rounded-[5px] px-2.5 py-[2px] text-[11.5px] font-semibold text-white"
              style={{
                background:
                  "linear-gradient(90deg, #2246CC 0%, #5131BA 50%, #8C209A 100%)",
              }}
            >
              FLAT 30% OFF
            </span>
          </div>
        </div>
      </div>

      {/* 4-Column Responsive Tier Grid */}
      <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_TIERS.map((tier) => {
          const isAnnual = billing === "annual";
          const price = isAnnual ? tier.annualPrice : tier.monthlyPrice;
          const originalPrice = isAnnual
            ? tier.annualOriginal
            : tier.monthlyOriginal;
          const caption = isAnnual ? tier.annualCaption : tier.monthlyCaption;
          const priceBadge = !isAnnual ? tier.monthlyBadge : undefined;

          return (
            <div
              key={tier.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--ff-border-row)] bg-[var(--ff-upgrade-card)]"
            >
              <div className="p-5 pb-2">
                {/* Card Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[22px] font-semibold leading-none text-[#9F8DFB]">
                      {tier.name}
                    </h2>
                    {tier.isCurrent && (
                      <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#7C3AED]/25 text-[#9F8DFB]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>

                  {tier.isPopular && (
                    <span className="rounded bg-[#231D45] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#A898FF] uppercase">
                      MOST POPULAR
                    </span>
                  )}
                </div>

                <p className="mt-2 min-h-[34px] text-xs leading-relaxed text-[var(--ff-text-secondary)]">
                  {tier.subtitle}
                </p>

                {/* Price Block */}
                <div className="mt-4 pb-4">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[30px] font-bold leading-none tracking-tight text-[var(--ff-text)]">
                      {price}
                    </span>
                    {originalPrice && (
                      <span className="text-sm font-medium text-[var(--ff-text-muted)] line-through">
                        {originalPrice}
                      </span>
                    )}
                    {priceBadge && (
                      <span className="rounded border border-[var(--ff-border-row)] bg-[var(--ff-surface-2)] px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-[var(--ff-text-secondary)]">
                        {priceBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--ff-text-muted)]">
                    {caption}
                  </p>
                </div>

                {/* Top 3 Highlight Checkmarks */}
                <ul className="space-y-2.5 border-y border-[var(--ff-border-row)] py-4">
                  {tier.highlights.map((hl) => (
                    <li
                      key={hl.label}
                      className="flex items-start gap-2 text-xs font-medium text-[var(--ff-text)]"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B7CF6]" />
                      <span
                        className={
                          hl.dotted
                            ? "underline decoration-[var(--ff-text-muted)]/60 decoration-dotted underline-offset-4"
                            : ""
                        }
                      >
                        {hl.label}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Full Feature Section (Above CTA) */}
                <div className="pt-4">
                  <p className="text-xs font-semibold text-[var(--ff-text)]">
                    {tier.featuresTitle}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {tier.features.map((feat) => (
                      <li
                        key={feat.label}
                        className="flex items-start gap-2 text-xs text-[var(--ff-text-secondary)]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B7CF6]" />
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={
                              feat.dotted
                                ? "underline decoration-[var(--ff-text-muted)]/60 decoration-dotted underline-offset-4"
                                : ""
                            }
                          >
                            {feat.label}
                          </span>
                          {feat.badge && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${
                                feat.badge.tone === "new"
                                  ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                                  : "border border-[var(--ff-border-row)] bg-[var(--ff-surface-2)] text-[var(--ff-text-muted)]"
                              }`}
                            >
                              {feat.badge.text}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {tier.showRateLimits && (
                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          toast.info(
                            "AI credit and rate limits are mocked in this demo."
                          )
                        }
                        className="text-[11px] font-semibold tracking-wider text-[#9F8DFB] uppercase hover:underline"
                      >
                        RATE LIMITS
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Sticky Bottom CTA Footer */}
              <div className="sticky bottom-0 mt-auto rounded-b-xl bg-[var(--ff-upgrade-card)] px-5 pb-5 pt-4">
                {tier.isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-lg border border-[var(--ff-border-row)] bg-[var(--ff-surface-2)] py-2 text-xs font-semibold text-[var(--ff-text-muted)]"
                  >
                    Current
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUpgradeClick}
                    className="w-full rounded-lg bg-[#6D5CE7] py-2 text-xs font-semibold text-white transition hover:bg-[#7C6BF2]"
                  >
                    Upgrade
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
