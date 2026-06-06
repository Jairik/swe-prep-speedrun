"""FastAPI application for SWE Prep Speedrun."""

import json
from contextlib import asynccontextmanager
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agents.base import (
    build_lesson_prompt,
    get_agent,
    list_available_agents,
    run_agent_response,
    run_agent_complete,
)
from services.question_generator import extract_json_array, save_generated_items
from db import repository
from services.content_loader import seed_all
from services.grading import grade_conceptual
from services.code_runner import run_code


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Seed database on startup."""
    seed_all()
    yield


app = FastAPI(title="SWE Prep Speedrun", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SubmitRequest(BaseModel):
    answer: str = ""


class CompleteRequest(BaseModel):
    status: str = "completed"
    score: float | None = None
    notes: str | None = None


class CodeRunRequest(BaseModel):
    language: str
    code: str
    item_id: str


class AgentRequest(BaseModel):
    item_id: str
    action: str  # explain | grade | generate
    user_answer: str = ""
    user_code: str = ""
    preferred_agent: str = "auto"
    regenerate: bool = False


class SettingsUpdate(BaseModel):
    settings: dict[str, str]


QuestionDifficulty = Literal["easy", "medium", "hard", "super hard", "crazy hard"]


class GenerateLessonRequest(BaseModel):
    count: int = 3
    preferred_agent: str = "auto"
    difficulty: QuestionDifficulty = "medium"


class AgentInfo(BaseModel):
    name: str
    label: str
    command: str
    available: bool
    path: str


class AgentHealthResponse(BaseModel):
    agents: list[AgentInfo]
    preferred: str
    resolved_agent: str | None
    any_available: bool


@app.get("/api/dashboard")
def dashboard() -> dict[str, Any]:
    """Aggregate stats for the home dashboard."""
    return repository.get_dashboard_stats()


@app.get("/api/topics")
def topics(track: str | None = None) -> list[dict[str, Any]]:
    """List topics with per-topic progress."""
    result = []
    for topic in repository.list_topics(track):
        prog = repository.topic_progress(topic["id"])
        topic["progress"] = prog
        topic["percent"] = (
            round(100 * prog["completed"] / prog["total"], 1)
            if prog["total"]
            else 0
        )
        result.append(topic)
    return result


@app.get("/api/topics/{topic_id}/items")
def topic_items(topic_id: str) -> list[dict[str, Any]]:
    """List items for a topic with completion status."""
    items = repository.list_items(topic_id)
    for item in items:
        comp = repository.get_completion(item["id"])
        item["completion"] = dict(comp) if comp else None
    return items


@app.get("/api/items/{item_id}")
def get_item(item_id: str) -> dict[str, Any]:
    """Fetch a single item."""
    item = repository.get_item(item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    comp = repository.get_completion(item_id)
    item["completion"] = dict(comp) if comp else None
    topic = repository.get_topic(item["topic_id"])
    item["topic"] = topic
    return item


@app.post("/api/items/{item_id}/submit")
def submit_answer(item_id: str, body: SubmitRequest) -> dict[str, Any]:
    """Grade a conceptual answer deterministically."""
    item = repository.get_item(item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    result = grade_conceptual(item["content"], body.answer)
    repository.upsert_completion(
        item_id,
        status="completed",
        score=result["score"],
        increment_attempts=True,
    )
    repository.log_activity()
    return result


@app.post("/api/items/{item_id}/complete")
def complete_item(item_id: str, body: CompleteRequest) -> dict[str, Any]:
    """Mark an item complete manually."""
    item = repository.get_item(item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    comp = repository.upsert_completion(
        item_id,
        status=body.status,
        score=body.score,
        notes=body.notes,
        increment_attempts=True,
    )
    if body.status == "completed":
        repository.log_activity()
    return comp


@app.post("/api/code/run")
def execute_code(body: CodeRunRequest) -> dict[str, Any]:
    """Run user code against item tests."""
    item = repository.get_item(body.item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    content = item["content"]
    tests_key = f"tests_{body.language}" if body.language != "cpp" else "tests_cpp"
    if body.language == "python":
        tests_key = "tests_python"
    tests = content.get(tests_key, "")
    if not tests:
        raise HTTPException(400, f"No tests for language {body.language}")
    result = run_code(body.language, body.code, tests)
    if result["passed"]:
        repository.upsert_completion(
            body.item_id, status="completed", score=1.0, increment_attempts=True
        )
        repository.log_activity()
    else:
        repository.upsert_completion(
            body.item_id, status="review", score=0.0, increment_attempts=True
        )
    return result


@app.post("/api/agent/{action}")
async def agent_action(action: str, body: AgentRequest):
    """Stream agent response via SSE."""
    if action not in ("explain", "grade", "generate"):
        raise HTTPException(400, "Invalid action")
    item = repository.get_item(body.item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    topic = repository.get_topic(item["topic_id"])
    preferred = body.preferred_agent or repository.get_setting("preferred_agent", "auto")
    context = {
        "item": item,
        "topic": topic or {},
        "user_answer": body.user_answer,
        "user_code": body.user_code,
    }

    async def event_stream():
        response = await run_agent_response(
            action,
            context,
            preferred,
            bypass_cache=body.regenerate,
        )
        yield f"data: {json.dumps({'response': response})}\n\n"
        yield "data: {\"done\": true}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.get("/api/settings")
def get_settings() -> dict[str, str]:
    """Return all user settings."""
    return repository.get_all_settings()


@app.put("/api/settings")
def update_settings(body: SettingsUpdate) -> dict[str, str]:
    """Update user settings."""
    for key, value in body.settings.items():
        repository.set_setting(key, value)
    return repository.get_all_settings()


@app.get("/api/agents/health")
def agents_health() -> AgentHealthResponse:
    """Check which local agent CLIs are available."""
    preferred = repository.get_setting("preferred_agent", "auto")
    agents = list_available_agents()
    resolved = get_agent(preferred)
    return {
        "agents": agents,
        "preferred": preferred,
        "resolved_agent": resolved.name if resolved else None,
        "any_available": any(a["available"] for a in agents),
    }


@app.post("/api/topics/{topic_id}/generate")
async def generate_lesson(topic_id: str, body: GenerateLessonRequest) -> dict[str, Any]:
    """Generate lesson questions for a topic using the configured agent."""
    topic = repository.get_topic(topic_id)
    if not topic:
        raise HTTPException(404, "Topic not found")

    count = max(1, min(body.count, 10))
    preferred = body.preferred_agent or repository.get_setting("preferred_agent", "auto")

    if not get_agent(preferred):
        raise HTTPException(
            503,
            "No local agent CLI available. Install codex, claude, or agy.",
        )

    prompt = build_lesson_prompt(topic, count, body.difficulty)
    raw = await run_agent_complete(prompt, preferred)

    try:
        questions = extract_json_array(raw)
    except (json.JSONDecodeError, ValueError) as exc:
        raise HTTPException(
            422,
            f"Agent returned unparseable JSON: {exc}. Raw snippet: {raw[:500]}",
        ) from exc

    if not questions:
        raise HTTPException(422, "Agent returned an empty question list.")

    created = save_generated_items(
        topic_id,
        questions[:count],
        default_difficulty=body.difficulty,
    )
    agent = get_agent(preferred)
    return {
        "created": len(created),
        "item_ids": created,
        "agent": agent.name if agent else preferred,
    }


@app.get("/api/health")
def health() -> dict[str, str]:
    """Simple health check."""
    return {"status": "ok"}
