# SWE Prep Speedrun

Local-first SWE technical interview prep dashboard with Cyber-Glassmorphism UI, conceptual quizzes, coding exercises, and local CLI agent integration.

## Stack

- **Frontend:** React + TypeScript + Bun + Vite + Tailwind v4
- **Backend:** Python FastAPI + SQLite
- **Agents:** Codex CLI, Claude Code CLI, or Gemini AGY CLI (auto-detected)

## Quick Start

### Prerequisites

- [Bun](https://bun.sh)
- [uv](https://docs.astral.sh/uv/) (Python)
- Python 3.11+
- `g++` (optional, for C++ exercises)
- At least one agent CLI: `codex`, `claude`, or `agy`

### Run

```bash
# Terminal 1 — backend
cd backend
uv sync
uv run uvicorn main:app --reload --port 8001

# Terminal 2 — frontend
cd frontend
bun install
bun dev
```

Open http://localhost:5174

Progress is stored in `data/progress.db` (gitignored).

## Features

- **Dashboard** — Conceptual and Coding entry tracks with progress rings
- **Conceptual** — MCQ, T/F, fill-in-the-blank with flashcards
- **Coding** — Explain code, walkthroughs, fill-in-blank implementations (Python & C++)
- **Agents** — Explain, grade, and generate questions via local CLI
- **Progress** — SQLite completions, activity heatmap, spaced review queue

## API

| Endpoint | Description |
|---|---|
| `GET /api/dashboard` | Stats and heatmap |
| `GET /api/topics?track=` | Topic list with progress |
| `POST /api/code/run` | Execute user code against tests |
| `POST /api/agent/{explain\|grade\|generate}` | SSE agent stream |

## Design

UI follows the Cyber-Flow design system in [DESIGN.md](DESIGN.md).
