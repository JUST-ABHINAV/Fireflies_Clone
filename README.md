# Fireflies.ai Clone — Meeting Notes & Transcription Platform

A fullstack clone of **Fireflies.ai** built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)** and **FastAPI + SQLAlchemy + SQLite**. Designed around the Fireflies workspace experience—combining a Meetings Library, Home launcher, interactive 3-pane Meeting Notepad, deterministic AI-style summaries/chapters, full meeting & action-item CRUD, and bidirectional audio-to-transcript sync.

---

## Live Demo

- **Frontend (Vercel):** https://fireflies-clone-wine.vercel.app/
- **Backend API & Swagger Docs (Railway):** https://firefliesclone-production-cdb65ba5.up.railway.app/docs

---

## Implemented Specifications

### Core Features
- **Meetings Library (`/`):** Date-grouped meetings list (`Today`, `This Week`, `Earlier`), ownership toggle (`Hosted by me` / `Shared with me`), expandable inline search, participant/date-range/recency filters (`newest` / `oldest`), custom local `#channels`, and a collapsible right-hand `Ask Fred` assistant panel.
- **Meeting Detail Notepad (`/meetings/[id]`):**
  - **Left Tool Rail & Drawer:** Smart Search (client-side speaker WPM, talk-time percentage rings, AI filter counts for questions/dates/metrics/tasks, sentiment bars, topic trackers), Clip placeholder, and session Comments.
  - **Center Notes Document:** Overview, clickable `(MM:SS)` chapter timestamps, assignee-grouped Action Items checklist with full SQLite CRUD (add, inline edit, toggle completion, delete), summary rating strip (`Love the New Notepad?` modal), and follow-up prompt chips.
  - **Floating Bottom Media Player:** HTML5 `<audio>` player with interactive seek bar, `0.75x–3x` speed menu, `ArrowLeft`/`ArrowRight` (`±10s`) shortcuts, copy summary, and `.md`/`.txt` export.
  - **Right Docked Panel:** `Transcript` (default active tab) with speaker filter, regex-escaped `<mark>` search highlighting, prev/next match navigation, click-to-seek, and active-segment auto-scroll; plus meeting-scoped `AskFred` Q&A.
- **Full Persistence & Ingestion (`POST /api/meetings`):** Create meetings via multipart file upload (`.txt`, `.vtt`, `.json`) or pasted transcript text; edit meeting titles/participants (`PATCH`); cascade-delete meetings (`DELETE`).

