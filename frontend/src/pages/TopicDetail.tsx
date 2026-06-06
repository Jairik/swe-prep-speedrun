import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  fetchTopicItems,
  fetchSettings,
  fetchAgentHealth,
  generateLessonQuestions,
} from "../api/client";
import type { Item, QuestionDifficulty } from "../api/client";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { TagChip } from "../components/TagChip";
import {
  formatDifficultyChipLabel,
  formatDifficultyValue,
} from "../utils/difficulty";

const QUESTION_DIFFICULTIES: QuestionDifficulty[] = [
  "easy",
  "medium",
  "hard",
  "super hard",
  "crazy hard",
];

/** List items within a topic with agent-powered question generation */
export function TopicDetail() {
  const { track, topicId } = useParams<{ track: string; topicId: string }>();
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[]>([]);
  const [questionCount, setQuestionCount] = useState(3);
  const [questionDifficulty, setQuestionDifficulty] =
    useState<QuestionDifficulty>("medium");
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<string | null>(null);
  const [agentReady, setAgentReady] = useState(false);
  const [preferredAgent, setPreferredAgent] = useState("auto");

  async function loadItems() {
    if (topicId) {
      const data = await fetchTopicItems(topicId);
      setItems(data);
    }
  }

  useEffect(() => {
    if (topicId) {
      fetchTopicItems(topicId).then(setItems);
    }
    fetchAgentHealth().then((h) => setAgentReady(h.any_available));
    fetchSettings().then((s) => {
      if (s.preferred_agent) setPreferredAgent(s.preferred_agent);
    });
  }, [topicId]);

  async function handleGenerate() {
    if (!topicId) return;
    setGenerating(true);
    setGenMessage(null);
    try {
      const result = await generateLessonQuestions(
        topicId,
        questionCount,
        preferredAgent,
        questionDifficulty
      );
      setGenMessage(
        `Added ${result.created} ${questionDifficulty} question(s) via ${result.agent}.`
      );
      await loadItems();
    } catch (err) {
      setGenMessage(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-headline-md">Lesson</h1>
        <TagChip label={`${items.length} exercises`} />
      </div>

      {/* Generate questions panel */}
      <GlassCard accent="secondary">
        <p className="text-label-caps text-[var(--color-secondary)] mb-3">
          Generate Questions
        </p>
        <p className="text-sm text-[var(--color-on-surface-variant)] mb-4">
          Use your configured agent to add new questions to this lesson.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-xs text-[var(--color-on-surface-variant)]">
              Number of questions (1–10)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={questionCount}
              onChange={(e) =>
                setQuestionCount(
                  Math.min(10, Math.max(1, Number(e.target.value) || 1))
                )
              }
              className="block mt-1 w-24 p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)]"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--color-on-surface-variant)]">
              Difficulty
            </label>
            <select
              value={questionDifficulty}
              onChange={(e) =>
                setQuestionDifficulty(e.target.value as QuestionDifficulty)
              }
              className="block mt-1 min-w-40 p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)]"
            >
              {QUESTION_DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {formatDifficultyValue(difficulty)}
                </option>
              ))}
            </select>
          </div>
          <PrimaryButton
            variant="secondary"
            onClick={handleGenerate}
            disabled={generating || !agentReady}
          >
            {generating ? "Generating…" : "Add Questions"}
          </PrimaryButton>
        </div>
        {!agentReady && (
          <p className="text-sm text-[var(--color-error)] mt-3">
            No local CLI agent found. Install codex, claude, or agy and rescan
            from the header.
          </p>
        )}
        {genMessage && (
          <p
            className={`text-sm mt-3 ${
              genMessage.startsWith("Added")
                ? "text-[var(--color-tertiary)]"
                : "text-[var(--color-error)]"
            }`}
          >
            {genMessage}
          </p>
        )}
      </GlassCard>

      <div className="space-y-3">
        {items.map((item) => {
          const done = item.completion?.status === "completed";
          return (
            <GlassCard
              key={item.id}
              accent={done ? "tertiary" : "none"}
              onClick={() =>
                navigate(`/session/${track}/${topicId}/${item.id}`)
              }
              className="lesson-card flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-title-lg">
                  {(item.content.prompt as string) ||
                    (item.content.question as string) ||
                    item.id}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <TagChip label={item.type} />
                  <TagChip label={formatDifficultyChipLabel(item.difficulty)} />
                  {done && <TagChip label="Completed" variant="success" />}
                </div>
              </div>
              <span className="lesson-arrow text-2xl" aria-hidden="true">
                →
              </span>
            </GlassCard>
          );
        })}
        {items.length === 0 && !generating && (
          <p className="text-[var(--color-on-surface-variant)]">
            No items yet. Use &quot;Add Questions&quot; above to generate some
            with your agent.
          </p>
        )}
      </div>
    </div>
  );
}
