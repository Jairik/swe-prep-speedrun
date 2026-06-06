-- Topics mirror seed JSON content
CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY,
    track TEXT NOT NULL CHECK (track IN ('conceptual', 'coding')),
    name TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('must-have', 'important', 'nice-to-have')),
    parent_id TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Individual exercises loaded from seed content
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id),
    type TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'foundations',
    content_json TEXT NOT NULL,
    language TEXT
);

-- User completion state (local single-user)
CREATE TABLE IF NOT EXISTS completions (
    item_id TEXT PRIMARY KEY REFERENCES items(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'review')),
    score REAL,
    attempts INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    notes TEXT
);

-- User preferences (agent, language, etc.)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- Optional cache for agent responses
CREATE TABLE IF NOT EXISTS agent_cache (
    prompt_hash TEXT NOT NULL,
    agent TEXT NOT NULL,
    response TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (prompt_hash, agent)
);

-- Daily activity for heatmap
CREATE TABLE IF NOT EXISTS activity_log (
    date TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0
);