### Workspace Surfaces & Bonus Features
- **Home Launcher (`/home`):** Center prompt launcher redirecting to `/?search=...`, quick-connect cards, and recent meetings preview.
- **Task Manager (`/tasks`):** Cross-meeting action items table aggregated from `/api/meetings` with real `PATCH` completion toggles.
- **Mocked / Placeholder Surfaces:** Live meeting bot (`Add to Live Meeting`), `/scheduler` (with split-pane Booking Link Settings modal), `/upgrade` (Pricing/Plan view), `/analytics` (Deal Intelligence gate), `/integrations` (`Discover`/`Connected` tabs + Quick-Connectors menu), `/team`, `/settings` (`localStorage`-backed preferences + Light/Dark theme), and `Invite` / `Share` modals. Assumes default demo user **Alex Rivera** (`alex.rivera@company.com`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js `16.5.1` (App Router, Turbopack, TypeScript `^5`), React `19.3.1`, Tailwind CSS `v4`, `lucide-react`, `sonner` |
| **Backend** | Python `3.10+`, FastAPI (`>=0.115.0`), SQLAlchemy (`>=2.0.35`), Pydantic v2 (`>=2.9.0`), Uvicorn |
| **Database** | SQLite (`backend/fireflies.db`) with `PRAGMA foreign_keys=ON` and idempotent startup seeding |
| **Audio** | Offline 8kHz 8-bit mono `.wav` tracks generated on demand and served via FastAPI `StaticFiles` (`/static/audio`) |

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Next.js App Router (localhost:3000)"]
    API["FastAPI REST API (localhost:8000/api)"]
    Static["FastAPI StaticFiles (/static/audio)"]
    Parser["Transcript Parser (.txt, .vtt, .json)"]
    Summarizer["Deterministic Summary & Task Extractor"]
    AudioGen["Offline Mono WAV Generator"]
    DB[("SQLite (fireflies.db)")]

    Browser -->|"REST JSON / Multipart Upload"| API
    Browser -->|"HTML5 Audio Stream"| Static
    API --> Parser
    API --> Summarizer
    API --> AudioGen
    API --> DB
    AudioGen --> Static
```

### Project Structure

```text
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app, CORS, /static mount, lifespan startup seed
│   │   ├── database.py                  # SQLite engine, SessionLocal, Base, PRAGMA foreign_keys=ON
│   │   ├── models.py                    # 5 SQLAlchemy models with ON DELETE CASCADE
│   │   ├── schemas.py                   # Pydantic v2 request/response schemas
│   │   ├── seed.py                      # Startup auto-seeder for 6 sample meetings
│   │   ├── routers/
│   │   │   ├── meetings.py              # /api/meetings CRUD, search/filter/sort, upload
│   │   │   └── action_items.py          # /api/meetings/{id}/action-items & /api/action-items/{id}
│   │   └── services/
│   │       ├── audio_generator.py       # 8kHz 8-bit mono WAV generator (5s–3600s)
│   │       ├── transcript_parser.py     # .txt, .vtt, .json, and raw text parsers
│   │       └── summary_generator.py     # Deterministic summary, chapters & action-item extractor
│   ├── static/audio/                    # Generated .wav audio files
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx               # Root layout, Geist fonts, AppShell, Fireflies metadata
    │   │   ├── globals.css              # Dark obsidian & light theme CSS variables, confetti keyframes
    │   │   ├── icon.svg                 # Segmented Fireflies SVG favicon
    │   │   ├── page.tsx                 # Meetings Library (/)
    │   │   ├── home/page.tsx            # Home launcher (/home)
    │   │   ├── meetings/[id]/page.tsx   # 3-pane Meeting Detail Notepad (/meetings/[id])
    │   │   ├── tasks/page.tsx           # Aggregated Task Manager (/tasks)
    │   │   ├── scheduler/page.tsx       # Scheduler & booking links (/scheduler)
    │   │   ├── upgrade/page.tsx         # Plan & billing comparison (/upgrade)
    │   │   ├── integrations/page.tsx    # Integrations & MCP directory (/integrations)
    │   │   ├── analytics/page.tsx       # Deal Intelligence & Analytics gate (/analytics)
    │   │   ├── team/page.tsx            # Team directory placeholder (/team)
    │   │   └── settings/page.tsx        # Recording, appearance & account settings (/settings)
    │   ├── components/
    │   │   ├── layout/                  # AppShell, Sidebar, TopNavbar, PromoBanner, modals
    │   │   ├── meetings/                # MeetingCard, FilterBar, AskFredPanel, CRUD modals
    │   │   ├── detail/                  # SummaryPanel, ActionItemsList, TranscriptPanel, MediaPlayer, DetailToolDrawer, MeetingRightPanel, FeedbackModal
    │   │   └── scheduler/               # BookingLinkModal
    │   ├── lib/                         # api.ts (typed REST client), theme.ts, utils.ts
    │   └── types/meeting.ts             # TypeScript API contracts
    ├── .env.example
    └── package.json
```

---

## Database Schema (SQLite)

Foreign keys are enforced on every SQLite connection via `PRAGMA foreign_keys=ON` (`backend/app/database.py`), enabling database-level `ON DELETE CASCADE` alongside SQLAlchemy ORM `cascade="all, delete-orphan"`.

```mermaid
erDiagram
    meetings ||--o{ participants : "has (CASCADE)"
    meetings ||--o{ transcript_segments : "contains (CASCADE)"
    meetings ||--|| summaries : "has 1-to-1 (CASCADE)"
    meetings ||--o{ action_items : "tracks (CASCADE)"

    meetings {
        string id PK "UUID string(36)"
        string title "not null, indexed"
        datetime date "UTC timestamp, indexed"
        int duration_seconds "not null"
        string audio_url "nullable (/static/audio/...)"
        string status "default completed"
        datetime created_at "UTC"
        datetime updated_at "UTC"
    }
    participants {
        int id PK "autoincrement"
        string meeting_id FK "CASCADE"
        string name "not null, indexed"
        string email "nullable"
        string avatar_color "hex color"
    }
    transcript_segments {
        int id PK "autoincrement"
        string meeting_id FK "CASCADE"
        string speaker_name "not null"
        float start_time "seconds"
        float end_time "seconds"
        text text "segment body"
    }
    summaries {
        int id PK "autoincrement"
        string meeting_id FK "unique, CASCADE"
        text overview "executive summary"
        json key_points "string[]"
        json outline_chapters "{title, timestamp, summary}[]"
    }
    action_items {
        int id PK "autoincrement"
        string meeting_id FK "CASCADE"
        string text "string(500)"
        string assignee "nullable"
        bool is_completed "default false"
        float timestamp "nullable seconds"
    }
```

---

## API Overview

All REST endpoints are mounted under `/api` (interactive Swagger UI at `http://localhost:8000/docs`).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend readiness check (`{"status": "ok"}`) |
| `GET` | `/api/meetings` | List meetings; supports `search`, `participant`, `date_from`, `date_to`, `sort=newest\|oldest` |
| `POST` | `/api/meetings` | Create meeting from JSON (`raw_transcript` or `segments`) or `multipart/form-data` (`.txt`, `.vtt`, `.json`); parses transcript, generates summary/chapters/tasks, and creates `.wav` audio |
| `GET` | `/api/meetings/{id}` | Fetch full meeting detail (`participants`, ordered `transcript_segments`, `summary`, `action_items`) |
| `PATCH` | `/api/meetings/{id}` | Update meeting `title` and/or `participants` |
| `DELETE` | `/api/meetings/{id}` | Delete meeting, cascade-delete child rows, and clean up generated non-seed audio |
| `POST` | `/api/meetings/{id}/action-items` | Create an action item (`201 Created`) |
| `PATCH` | `/api/action-items/{item_id}` | Toggle `is_completed` or update `text`, `assignee`, `timestamp` |
| `DELETE` | `/api/action-items/{item_id}` | Delete an action item |

---

## Local Setup & Run Instructions

### 1. Start the Backend (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On startup, FastAPI creates `backend/fireflies.db`, generates sample `.wav` files under `backend/static/audio/`, and seeds **6 realistic meetings** (with transcript segments, summaries, outline chapters, and action items) if the `meetings` table is empty.

### 2. Start the Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** for the Meetings Library (`/`), or **`http://localhost:3000/home`** for the Home launcher.

---

## Environment Variables

- **Backend (`backend/.env`):**
  - `FRONTEND_URL`: Allowed production frontend origin(s) for CORS (comma-separated; `http://localhost:3000` and `http://127.0.0.1:3000` are always allowed).
- **Frontend (`frontend/.env.local`):**
  - `NEXT_PUBLIC_API_URL`: Backend base URL (defaults to `http://localhost:8000`).

---

## Deployment Notes (Vercel + Railway)

- **Hosting Setup:**
  - **Frontend (`frontend/`):** Deployed on **Vercel** with `NEXT_PUBLIC_API_URL` configured to point to the Railway backend URL.
  - **Backend (`backend/`):** Deployed on **Railway** running `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, with `FRONTEND_URL` configured for CORS (`https://fireflies-clone-wine.vercel.app`).
- **Database Persistence:** The backend uses SQLite (`fireflies.db`) via SQLAlchemy ORM with foreign-key enforcement (`PRAGMA foreign_keys=ON`). All CRUD operations persist across page reloads while the container is running. Because Railway containers use an ephemeral filesystem across redeployments or restarts unless a persistent volume is attached, a fresh container boot automatically recreates `fireflies.db` and seeds the 6 default meetings and `.wav` audio tracks via idempotent startup seeding (`seed.py`). Running locally preserves all data permanently on disk.

---

## Assumptions & Design Decisions

1. **Offline-First Audio & Deterministic Summarization:** To avoid external paid LLM or audio CDN dependencies, the backend uses a deterministic transcript parser and summary/chapter/task extractor (`summary_generator.py`) and generates compact 8kHz 8-bit mono `.wav` tracks matching each meeting's exact duration (`audio_generator.py`) so HTML5 `<audio>` scrubbing and bidirectional transcript sync work reliably offline.
2. **Transcript Parsing Fallbacks:** `.txt` and pasted transcripts extract `[MM:SS]` / `[HH:MM:SS]` timestamps when present and fall back to sequential word-count timing when omitted; `.json` uploads support both top-level segment arrays and `{title, date, participants, segments}` objects, returning `422` on invalid input.
3. **Browser-Local Demo State:** Custom `#channels`, recording settings, and theme preference (`dark`/`light`) are persisted in browser `localStorage`, while meetings, transcripts, summaries, and action items persist in SQLite via FastAPI.
