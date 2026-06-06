"""SQLite repository for topics, items, completions, and settings."""

import json
import sqlite3
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

# Default DB path relative to repo root
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DB_PATH = REPO_ROOT / "data" / "progress.db"
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"


def get_connection() -> sqlite3.Connection:
    """Open a SQLite connection with row factory enabled."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    """Create tables from schema.sql if they do not exist."""
    with get_connection() as conn:
        conn.executescript(SCHEMA_PATH.read_text())


def get_setting(key: str, default: str = "") -> str:
    """Read a single setting value."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT value FROM settings WHERE key = ?", (key,)
        ).fetchone()
        return row["value"] if row else default


def set_setting(key: str, value: str) -> None:
    """Upsert a setting value."""
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, value),
        )
        conn.commit()


def get_all_settings() -> dict[str, str]:
    """Return all user settings as a dict."""
    with get_connection() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        return {row["key"]: row["value"] for row in rows}


def upsert_topic(
    topic_id: str,
    track: str,
    name: str,
    priority: str,
    sort_order: int,
    parent_id: str | None = None,
) -> None:
    """Insert or update a topic row."""
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO topics (id, track, name, priority, parent_id, sort_order)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 track=excluded.track, name=excluded.name,
                 priority=excluded.priority, parent_id=excluded.parent_id,
                 sort_order=excluded.sort_order""",
            (topic_id, track, name, priority, parent_id, sort_order),
        )
        conn.commit()


def upsert_item(
    item_id: str,
    topic_id: str,
    item_type: str,
    difficulty: str,
    content: dict[str, Any],
    language: str | None = None,
) -> None:
    """Insert or update an exercise item."""
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO items (id, topic_id, type, difficulty, content_json, language)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 topic_id=excluded.topic_id, type=excluded.type,
                 difficulty=excluded.difficulty, content_json=excluded.content_json,
                 language=excluded.language""",
            (item_id, topic_id, item_type, difficulty, json.dumps(content), language),
        )
        conn.commit()


def list_topics(track: str | None = None) -> list[dict[str, Any]]:
    """List topics, optionally filtered by track."""
    query = "SELECT * FROM topics"
    params: tuple = ()
    if track:
        query += " WHERE track = ?"
        params = (track,)
    query += " ORDER BY sort_order"
    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
        return [dict(row) for row in rows]


def get_topic(topic_id: str) -> dict[str, Any] | None:
    """Fetch a single topic by id."""
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM topics WHERE id = ?", (topic_id,)).fetchone()
        return dict(row) if row else None


def list_items(topic_id: str) -> list[dict[str, Any]]:
    """List all items for a topic with parsed content."""
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM items WHERE topic_id = ? ORDER BY id", (topic_id,)
        ).fetchall()
        result = []
        for row in rows:
            item = dict(row)
            item["content"] = json.loads(item.pop("content_json"))
            result.append(item)
        return result


def get_item(item_id: str) -> dict[str, Any] | None:
    """Fetch a single item with parsed content."""
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM items WHERE id = ?", (item_id,)).fetchone()
        if not row:
            return None
        item = dict(row)
        item["content"] = json.loads(item.pop("content_json"))
        return item


