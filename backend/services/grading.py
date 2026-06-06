"""Deterministic grading for conceptual questions."""

import re
from typing import Any


def normalize_answer(text: str) -> str:
    """Normalize user answer for comparison."""
    return re.sub(r"\s+", " ", text.strip().lower())


def grade_conceptual(content: dict[str, Any], user_answer: str) -> dict[str, Any]:
    """Grade MCQ, T/F, or fill-in-the-blank answers locally."""
    fmt = content.get("format", "")
    correct = content.get("answer", "")
    user_norm = normalize_answer(user_answer)
    correct_norm = normalize_answer(str(correct))

    if fmt == "mcq":
        # Accept letter or full option text
        options = content.get("options", [])
        is_correct = user_norm == correct_norm
        if not is_correct and len(user_norm) == 1 and user_norm.isalpha():
            idx = ord(user_norm) - ord("a")
            if 0 <= idx < len(options):
                is_correct = normalize_answer(options[idx]) == correct_norm
    elif fmt == "tf":
        is_correct = user_norm in (correct_norm, "true" if correct_norm == "true" else "false")
        # Also accept t/f shorthand
        if not is_correct:
            mapping = {"t": "true", "f": "false"}
            is_correct = mapping.get(user_norm, user_norm) == correct_norm
    else:
        # fill_blank: allow multiple acceptable answers
        acceptable = content.get("acceptable_answers", [correct])
        is_correct = any(
            normalize_answer(str(a)) == user_norm for a in acceptable
        )

    score = 1.0 if is_correct else 0.0
    return {
        "correct": is_correct,
        "score": score,
        "feedback": content.get("explanation", "") if is_correct else (
            f"Expected: {correct}. " + content.get("explanation", "")
        ),
    }
