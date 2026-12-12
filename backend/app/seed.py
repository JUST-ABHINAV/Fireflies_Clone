"""Auto-seeder populating 6 realistic Fireflies meetings when the SQLite DB is empty."""

from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.models import ActionItem, Meeting, Participant, Summary, TranscriptSegment
from app.services.audio_generator import SEEDED_AUDIO_PREFIX, generate_meeting_audio
from app.services.transcript_parser import pick_avatar_color


def _build_segments(
    turns: list[tuple[str, float, str]],
) -> tuple[list[dict[str, Any]], int]:
    """Convert (speaker, duration_sec, text) tuples into timed segment dicts and total duration."""
    cursor = 0.0
    segments: list[dict[str, Any]] = []
    for speaker, dur, text in turns:
        start = round(cursor, 2)
        end = round(cursor + dur, 2)
        segments.append(
            {
                "speaker_name": speaker,
                "start_time": start,
                "end_time": end,
                "text": text,
            }
        )
        cursor = end
    return segments, int(round(cursor))


def _seeded_meetings_data() -> list[dict[str, Any]]:
    """Return 6 rich, realistic meetings with 20-24 segments each."""
    now = datetime.now(timezone.utc)

    # Meeting 1: 22 segments
    m1_turns: list[tuple[str, float, str]] = [
        ("Alex Rivera", 7.0, "Thanks everyone for joining on time. Today we need to lock down our Q4 product roadmap and confirm readiness for the AI Copilot beta."),
        ("Maya Lin", 8.0, "I've updated the launch tracker with engineering estimates. Core workspace search and summary cards are already feature-complete in staging."),
        ("Jordan Patel", 8.0, "From the product marketing side, we have 45 design partners waiting for early access starting next Tuesday."),
        ("Samira Khan", 9.0, "Before we open the floodgates, I want to flag our inference latency numbers. P95 response time crept up to 2.4 seconds under yesterday's load test."),
        ("Alex Rivera", 7.0, "Good catch, Samira. What is driving that spike—prompt length or cold starts on the worker pool?"),
        ("Samira Khan", 9.0, "Mostly oversized context payloads when transcripts exceed 40 minutes. Chunking summaries into parallel map-reduce passes cuts P95 down to 900 milliseconds."),
        ("Maya Lin", 8.0, "I can pair with Samira tomorrow morning to wire up streaming progress indicators so the UI feels instant even on long recordings."),
        ("Jordan Patel", 8.0, "That helps our messaging a lot. Customers consistently ask for real-time confidence that action items won't be missed on hour-long calls."),
        ("Alex Rivera", 7.0, "Let's make sub-second perceived latency our P0 exit criterion before Tuesday's beta cohort."),
        ("Maya Lin", 8.0, "Agreed. Another item: our mobile responsive drawer for the split-pane transcript view had a small z-index overlap with the sticky player."),
        ("Alex Rivera", 7.0, "Carlos mentioned fixing that in the design tokens branch. Maya, can you verify his PR on staging before end of day?"),
        ("Maya Lin", 7.0, "Yes, I will review and merge Carlos's sticky player z-index fix right after this call."),
        ("Jordan Patel", 9.0, "On pricing and packaging, sales asked whether AI Copilot summaries stay included in the Pro tier or require an add-on."),
        ("Alex Rivera", 8.0, "For Q4, include unlimited AI summaries in Pro so adoption isn't gated. We can evaluate usage-based enterprise tiers in Q1."),
        ("Samira Khan", 8.0, "To protect unit economics, I'll add a soft per-workspace daily burst cap with clear telemetry alerts in Grafana."),
        ("Jordan Patel", 8.0, "Perfect. I'll update the pricing FAQ and onboarding email sequence so account executives share consistent messaging."),
        ("Maya Lin", 8.0, "Also, do we want automated Slack digests turned on by default for beta workspaces?"),
        ("Alex Rivera", 8.0, "Keep Slack digests opt-in during beta so we don't spam shared channels while teams are testing sample meetings."),
        ("Samira Khan", 8.0, "Makes sense. I'll toggle the default flag to false in our seed configuration and add an explicit opt-in banner."),
        ("Jordan Patel", 8.0, "I'll send the beta welcome guide and feedback form to all 45 design partners by Friday at noon."),
        ("Maya Lin", 8.0, "We'll schedule a quick 15-minute go/no-go checkpoint Monday morning at 9:30 AM PT once the load test passes."),
        ("Alex Rivera", 7.0, "Sounds like a crisp plan. Thanks everyone—let's ship a rock-solid beta next week."),
    ]
    m1_segs, m1_dur = _build_segments(m1_turns)

    # Meeting 2: 21 segments
    m2_turns: list[tuple[str, float, str]] = [
        ("Alex Rivera", 7.0, "Welcome Elena and David. Let's review Acme Corp's enterprise onboarding milestones ahead of their 300-seat rollout."),
        ("Elena Rostova", 9.0, "Acme's IT security team approved our SOC 2 Type II report yesterday, which unblocks SSO configuration via Okta."),
        ("David Kim", 8.0, "Awesome news. Their Solutions Architect asked if we support custom data retention windows per department."),
        ("Alex Rivera", 8.0, "Retention policies are configurable at the workspace level today, with department overrides slated for next month."),
        ("Elena Rostova", 8.0, "I explained that in yesterday's call and they're comfortable starting with a 90-day global retention policy."),
        ("David Kim", 9.0, "Great. Next priority is importing their 1,200 historical Zoom recordings and VTT transcripts into the shared library."),
        ("Alex Rivera", 7.0, "Have we tested batch ingestion for VTT files with mixed speaker label formats?"),
        ("David Kim", 9.0, "Yes, I ran a dry run on 50 sample files from Acme. Two files had missing cue timestamps, so we added a fallback word-rate estimator."),
        ("Elena Rostova", 8.0, "Their VP of Sales also wants a dedicated enablement workshop for 40 account executives next Wednesday."),
        ("Alex Rivera", 8.0, "I can co-host the enablement session and walk through interactive transcript search and action item tracking."),
        ("Elena Rostova", 8.0, "Perfect. I'll send out the calendar invite to Acme's champions with a customized agenda by tomorrow afternoon."),
        ("David Kim", 8.0, "One blocker to watch: Acme's firewall whitelisting for outbound webhook notifications isn't complete yet."),
        ("Alex Rivera", 7.0, "Let's share our static egress IP list with their network admin today so webhooks don't stall CRM sync."),
        ("David Kim", 8.0, "I'll attach the static IP documentation in a follow-up email right after this sync."),
        ("Elena Rostova", 8.0, "They also asked for sample executive summary templates tailored for QBRs and customer renewal calls."),
        ("Alex Rivera", 8.0, "Let's prepare three QBR summary examples using anonymized call transcripts and upload them into their sandbox workspace."),
        ("David Kim", 8.0, "I can seed those three sample meetings into Acme's staging tenant before Friday."),
        ("Elena Rostova", 8.0, "Target go-live for the first 100 pilot users is Monday the 18th, followed by the remaining 200 seats two weeks later."),
        ("Alex Rivera", 7.0, "Let's track pilot adoption daily—specifically weekly active listeners and action items completed."),
        ("David Kim", 8.0, "I'll set up a dedicated onboarding dashboard view so we can spot any drop-off in week one."),
        ("Elena Rostova", 7.0, "Thanks both! Feeling very confident about hitting Acme's rollout date."),
    ]
    m2_segs, m2_dur = _build_segments(m2_turns)

    # Meeting 3: 20 segments
    m3_turns: list[tuple[str, float, str]] = [
        ("Maya Lin", 7.0, "Let's dive into our frontend performance audit. Largest Contentful Paint on the meetings library jumped from 1.4s to 2.7s."),
        ("Priya Nair", 8.0, "I profiled the bundle yesterday and spotted two culprits: we were importing all Lucide icons dynamically and shipping unmemoized transcript rows."),
        ("Carlos Mendez", 8.0, "On the CSS side, the dashboard skeleton cards were triggering layout shifts because avatar container widths weren't fixed."),
        ("Maya Lin", 8.0, "That explains the 0.18 Cumulative Layout Shift score in Lighthouse. Fixing fixed dimensions on avatar stacks should drop CLS near zero."),
        ("Priya Nair", 9.0, "Exactly. Also, when a meeting has 200+ transcript segments, re-rendering every row on each audio timeupdate event caused frame drops."),
        ("Carlos Mendez", 8.0, "How are we isolating the active segment state now?"),
        ("Priya Nair", 9.0, "I moved active segment tracking to a lightweight binary search index lookup and wrapped individual segment rows in React.memo."),
        ("Maya Lin", 8.0, "Nice! Did that eliminate the 60fps stutter during rapid scrubbing on the audio seek bar?"),
        ("Priya Nair", 8.0, "Yes, scrubbing across a 45-minute meeting now stays under 4 milliseconds per frame in Chrome DevTools."),
        ("Carlos Mendez", 8.0, "I'll also audit our font loading strategy—switching to next/font with swap display removed the flash of unstyled text."),
        ("Maya Lin", 7.0, "What about initial API payload size on the home dashboard?"),
        ("Priya Nair", 8.0, "Right now `/api/meetings` returns compact list metadata instead of full transcript arrays, which cut initial JSON payload by 88 percent."),
        ("Carlos Mendez", 7.0, "Let's make sure the loading skeletons match the exact 76px height of each meeting card so hydration feels seamless."),
        ("Maya Lin", 8.0, "Priya, can you add a Playwright performance smoke test in CI so bundle regressions get flagged on pull requests?"),
        ("Priya Nair", 8.0, "Sure, I'll wire up a Lighthouse CI budget check targeting 95+ performance before Friday."),
        ("Carlos Mendez", 8.0, "I'll push the avatar stack dimension fixes and skeleton alignment PR this afternoon."),
        ("Maya Lin", 8.0, "Don't forget to test keyboard navigation and focus rings across the search filter bar as well."),
        ("Carlos Mendez", 8.0, "Already on my checklist—tab order across the sidebar, filter pills, and meeting cards is clean."),
        ("Priya Nair", 8.0, "Once both PRs land, I'll re-run the Lighthouse trace and post the before/after metrics in engineering."),
        ("Maya Lin", 6.0, "Great work team. Let's wrap up and get those PRs reviewed."),
    ]
    m3_segs, m3_dur = _build_segments(m3_turns)

    # Meeting 4: 22 segments
    m4_turns: list[tuple[str, float, str]] = [
        ("Alex Rivera", 7.0, "Welcome to our weekly GTM and pipeline review. Marcus, how are Q4 enterprise pipeline numbers tracking?"),
        ("Marcus Vance", 9.0, "We added 420K in qualified pipeline this week, driven largely by inbound interest from engineering-led SaaS teams."),
        ("Hannah Cho", 8.0, "Our product-led conversion rate from free workspace to Pro jumped to 11.4 percent after highlighting AI action items."),
        ("Jordan Patel", 8.0, "Customers tell us the biggest aha moment is clicking an action item and jumping straight to the exact audio timestamp."),
        ("Alex Rivera", 8.0, "That bidirectional audio sync is definitely our sharpest differentiator in demos. Are AEs leading with it?"),
        ("Marcus Vance", 8.0, "Not consistently yet. Half our discovery decks still open with generic meeting recording slides instead of live transcript search."),
        ("Hannah Cho", 8.0, "Let's record a crisp 90-second interactive walkthrough video focusing on transcript search and one-click chapter jumping."),
        ("Jordan Patel", 8.0, "I can script that demo flow with Marcus tomorrow and publish it to our sales enablement hub."),
        ("Alex Rivera", 7.0, "Great idea. What are the top objections popping up in late-stage enterprise deals?"),
        ("Marcus Vance", 9.0, "Two main objections: compliance teams ask about regional data residency, and managers want CRM auto-sync for HubSpot and Salesforce."),
        ("Alex Rivera", 8.0, "CRM integrations are on our near-term integrations roadmap. In the meantime, let's give reps a clear timeline sheet they can share."),
        ("Hannah Cho", 8.0, "Also, our webinar with RevOps leaders next Thursday already has 640 registrants."),
        ("Jordan Patel", 8.0, "I'll prepare a downloadable 'Post-Meeting Workflow Playbook' PDF as the post-webinar follow-up asset."),
        ("Marcus Vance", 8.0, "Please include three concrete metrics on time saved per manager—those ROI numbers help champions justify budget."),
        ("Hannah Cho", 8.0, "We surveyed 120 customers last month and the median time saved was 4.5 hours per week per team lead."),
        ("Alex Rivera", 7.0, "That 4.5 hours/week benchmark is gold. Feature it prominently on the landing page and webinar slides."),
        ("Jordan Patel", 8.0, "Updated on my list. I'll circulate the final webinar deck for review by Tuesday morning."),
        ("Marcus Vance", 8.0, "One more ask: can we fast-track two mid-market annual contracts awaiting legal redlines?"),
        ("Alex Rivera", 7.0, "Send both redlines to me right after this call and I'll review them with counsel today."),
        ("Hannah Cho", 8.0, "I'll also launch our targeted LinkedIn retargeting campaign for teams searching for Fireflies alternatives."),
        ("Marcus Vance", 8.0, "Awesome. If we close those two annual deals this week, we hit 78 percent of our monthly quota early."),
        ("Alex Rivera", 6.0, "Strong momentum all around. Let's execute cleanly and reconvene next Monday."),
    ]
    m4_segs, m4_dur = _build_segments(m4_turns)

    # Meeting 5: 21 segments
    m5_turns: list[tuple[str, float, str]] = [
        ("Priya Nair", 7.0, "Let's walk through the API v2 rate limiting and security architecture review before we expose public webhooks."),
        ("Samira Khan", 8.0, "Currently our REST endpoints use a simple fixed-window counter per IP, which creates burst spikes at minute boundaries."),
        ("David Kim", 8.0, "Switching to a sliding-window token bucket keyed by workspace ID and API token will smooth out legitimate burst traffic."),
        ("Priya Nair", 8.0, "Agreed. What limits are we setting for standard versus enterprise workspaces?"),
        ("Samira Khan", 8.0, "Standard workspaces get 120 requests per minute with a burst of 30; enterprise tenants get 600 requests per minute."),
        ("David Kim", 8.0, "We should also return standard X-RateLimit-Remaining and Retry-After headers so client SDKs back off gracefully."),
        ("Priya Nair", 8.0, "Next topic: signed webhooks. Every outbound webhook payload needs an HMAC-SHA256 signature header with a timestamp."),
        ("Samira Khan", 8.0, "Yes, rejecting replays older than 5 minutes prevents stale payload injection even if a network trace is intercepted."),
        ("David Kim", 8.0, "Let's also enforce strict Pydantic validation and sanitize uploaded `.vtt` and `.txt` filenames to prevent path traversal."),
        ("Priya Nair", 8.0, "Good point—we already strip directory components with Path.name and enforce UTF-8 decoding with a 10MB upload ceiling."),
        ("Samira Khan", 8.0, "What about database cascade integrity when a workspace admin deletes a sensitive meeting?"),
        ("David Kim", 8.0, "SQLite foreign keys with PRAGMA foreign_keys=ON and ORM cascade delete-orphan wipe segments, summaries, and action items atomically."),
        ("Priya Nair", 8.0, "Let's verify that deleting a meeting also unlinks any generated audio artifact from static storage."),
        ("Samira Khan", 8.0, "Already implemented in our delete handler, and we keep bundled sample fixtures protected from accidental deletion."),
        ("David Kim", 8.0, "On CORS configuration, we should explicitly allow localhost:3000 in development and read FRONTEND_URL from environment variables."),
        ("Priya Nair", 8.0, "No wildcard origins with credentials—always explicit origin allowlists."),
        ("Samira Khan", 8.0, "I'll draft the API v2 security RFC and circulate it for sign-off by Thursday."),
        ("David Kim", 8.0, "I'll write automated integration tests covering malformed JSON uploads, 422 validation errors, and cascade deletes."),
        ("Priya Nair", 8.0, "And I'll configure request latency logging middleware so slow queries above 200ms are surfaced immediately."),
        ("Samira Khan", 7.0, "Everything looks thorough. Let's target security sign-off before next sprint planning."),
        ("David Kim", 6.0, "Sounds good. I'll push the validation test suite this afternoon."),
    ]
    m5_segs, m5_dur = _build_segments(m5_turns)

    # Meeting 6: 20 segments
    m6_turns: list[tuple[str, float, str]] = [
        ("Carlos Mendez", 7.0, "Thanks for jumping on. Today we're finalizing our Fireflies workspace design system tokens and accessibility contrast checks."),
        ("Elena Rostova", 8.0, "I reviewed the color palette in Figma: crisp `#F8FAFC` app canvas, `#FFFFFF` cards, `#E2E8F0` borders, and `#6366F1` indigo accents."),
        ("Alex Rivera", 8.0, "It feels super clean and recognizable. How did the contrast audit go on the pastel speaker badges?"),
        ("Carlos Mendez", 8.0, "We paired pastel tinted backgrounds with deeper 700-weight text shades so every speaker pill clears WCAG AA 4.5:1 contrast."),
        ("Elena Rostova", 8.0, "What about active transcript highlighting when audio playback advances through segments?"),
        ("Carlos Mendez", 8.0, "Active lines get a subtle `#EEF2FF` indigo tint, a 3px `#6366F1` left accent bar, and smooth scroll-into-view without jarring jumps."),
        ("Alex Rivera", 8.0, "Love that. Make sure clicking a timestamp pill or anywhere on the transcript row feels clearly interactive with hover states."),
        ("Elena Rostova", 8.0, "On the split-pane Notepad layout, how should panels stack on smaller laptop screens or tablets?"),
        ("Carlos Mendez", 8.0, "On desktop we use a 42/58 split between AI Summary and Transcript; below 1024px it stacks cleanly with tab switches."),
        ("Alex Rivera", 8.0, "Let's keep the bottom sticky media player visible at all times so users never lose play/pause or speed controls while reading."),
        ("Carlos Mendez", 8.0, "Confirmed—the sticky player bar sits pinned at the bottom with Play/Pause, -10s/+10s skip buttons, seek slider, and 1x to 2x speed."),
        ("Elena Rostova", 8.0, "Are we using Sonner toasts for instant feedback on creating meetings, editing titles, and toggling action items?"),
        ("Alex Rivera", 7.0, "Yes, every CRUD action should surface a crisp confirmation toast so nothing feels silent."),
        ("Carlos Mendez", 8.0, "Also, for placeholder sections like Live Bot, Integrations, and Team Sharing, we designed a branded Coming Soon modal and dedicated pages."),
        ("Elena Rostova", 8.0, "No dead buttons anywhere—every nav link and CTA either executes a real workflow or opens a polished preview state."),
        ("Alex Rivera", 8.0, "Elena, can you update the empty-state illustrations for zero search matches so users can clear filters in one click?"),
        ("Elena Rostova", 8.0, "Sure thing! I'll deliver the updated empty-state copy and icon specs by tomorrow morning."),
        ("Carlos Mendez", 8.0, "And I'll export the finalized Tailwind color tokens and spacing guidelines into our component documentation."),
        ("Alex Rivera", 7.0, "Perfect. Once those land, our UI implementation can stay 100 percent consistent across every route."),
        ("Carlos Mendez", 6.0, "Awesome—thanks both for the quick alignment!"),
    ]
    m6_segs, m6_dur = _build_segments(m6_turns)

    return [
        {
            "title": "Q4 Product Roadmap & AI Copilot Launch Review",
            "date": now - timedelta(days=1, hours=4),
            "duration_seconds": m1_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}q4_roadmap.wav",
            "participants": [
                ("Alex Rivera", "alex.rivera@fireflies-clone.io"),
                ("Maya Lin", "maya.lin@fireflies-clone.io"),
                ("Jordan Patel", "jordan.patel@fireflies-clone.io"),
                ("Samira Khan", "samira.khan@fireflies-clone.io"),
            ],
            "segments": m1_segs,
            "overview": (
                "The product, engineering, and GTM leads aligned on the Q4 AI Copilot beta launch for 45 design partners. "
                "Key decisions included optimizing long-transcript inference latency via parallel chunking to bring P95 below 1s, "
                "including unlimited AI summaries in the Pro tier for Q4, and keeping Slack digests opt-in during beta."
            ),
            "key_points": [
                "45 design partners are queued for Tuesday's AI Copilot beta rollout.",
                "Parallel map-reduce chunking reduces P95 summary latency from 2.4s to 900ms on 40+ minute calls.",
                "Unlimited AI summaries remain included in the Pro plan for Q4 with a soft daily burst cap for unit economics.",
                "Automated Slack digests stay opt-in during beta to avoid noisy channel notifications.",
            ],
            "outline_chapters": [
                {
                    "title": "Beta Readiness & Launch Scope",
                    "timestamp": m1_segs[0]["start_time"],
                    "summary": "Reviewed staging readiness for search, summary cards, and the 45-partner waitlist.",
                },
                {
                    "title": "Inference Latency & Streaming UX",
                    "timestamp": m1_segs[3]["start_time"],
                    "summary": "Addressed P95 2.4s latency using parallel chunking and streaming progress indicators.",
                },
                {
                    "title": "Pricing Packaging & Slack Defaults",
                    "timestamp": m1_segs[12]["start_time"],
                    "summary": "Locked Pro tier inclusion for Q4, burst telemetry alerts, and opt-in Slack digests.",
                },
                {
                    "title": "Launch Checklist & Checkpoint",
                    "timestamp": m1_segs[18]["start_time"],
                    "summary": "Assigned partner onboarding comms and scheduled Monday morning go/no-go review.",
                },
            ],
            "action_items": [
                ("Pair with Samira to implement streaming summary progress indicators", "Maya Lin", False, m1_segs[6]["start_time"]),
                ("Review and merge Carlos's sticky media player z-index fix on staging", "Maya Lin", True, m1_segs[10]["start_time"]),
                ("Add per-workspace daily burst cap and Grafana telemetry alerts", "Samira Khan", False, m1_segs[14]["start_time"]),
                ("Send beta welcome guide and feedback form to 45 design partners by Friday noon", "Jordan Patel", False, m1_segs[19]["start_time"]),
            ],
        },
        {
            "title": "Enterprise Customer Onboarding Sync — Acme Corp",
            "date": now - timedelta(days=3, hours=2),
            "duration_seconds": m2_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}acme_onboarding.wav",
            "participants": [
                ("Alex Rivera", "alex.rivera@fireflies-clone.io"),
                ("Elena Rostova", "elena.rostova@fireflies-clone.io"),
                ("David Kim", "david.kim@fireflies-clone.io"),
            ],
            "segments": m2_segs,
            "overview": (
                "Reviewed readiness for Acme Corp's 300-seat enterprise deployment. Okta SSO is unblocked following SOC 2 approval, "
                "historical VTT migration passed dry-run validation with fallback timing estimation, and pilot launch is confirmed for the 18th."
            ),
            "key_points": [
                "Acme IT security approved the SOC 2 Type II report, unblocking Okta SSO setup.",
                "Customer agreed to start with a 90-day global retention policy prior to department overrides.",
                "Dry run of 50 historical VTT files validated fallback timestamp estimation for missing cues.",
                "Rollout will proceed in two waves: 100 pilot seats on the 18th, followed by 200 seats two weeks later.",
            ],
            "outline_chapters": [
                {
                    "title": "Security Sign-Off & Retention Policy",
                    "timestamp": m2_segs[0]["start_time"],
                    "summary": "Confirmed Okta SSO readiness and 90-day global retention agreement.",
                },
                {
                    "title": "Historical VTT Transcript Migration",
                    "timestamp": m2_segs[5]["start_time"],
                    "summary": "Reviewed dry-run results for 1,200 historical Zoom recordings and VTT cues.",
                },
                {
                    "title": "Enablement & Firewall Whitelisting",
                    "timestamp": m2_segs[8]["start_time"],
                    "summary": "Planned AE workshop, static egress IP sharing, and QBR summary templates.",
                },
                {
                    "title": "Pilot Go-Live & Adoption Metrics",
                    "timestamp": m2_segs[17]["start_time"],
                    "summary": "Aligned on 100-seat pilot date and daily active listener tracking.",
                },
            ],
            "action_items": [
                ("Send calendar invite and workshop agenda to Acme champions", "Elena Rostova", True, m2_segs[10]["start_time"]),
                ("Share static egress IP documentation with Acme network admin for webhooks", "David Kim", False, m2_segs[13]["start_time"]),
                ("Seed three anonymized QBR summary examples into Acme sandbox workspace", "David Kim", False, m2_segs[16]["start_time"]),
                ("Set up pilot adoption dashboard tracking active listeners and completed tasks", "David Kim", False, m2_segs[19]["start_time"]),
            ],
        },
        {
            "title": "Frontend Performance & Core Web Vitals Audit",
            "date": now - timedelta(days=5, hours=6),
            "duration_seconds": m3_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}frontend_perf.wav",
            "participants": [
                ("Maya Lin", "maya.lin@fireflies-clone.io"),
                ("Priya Nair", "priya.nair@fireflies-clone.io"),
                ("Carlos Mendez", "carlos.mendez@fireflies-clone.io"),
            ],
            "segments": m3_segs,
            "overview": (
                "Diagnosed LCP and CLS regressions on the Meetings Library and optimized interactive transcript rendering during audio playback. "
                "Memoizing segment rows with binary-search active index lookup brought scrub latency under 4ms per frame."
            ),
            "key_points": [
                "LCP regression traced to dynamic icon imports and unmemoized transcript rows.",
                "Fixing explicit avatar stack dimensions eliminates 0.18 CLS layout shift on initial load.",
                "Binary search active segment lookup plus React.memo keeps audio scrubbing under 4ms/frame.",
                "Compact list payloads on GET /api/meetings reduced initial JSON transfer by 88%.",
            ],
            "outline_chapters": [
                {
                    "title": "LCP & CLS Regression Diagnosis",
                    "timestamp": m3_segs[0]["start_time"],
                    "summary": "Identified dynamic icon bundle bloat and skeleton avatar layout shifts.",
                },
                {
                    "title": "Transcript Sync Frame-Rate Optimization",
                    "timestamp": m3_segs[4]["start_time"],
                    "summary": "Applied binary search indexing and React.memo for 60fps audio scrubbing.",
                },
                {
                    "title": "Payload Reduction & CI Budgets",
                    "timestamp": m3_segs[10]["start_time"],
                    "summary": "Reviewed 88% JSON payload savings and upcoming Lighthouse CI checks.",
                },
            ],
            "action_items": [
                ("Push avatar stack fixed dimensions and skeleton height alignment PR", "Carlos Mendez", True, m3_segs[15]["start_time"]),
                ("Add Playwright and Lighthouse CI bundle budget check targeting 95+ score", "Priya Nair", False, m3_segs[14]["start_time"]),
                ("Verify keyboard tab order across sidebar, filter bar, and meeting cards", "Carlos Mendez", True, m3_segs[17]["start_time"]),
                ("Post before-and-after Lighthouse trace metrics in engineering channel", "Priya Nair", False, m3_segs[18]["start_time"]),
            ],
        },
        {
            "title": "Series B GTM & Pipeline Strategy Weekly",
            "date": now - timedelta(days=8, hours=3),
            "duration_seconds": m4_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}gtm_pipeline.wav",
            "participants": [
                ("Alex Rivera", "alex.rivera@fireflies-clone.io"),
                ("Marcus Vance", "marcus.vance@fireflies-clone.io"),
                ("Hannah Cho", "hannah.cho@fireflies-clone.io"),
                ("Jordan Patel", "jordan.patel@fireflies-clone.io"),
            ],
            "segments": m4_segs,
            "overview": (
                "Reviewed $420K in newly qualified enterprise pipeline and an 11.4% PLG free-to-Pro conversion rate. "
                "Team agreed to center sales demos on live bidirectional audio-to-transcript sync and highlight the 4.5 hrs/week customer time-saved benchmark."
            ),
            "key_points": [
                "$420K qualified pipeline added this week; free-to-Pro conversion reached 11.4%.",
                "Customer survey of 120 teams showed a median 4.5 hours saved per manager every week.",
                "Top enterprise deal objections center on regional data residency and HubSpot/Salesforce auto-sync.",
                "640 registrants signed up for next Thursday's RevOps leadership webinar.",
            ],
            "outline_chapters": [
                {
                    "title": "Pipeline Velocity & Conversion Metrics",
                    "timestamp": m4_segs[0]["start_time"],
                    "summary": "Reviewed $420K weekly pipeline growth and 11.4% free-to-Pro conversion.",
                },
                {
                    "title": "Demo Positioning & Deal Objections",
                    "timestamp": m4_segs[5]["start_time"],
                    "summary": "Refocused AE demos on transcript sync and addressed CRM/residency questions.",
                },
                {
                    "title": "RevOps Webinar & ROI Playbook",
                    "timestamp": m4_segs[11]["start_time"],
                    "summary": "Aligned on 4.5 hrs/week benchmark asset and webinar slide timeline.",
                },
                {
                    "title": "Contract Redlines & Campaign Launch",
                    "timestamp": m4_segs[17]["start_time"],
                    "summary": "Fast-tracked two annual enterprise redlines and LinkedIn retargeting.",
                },
            ],
            "action_items": [
                ("Script 90-second interactive walkthrough video on transcript search and chapter sync", "Jordan Patel", False, m4_segs[7]["start_time"]),
                ("Prepare Post-Meeting Workflow Playbook PDF featuring 4.5 hrs/week ROI metric", "Jordan Patel", False, m4_segs[12]["start_time"]),
                ("Review legal redlines for two fast-track mid-market annual contracts today", "Alex Rivera", True, m4_segs[18]["start_time"]),
                ("Launch targeted LinkedIn retargeting campaign before Thursday webinar", "Hannah Cho", False, m4_segs[19]["start_time"]),
            ],
        },
        {
            "title": "API v2 Rate Limiting & Security Architecture Review",
            "date": now - timedelta(days=11, hours=5),
            "duration_seconds": m5_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}api_security.wav",
            "participants": [
                ("Priya Nair", "priya.nair@fireflies-clone.io"),
                ("Samira Khan", "samira.khan@fireflies-clone.io"),
                ("David Kim", "david.kim@fireflies-clone.io"),
            ],
            "segments": m5_segs,
            "overview": (
                "Completed security hardening review for API v2 and upcoming public webhooks. "
                "Approved sliding-window token bucket rate limits, HMAC-SHA256 replay-protected webhook signatures, strict upload sanitization, and cascading SQLite deletes."
            ),
            "key_points": [
                "Replace fixed-window IP limits with workspace-keyed sliding-window token buckets (120/min standard, 600/min enterprise).",
                "Sign outbound webhooks with HMAC-SHA256 and reject replays older than 5 minutes.",
                "Sanitize transcript upload filenames, enforce UTF-8 decoding, and apply a 10MB upload limit.",
                "Verify explicit CORS allowlisting for localhost:3000 and environment-driven FRONTEND_URL.",
            ],
            "outline_chapters": [
                {
                    "title": "Sliding-Window Rate Limiting",
                    "timestamp": m5_segs[0]["start_time"],
                    "summary": "Defined workspace token bucket tiers and Retry-After response headers.",
                },
                {
                    "title": "Webhook Signing & Upload Sanitization",
                    "timestamp": m5_segs[6]["start_time"],
                    "summary": "Specified HMAC-SHA256 anti-replay checks and safe transcript file parsing.",
                },
                {
                    "title": "Cascade Deletion & CORS Policy",
                    "timestamp": m5_segs[11]["start_time"],
                    "summary": "Confirmed atomic SQLite cascade deletes, audio cleanup, and strict origin allowlists.",
                },
            ],
            "action_items": [
                ("Draft API v2 security RFC and circulate for engineering sign-off by Thursday", "Samira Khan", False, m5_segs[16]["start_time"]),
                ("Write integration tests for malformed JSON uploads, 422 errors, and cascade deletes", "David Kim", True, m5_segs[17]["start_time"]),
                ("Add request latency logging middleware flagging queries over 200ms", "Priya Nair", False, m5_segs[18]["start_time"]),
            ],
        },
        {
            "title": "Design System Tokens & Accessibility Alignment",
            "date": now - timedelta(days=15, hours=1),
            "duration_seconds": m6_dur,
            "audio_filename": f"{SEEDED_AUDIO_PREFIX}design_tokens.wav",
            "participants": [
                ("Carlos Mendez", "carlos.mendez@fireflies-clone.io"),
                ("Elena Rostova", "elena.rostova@fireflies-clone.io"),
                ("Alex Rivera", "alex.rivera@fireflies-clone.io"),
            ],
            "segments": m6_segs,
            "overview": (
                "Finalized Fireflies workspace visual tokens, WCAG AA speaker badge contrast, split-pane responsive stacking, "
                "and consistent Sonner toast feedback and Coming Soon placeholder states across navigation."
            ),
            "key_points": [
                "Locked Fireflies light palette: #F8FAFC canvas, #FFFFFF surfaces, #E2E8F0 borders, and #6366F1 indigo accents.",
                "Pastel speaker badges paired with 700-weight dark text clear WCAG AA 4.5:1 contrast.",
                "Desktop 42/58 split-pane layout transitions cleanly to tabbed panels below 1024px with persistent sticky audio bar.",
                "Every placeholder nav route and live-bot button surfaces a polished Coming Soon experience with zero dead links.",
            ],
            "outline_chapters": [
                {
                    "title": "Color Tokens & Speaker Badge Contrast",
                    "timestamp": m6_segs[0]["start_time"],
                    "summary": "Reviewed Fireflies surface palette and WCAG AA contrast validation.",
                },
                {
                    "title": "Split-Pane & Sticky Audio Controls",
                    "timestamp": m6_segs[4]["start_time"],
                    "summary": "Defined active line tinting, responsive breakpoints, and persistent playback controls.",
                },
                {
                    "title": "Toasts, Placeholders & Empty States",
                    "timestamp": m6_segs[11]["start_time"],
                    "summary": "Confirmed Sonner toast coverage, Coming Soon modals, and zero-result filter states.",
                },
            ],
            "action_items": [
                ("Deliver updated empty-state copy and icon specs for zero search matches", "Elena Rostova", True, m6_segs[16]["start_time"]),
                ("Export finalized Tailwind color tokens and spacing guidelines to docs", "Carlos Mendez", True, m6_segs[17]["start_time"]),
                ("Audit all Coming Soon modal triggers across navbar and sidebar routes", "Alex Rivera", False, m6_segs[14]["start_time"]),
            ],
        },
    ]


