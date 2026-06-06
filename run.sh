#!/usr/bin/env bash
# Start SWE Prep Speedrun (backend + frontend)

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

cleanup() {
  if [[ -n "${BACKEND_PID:-}" ]]; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "==> Installing backend deps..."
cd "$ROOT/backend"
uv sync --quiet

echo "==> Installing frontend deps..."
cd "$ROOT/frontend"
bun install --silent

echo "==> Starting backend on http://127.0.0.1:8001"
cd "$ROOT/backend"
uv run uvicorn main:app --reload --port 8001 &
BACKEND_PID=$!

echo "==> Starting frontend on http://localhost:5174"
cd "$ROOT/frontend"
bun dev --port 5174
