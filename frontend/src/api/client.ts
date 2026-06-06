/** API client for SWE Prep backend */

const BASE = "/api";

export interface Topic {
  id: string;
  track: string;
  name: string;
  priority: string;
  sort_order: number;
  progress?: { total: number; completed: number };
  percent?: number;
}

export interface Item {
  id: string;
  topic_id: string;
  type: string;
  difficulty: string;
  content: Record<string, unknown>;
  language?: string;
  completion?: { status: string; score?: number; attempts: number } | null;
  topic?: Topic;
}

export interface DashboardData {
  tracks: Record<string, { total: number; completed: number; percent: number }>;
  weak_spots: { id: string; name: string; pending: number }[];
  review_queue: {
    id: string;
    topic_id: string;
    track: string;
    topic_name: string;
    score?: number;
  }[];
  activity: { date: string; count: number }[];
}

export async function fetchDashboard(): Promise<DashboardData> {
  const res = await fetch(`${BASE}/dashboard`);
  return res.json();
}

export async function fetchTopics(track: string): Promise<Topic[]> {
  const res = await fetch(`${BASE}/topics?track=${track}`);
  return res.json();
}

export async function fetchTopicItems(topicId: string): Promise<Item[]> {
  const res = await fetch(`${BASE}/topics/${topicId}/items`);
  return res.json();
}

export async function fetchItem(itemId: string): Promise<Item> {
  const res = await fetch(`${BASE}/items/${itemId}`);
  return res.json();
}

export async function submitAnswer(
  itemId: string,
  answer: string
): Promise<{ correct: boolean; score: number; feedback: string }> {
  const res = await fetch(`${BASE}/items/${itemId}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  });
  return res.json();
}

export async function completeItem(
  itemId: string,
  status = "completed",
  score?: number
): Promise<unknown> {
  const res = await fetch(`${BASE}/items/${itemId}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, score }),
  });
  return res.json();
}

export async function runCode(
  itemId: string,
  language: string,
  code: string
): Promise<{
  passed: boolean;
  total: number;
  failures: string[];
  stdout: string;
  stderr: string;
}> {
  const res = await fetch(`${BASE}/code/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item_id: itemId, language, code }),
  });
  return res.json();
}

export async function fetchSettings(): Promise<Record<string, string>> {
  const res = await fetch(`${BASE}/settings`);
  return res.json();
}

export async function updateSettings(
  settings: Record<string, string>
): Promise<Record<string, string>> {
  const res = await fetch(`${BASE}/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings }),
  });
  return res.json();
}

export interface AgentInfo {
  name: string;
  label: string;
  command: string;
  available: boolean;
  path: string;
}

export interface AgentHealthResponse {
  agents: AgentInfo[];
  preferred: string;
  resolved_agent: string | null;
  any_available: boolean;
}

export type QuestionDifficulty =
  | "easy"
  | "medium"
  | "hard"
  | "super hard"
  | "crazy hard";

export interface AgentResponse {
  summary: string;
  contents: string;
}

export async function fetchAgentHealth(): Promise<AgentHealthResponse> {
  const res = await fetch(`${BASE}/agents/health`);
  return res.json();
}

export async function generateLessonQuestions(
  topicId: string,
  count: number,
  preferredAgent = "auto",
  difficulty: QuestionDifficulty = "medium"
): Promise<{ created: number; item_ids: string[]; agent: string }> {
  const res = await fetch(`${BASE}/topics/${topicId}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      count,
      preferred_agent: preferredAgent,
      difficulty,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(
      typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail)
    );
  }
  return res.json();
}

/** Stream agent SSE response; calls onChunk for each text delta */
export function streamAgent(
  action: string,
  body: {
    item_id: string;
    user_answer?: string;
    user_code?: string;
    preferred_agent?: string;
    regenerate?: boolean;
  },
  onResponse: (response: AgentResponse) => void,
  onDone: () => void
): () => void {
  const controller = new AbortController();
  let finished = false;
  let fallbackText = "";

  const finish = () => {
    if (!finished) {
      finished = true;
      onDone();
    }
  };

  fetch(`${BASE}/agent/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, action }),
    signal: controller.signal,
  }).then(async (res) => {
    if (!res.ok) {
      throw new Error((await res.text()) || res.statusText);
    }
    const reader = res.body?.getReader();
    if (!reader) {
      finish();
      return;
    }
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.done) {
              finish();
            } else if (data.response) {
              onResponse(data.response);
            } else if (data.text) {
              fallbackText += data.text;
              onResponse({ summary: "", contents: fallbackText });
            }
          } catch {
            /* skip malformed */
          }
        }
      }
    }
    finish();
  }).catch((error) => {
    if (error instanceof Error && error.name !== "AbortError") {
      onResponse({
        summary: "Agent request failed.",
        contents: error.message,
      });
    }
    finish();
  });

  return () => controller.abort();
}
