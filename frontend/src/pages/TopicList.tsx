import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { fetchTopics } from "../api/client";
import type { Topic } from "../api/client";
import { GlassCard } from "../components/GlassCard";
import { ProgressRing } from "../components/ProgressRing";
import { TagChip } from "../components/TagChip";

type PriorityFilter = "all" | "must-have" | "important" | "nice-to-have";

/** Topic grid with priority filter tabs */
export function TopicList() {
  const location = useLocation();
  const track = location.pathname.replace("/", "") as "conceptual" | "coding";
  const navigate = useNavigate();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [filter, setFilter] = useState<PriorityFilter>("all");

  useEffect(() => {
    if (track) fetchTopics(track).then(setTopics);
  }, [track]);

  const filtered =
    filter === "all" ? topics : topics.filter((t) => t.priority === filter);

  const accent = track === "coding" ? "secondary" : "primary";
  const title = track === "coding" ? "Coding Practice" : "Conceptual Review";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display-lg">{title}</h1>
        <p className="text-body-md text-[var(--color-on-surface-variant)]">
          Pick a topic to start practicing
        </p>
      </div>

      {/* Priority filter tabs */}
      <div className="flex flex-wrap gap-2">
        {(["all", "must-have", "important", "nice-to-have"] as PriorityFilter[]).map(
          (f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-2 text-sm font-semibold border transition-all ${
                filter === f
                  ? "border-[var(--color-secondary)] text-[var(--color-secondary)] bg-[rgba(111,0,190,0.2)]"
                  : "border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)]"
              }`}
            >
              {f === "all" ? "All" : f}
            </button>
          )
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((topic) => (
          <GlassCard
            key={topic.id}
            accent={accent as "primary" | "secondary"}
            onClick={() => navigate(`/topics/${track}/${topic.id}`)}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-title-lg mb-2">{topic.name}</h3>
                <TagChip label={topic.priority} variant="priority" />
                <p className="text-sm text-[var(--color-on-surface-variant)] mt-3">
                  {topic.progress?.completed ?? 0} / {topic.progress?.total ?? 0} items
                </p>
              </div>
              <ProgressRing percent={topic.percent ?? 0} size={48} strokeWidth={4} />
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
