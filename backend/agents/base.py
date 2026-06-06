"""Agent provider protocol and factory for local CLI tools."""

import asyncio
import hashlib
import shutil
from typing import AsyncIterator, Protocol

from db import repository


class AgentProvider(Protocol):
    """Interface for non-interactive local CLI agents."""

    name: str

    async def stream(self, prompt: str) -> AsyncIterator[str]:
        """Yield stdout chunks from the agent."""
        ...


class SubprocessAgent:
    """Base class that runs a CLI command and streams stdout."""

    def __init__(self, name: str, cmd: list[str]):
        self.name = name
        self.cmd = cmd

    async def stream(self, prompt: str) -> AsyncIterator[str]:
        """Spawn subprocess and yield line-by-line output."""
        proc = await asyncio.create_subprocess_exec(
            *self.cmd,
            prompt,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        assert proc.stdout is not None
        try:
            async for line in proc.stdout:
                yield line.decode("utf-8", errors="replace")
            await asyncio.wait_for(proc.wait(), timeout=120)
        except asyncio.TimeoutError:
            proc.kill()
            yield "\n[Agent timed out after 120s]\n"


class CodexAgent(SubprocessAgent):
    """OpenAI Codex CLI in exec mode."""

    def __init__(self):
        super().__init__("codex", ["codex", "exec"])


class ClaudeAgent(SubprocessAgent):
    """Claude Code CLI in print mode."""

    def __init__(self):
        super().__init__("claude", ["claude", "-p"])


class AgyAgent(SubprocessAgent):
    """Gemini AGY CLI in print mode."""

    def __init__(self):
        super().__init__("agy", ["agy", "-p"])


AGENT_CLASSES: dict[str, type[SubprocessAgent]] = {
    "codex": CodexAgent,
    "claude": ClaudeAgent,
    "agy": AgyAgent,
}

DETECT_ORDER = ["codex", "claude", "agy"]


CLI_META = {
    "codex": {"label": "Codex CLI", "command": "codex exec", "binary": "codex"},
    "claude": {"label": "Claude Code CLI", "command": "claude -p", "binary": "claude"},
    "agy": {"label": "Gemini AGY CLI", "command": "agy -p", "binary": "agy"},
}


def _is_available(name: str) -> bool:
    """Check if a CLI binary exists on PATH."""
    return shutil.which(CLI_META[name]["binary"]) is not None


def list_available_agents() -> list[dict[str, str | bool]]:
    """Return health status and install path for each supported agent."""
    results = []
    for name in DETECT_ORDER:
        meta = CLI_META[name]
        path = shutil.which(meta["binary"])
        results.append({
            "name": name,
            "label": meta["label"],
            "command": meta["command"],
            "available": path is not None,
            "path": path or "",
        })
    return results


def get_agent(preferred: str = "auto") -> SubprocessAgent | None:
    """Resolve the agent to use based on preference and availability."""
    if preferred != "auto" and preferred in AGENT_CLASSES and _is_available(preferred):
        return AGENT_CLASSES[preferred]()
    for name in DETECT_ORDER:
        if _is_available(name):
            return AGENT_CLASSES[name]()
    return None


def build_prompt(action: str, context: dict) -> str:
    """Build a structured prompt for explain/grade/generate actions."""
    item = context.get("item", {})
    content = item.get("content", {})
    topic = context.get("topic", {})
    user_answer = context.get("user_answer", "")
    user_code = context.get("user_code", "")

    base = (
        f"You are an SWE interview prep tutor.\n"
        f"Topic: {topic.get('name', 'Unknown')}\n"
        f"Action: {action}\n"
    )

    if action == "explain":
        return (
            base
            + f"Question: {content.get('question', content.get('prompt', ''))}\n"
            + f"Correct answer: {content.get('answer', content.get('reference', ''))}\n"
            + f"User answer: {user_answer}\n"
            + "Explain the concept clearly for an entry-level SWE candidate. "
            "Include why the answer is correct and common pitfalls."
        )
    if action == "grade":
        return (
            base
            + f"Problem: {content.get('prompt', content.get('question', ''))}\n"
            + f"User code:\n{user_code}\n"
            + f"Reference solution:\n{content.get('reference_python', content.get('reference', ''))}\n"
            + "Grade this solution on: correctness, edge cases, time/space complexity, "
            "and code quality. Give a score 0-1 and brief rubric feedback."
        )
    if action == "generate":
        return (
            base
            + f"Based on this item: {content.get('question', content.get('prompt', ''))}\n"
            + "Generate one harder variant question in the same format. "
            "Return JSON with: question, answer, explanation, and format (mcq|tf|fill_blank)."
        )
    return base + str(content)


async def run_agent_stream(
    action: str, context: dict, preferred: str = "auto"
) -> AsyncIterator[str]:
    """Stream agent output, using cache when available."""
    prompt = build_prompt(action, context)
    prompt_hash = hashlib.sha256(prompt.encode()).hexdigest()
    agent = get_agent(preferred)
    if not agent:
        yield "No local agent CLI available. Install codex, claude, or agy."
        return

    cached = repository.get_cached_response(prompt_hash, agent.name)
    if cached:
        yield cached
        return

    chunks: list[str] = []
    async for chunk in agent.stream(prompt):
        chunks.append(chunk)
        yield chunk

    repository.cache_agent_response(prompt_hash, agent.name, "".join(chunks))


async def run_agent_complete(prompt: str, preferred: str = "auto") -> str:
    """Run agent and return the full stdout text."""
    agent = get_agent(preferred)
    if not agent:
        return "No local agent CLI available. Install codex, claude, or agy."
    chunks: list[str] = []
    async for chunk in agent.stream(prompt):
        chunks.append(chunk)
    return "".join(chunks)


def build_lesson_prompt(topic: dict, count: int) -> str:
    """Build a prompt to generate multiple lesson questions for a topic."""
    track = topic.get("track", "conceptual")
    name = topic.get("name", "Unknown")

    if track == "conceptual":
        formats = "mcq, tf, or fill_blank"
        content_fields = (
            '"format": "mcq|tf|fill_blank", "question": "...", '
            '"options": ["..."], "answer": "...", "explanation": "...", "tags": ["..."]'
        )
        item_types = "mcq, tf, or fill_blank"
    else:
        formats = "fill_blank, explain_code, or walkthrough"
        content_fields = (
            '"prompt": "...", "hints": ["..."], "answer" or reference fields, '
            '"scaffold_python": "...", "tests_python": "...", "reference_python": "...", '
            '"steps": ["..."] for walkthrough, "tags": ["..."]'
        )
        item_types = "fill_blank, explain_code, or walkthrough"

    return (
        f"You are an SWE interview prep content author.\n"
        f"Topic: {name}\n"
        f"Track: {track}\n"
        f"Generate exactly {count} interview-prep questions.\n"
        f"Use varied types: {formats}.\n\n"
        f"Return ONLY a JSON array with {count} objects. Each object must have:\n"
        f'- "type": one of {item_types}\n'
        f'- "difficulty": "foundations" or "core"\n'
        f'- "content": object with {content_fields}\n\n'
        f"No markdown, no commentary — raw JSON array only."
    )
