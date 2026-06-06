"""Load seed content from JSON files into SQLite."""

import json
from pathlib import Path

from db import repository

CONTENT_DIR = Path(__file__).resolve().parent.parent / "content"


def load_topics() -> None:
    """Seed topics table from topics.json."""
    topics_path = CONTENT_DIR / "topics.json"
    if not topics_path.exists():
        return
    data = json.loads(topics_path.read_text())
    for topic in data["topics"]:
        repository.upsert_topic(
            topic_id=topic["id"],
            track=topic["track"],
            name=topic["name"],
            priority=topic["priority"],
            sort_order=topic.get("sort_order", 0),
            parent_id=topic.get("parent_id"),
        )


def load_items_from_dir(subdir: str) -> None:
    """Load all JSON item files from a content subdirectory."""
    dir_path = CONTENT_DIR / subdir
    if not dir_path.exists():
        return
    for path in sorted(dir_path.glob("*.json")):
        data = json.loads(path.read_text())
        for item in data.get("items", []):
            repository.upsert_item(
                item_id=item["id"],
                topic_id=item["topic_id"],
                item_type=item["type"],
                difficulty=item.get("difficulty", "foundations"),
                content=item["content"],
                language=item.get("language"),
            )


def seed_all() -> None:
    """Initialize DB schema and load all seed content."""
    repository.init_db()
    load_topics()
    load_items_from_dir("conceptual")
    load_items_from_dir("coding")

    # Default settings on first run
    if not repository.get_setting("preferred_agent"):
        repository.set_setting("preferred_agent", "auto")
    if not repository.get_setting("default_language"):
        repository.set_setting("default_language", "python")
