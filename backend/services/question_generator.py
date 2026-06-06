"""Parse agent output and persist generated lesson questions."""

import json
import re
import time
from typing import Any

from db import repository


def extract_json_array(text: str) -> list[dict[str, Any]]:
    """Pull a JSON array out of agent output (raw or fenced)."""
    # Prefer fenced JSON block
    fenced = re.search(r"```(?:json)?\s*(\[.*?\])\s*```", text, re.DOTALL)
    if fenced:
        return json.loads(fenced.group(1))

    # Fall back to first [ ... ] span
    start = text.find("[")
    end = text.rfind("]")
    if start >= 0 and end > start:
        return json.loads(text[start : end + 1])

    raise ValueError("Agent response did not contain a JSON array")


def save_generated_items(topic_id: str, questions: list[dict[str, Any]]) -> list[str]:
    """Insert generated questions into the items table."""
    created_ids: list[str] = []
    ts = int(time.time())

    for i, q in enumerate(questions):
        item_id = f"{topic_id}-gen-{ts}-{i}"
        item_type = q.get("type", "mcq")
        difficulty = q.get("difficulty", "foundations")
        content = q.get("content", q)

        # Normalize conceptual content shape
        if "question" in content and "format" not in content:
            if item_type in ("mcq", "tf", "fill_blank"):
                content["format"] = item_type

        repository.upsert_item(
            item_id=item_id,
            topic_id=topic_id,
            item_type=item_type,
            difficulty=difficulty,
            content=content,
        )
        created_ids.append(item_id)

    return created_ids
