# Fireflies.ai Clone — Meeting Notes & Transcription Platform

A fullstack Fireflies.ai clone built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **FastAPI + SQLAlchemy + SQLite**. Designed to replicate the Fireflies.ai workspace experience—featuring a Meetings Library, interactive split-pane Notepad detail view, AI-style summaries, chapters, action items, full CRUD persistence, and bidirectional audio-to-transcript sync.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, TypeScript), Tailwind CSS v4, `lucide-react`, `sonner` |
| **Backend** | Python 3.10+, FastAPI, SQLAlchemy ORM, Pydantic v2, Uvicorn |
| **Database** | SQLite (`backend/fireflies.db`) with `PRAGMA foreign_keys=ON` and startup auto-seeding |
| **Audio** | Bundled offline mono `.wav` audio files served via FastAPI `/static/audio/` |

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Next.js Frontend (localhost:3000)"]
    API["FastAPI Backend (localhost:8000/api)"]
    Static["FastAPI StaticFiles (/static/audio)"]
    Services["Transcript Parser & Deterministic Summarizer"]
    DB[("SQLite (fireflies.db)")]

    Browser -->|"REST JSON / Multipart Upload"| API
    Browser -->|"HTML5 Audio Stream"| Static
    API --> Services
    API --> DB
```

### Project Structure

```text
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, static audio mount, startup seed
│   │   ├── database.py          # SQLite engine, SessionLocal, Base, FK pragma
│   │   ├── models.py            # 5 normalized SQLAlchemy models with cascade deletes
│   │   ├── schemas.py           # Pydantic v2 request/response schemas
│   │   ├── seed.py              # Auto-seeder for 6 rich realistic meetings
│   │   ├── routers/
│   │   │   ├── meetings.py      # /api/meetings endpoints
│   │   │   └── action_items.py  # /api/meetings/{id}/action-items & /api/action-items/{id}
│   │   └── services/
│   │       ├── audio_generator.py     # Lightweight offline WAV generator
│   │       ├── transcript_parser.py   # .txt, .vtt, .json, and raw text parsers
│   │       └── summary_generator.py   # Deterministic summary, chapters & tasks extractor
│   ├── static/audio/            # Generated sample audio tracks
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── app/                 # App Router pages (/, /meetings/[id], /integrations, /team, /settings)
    │   ├── components/
    │   │   ├── layout/          # AppShell, Sidebar, TopNavbar, ComingSoonModal
    │   │   ├── meetings/        # MeetingCard, FilterBar, CreateMeetingModal, EditMeetingModal, DeleteMeetingModal
    │   │   └── detail/          # SummaryPanel, ActionItemsList, TranscriptPanel, MediaPlayer
    │   ├── lib/                 # api.ts (typed REST client), utils.ts
    │   └── types/               # meeting.ts
    ├── .env.example
    └── package.json
```

---

## Database Schema (SQLite)

```mermaid
erDiagram
    meetings ||--o{ participants : "has (CASCADE)"
    meetings ||--o{ transcript_segments : "contains (CASCADE)"
    meetings ||--|| summaries : "has 1-to-1 (CASCADE)"
    meetings ||--o{ action_items : "tracks (CASCADE)"

    meetings {
        string id PK
        string title
        datetime date
        int duration_seconds
        string audio_url
        string status
        datetime created_at
        datetime updated_at
    }
    participants {
        int id PK
        string meeting_id FK
        string name
        string email
        string avatar_color
    }
    transcript_segments {
        int id PK
        string meeting_id FK
        string speaker_name
        float start_time
        float end_time
        text text
    }
    summaries {
        int id PK
        string meeting_id FK
        text overview
        json key_points
        json outline_chapters
    }
    action_items {
        int id PK
        string meeting_id FK
        string text
        string assignee
        bool is_completed
        float timestamp
    }
```

---

## API Overview

All endpoints live under `/api` (interactive OpenAPI docs available at `http://localhost:8000/docs`):

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend readiness check |
| `GET` | `/api/meetings` | List meetings (`search`, `participant`, `date_from`, `date_to`, `sort=newest\|oldest`) |
| `POST` | `/api/meetings` | Create meeting from JSON (`raw_transcript` or `segments`) or multipart upload (`.txt`, `.vtt`, `.json`) |
| `GET` | `/api/meetings/{id}` | Get full meeting detail (participants, segments, summary, action items) |
| `PATCH` | `/api/meetings/{id}` | Update meeting `title` and/or `participants` |
| `DELETE` | `/api/meetings/{id}` | Delete meeting and cascade-delete all child records |
| `POST` | `/api/meetings/{id}/action-items` | Create an action item for a meeting |
| `PATCH` | `/api/action-items/{item_id}` | Toggle `is_completed` or edit `text`, `assignee`, `timestamp` |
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

On startup, FastAPI automatically creates `backend/fireflies.db`, generates offline sample `.wav` tracks in `backend/static/audio/`, and seeds **6 rich meetings** (each with 20–22 transcript segments, summaries, chapters, and action items) if the database is empty.

### 2. Start the Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## Environment Variables & Deployment Readiness

- **Backend (`backend/.env`):**
  - `FRONTEND_URL`: Production frontend origin(s) for CORS (defaults to allowing `http://localhost:3000` and `http://127.0.0.1:3000`; supports comma-separated origins).
- **Frontend (`frontend/.env.local`):**
  - `NEXT_PUBLIC_API_URL`: Backend base URL (defaults to `http://localhost:8000`).

---

## Assumptions & Design Decisions

1. **Offline-First Audio & Summaries:** Rather than depending on external paid LLM APIs or third-party audio CDNs, the backend uses a deterministic transcript parser/summarizer and generates compact 8kHz mono `.wav` audio files matching each meeting's exact duration so HTML5 `<audio>` scrubbing and bidirectional transcript sync work reliably offline.
2. **Transcript Parsing Fallbacks:** `.txt` and pasted transcripts parse explicit `[MM:SS]` / `[HH:MM:SS]` timestamps when present and fall back to sequential word-count timing (~2.5 words/sec, minimum 3s per turn) when omitted. `.json` uploads support both top-level segment arrays and wrapped `{title, date, participants, segments}` objects, returning `422` on malformed input.
3. **Placeholder Surfaces:** Live call bot (`Add to Live Meeting`), `/integrations`, `/team`, `/settings`, and `Share` are implemented as Fireflies-styled UI surfaces and Coming Soon modals with zero dead links, while assuming a default logged-in demo user (**Alex Rivera**).