def get_completion(item_id: str) -> dict[str, Any] | None:
    """Fetch completion record for an item."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM completions WHERE item_id = ?", (item_id,)
        ).fetchone()
        return dict(row) if row else None


def upsert_completion(
    item_id: str,
    status: str,
    score: float | None = None,
    notes: str | None = None,
    increment_attempts: bool = False,
) -> dict[str, Any]:
    """Record or update completion state for an item."""
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM completions WHERE item_id = ?", (item_id,)
        ).fetchone()
        attempts = (existing["attempts"] if existing else 0) + (
            1 if increment_attempts else 0
        )
        completed_at = now if status == "completed" else (
            existing["completed_at"] if existing else None
        )
        conn.execute(
            """INSERT INTO completions (item_id, status, score, attempts, completed_at, notes)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(item_id) DO UPDATE SET
                 status=excluded.status, score=excluded.score,
                 attempts=excluded.attempts, completed_at=excluded.completed_at,
                 notes=excluded.notes""",
            (item_id, status, score, attempts, completed_at, notes),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM completions WHERE item_id = ?", (item_id,)
        ).fetchone()
        return dict(row)


def log_activity() -> None:
    """Increment today's activity count for the heatmap."""
    today = date.today().isoformat()
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO activity_log (date, count) VALUES (?, 1)
               ON CONFLICT(date) DO UPDATE SET count = count + 1""",
            (today,),
        )
        conn.commit()


def get_activity_log(days: int = 84) -> list[dict[str, Any]]:
    """Return recent daily activity counts."""
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT date, count FROM activity_log ORDER BY date DESC LIMIT ?",
            (days,),
        ).fetchall()
        return [dict(row) for row in reversed(rows)]


def get_dashboard_stats() -> dict[str, Any]:
    """Aggregate completion stats for the dashboard."""
    with get_connection() as conn:
        tracks = {}
        for track in ("conceptual", "coding"):
            total = conn.execute(
                """SELECT COUNT(*) as c FROM items i
                   JOIN topics t ON i.topic_id = t.id WHERE t.track = ?""",
                (track,),
            ).fetchone()["c"]
            completed = conn.execute(
                """SELECT COUNT(*) as c FROM completions c
                   JOIN items i ON c.item_id = i.id
                   JOIN topics t ON i.topic_id = t.id
                   WHERE t.track = ? AND c.status = 'completed'""",
                (track,),
            ).fetchone()["c"]
            tracks[track] = {
                "total": total,
                "completed": completed,
                "percent": round(100 * completed / total, 1) if total else 0,
            }

        weak_spots = conn.execute(
            """SELECT t.name, t.id, COUNT(*) as pending
               FROM items i
               JOIN topics t ON i.topic_id = t.id
               LEFT JOIN completions c ON c.item_id = i.id
               WHERE c.status IS NULL OR c.status != 'completed'
               GROUP BY t.id ORDER BY pending DESC LIMIT 5"""
        ).fetchall()

        review_queue = conn.execute(
            """SELECT i.id, i.topic_id, t.track, t.name as topic_name,
                      c.score, c.completed_at
               FROM completions c
               JOIN items i ON c.item_id = i.id
               JOIN topics t ON i.topic_id = t.id
               WHERE c.status = 'review'
                  OR (c.status = 'completed' AND c.score IS NOT NULL AND c.score < 0.7)
               ORDER BY c.completed_at ASC LIMIT 10"""
        ).fetchall()

        return {
            "tracks": tracks,
            "weak_spots": [dict(r) for r in weak_spots],
            "review_queue": [dict(r) for r in review_queue],
            "activity": get_activity_log(),
        }


def topic_progress(topic_id: str) -> dict[str, int]:
    """Return item counts and completion for one topic."""
    with get_connection() as conn:
        total = conn.execute(
            "SELECT COUNT(*) as c FROM items WHERE topic_id = ?", (topic_id,)
        ).fetchone()["c"]
        completed = conn.execute(
            """SELECT COUNT(*) as c FROM completions c
               JOIN items i ON c.item_id = i.id
               WHERE i.topic_id = ? AND c.status = 'completed'""",
            (topic_id,),
        ).fetchone()["c"]
        return {"total": total, "completed": completed}


def cache_agent_response(prompt_hash: str, agent: str, response: str) -> None:
    """Store an agent response in the cache."""
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO agent_cache (prompt_hash, agent, response, created_at)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(prompt_hash, agent) DO UPDATE SET
                 response=excluded.response, created_at=excluded.created_at""",
            (prompt_hash, agent, response, now),
        )
        conn.commit()


def get_cached_response(prompt_hash: str, agent: str) -> str | None:
    """Retrieve a cached agent response if present."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT response FROM agent_cache WHERE prompt_hash = ? AND agent = ?",
            (prompt_hash, agent),
        ).fetchone()
        return row["response"] if row else None