def seed_database_if_empty(db: Session) -> bool:
    """Populate initial meetings into SQLite if the meetings table is empty.

    Returns True if seeding ran, False if records already existed.
    """
    existing_count = db.query(Meeting).count()
    if existing_count > 0:
        # Ensure static audio files still exist for seeded meetings on restart
        for meeting in db.query(Meeting).all():
            if meeting.audio_url and meeting.audio_url.startswith("/static/audio/"):
                filename = meeting.audio_url.split("/")[-1]
                generate_meeting_audio(filename, meeting.duration_seconds)
        return False

    for item in _seeded_meetings_data():
        audio_url = generate_meeting_audio(item["audio_filename"], item["duration_seconds"])
        meeting = Meeting(
            title=item["title"],
            date=item["date"],
            duration_seconds=item["duration_seconds"],
            audio_url=audio_url,
            status="completed",
        )
        db.add(meeting)
        db.flush()

        for name, email in item["participants"]:
            db.add(
                Participant(
                    meeting_id=meeting.id,
                    name=name,
                    email=email,
                    avatar_color=pick_avatar_color(name),
                )
            )

        for seg in item["segments"]:
            db.add(
                TranscriptSegment(
                    meeting_id=meeting.id,
                    speaker_name=seg["speaker_name"],
                    start_time=seg["start_time"],
                    end_time=seg["end_time"],
                    text=seg["text"],
                )
            )

        db.add(
            Summary(
                meeting_id=meeting.id,
                overview=item["overview"],
                key_points=item["key_points"],
                outline_chapters=item["outline_chapters"],
            )
        )

        for text, assignee, is_completed, timestamp in item["action_items"]:
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    text=text,
                    assignee=assignee,
                    is_completed=is_completed,
                    timestamp=timestamp,
                )
            )

    db.commit()
    return True
