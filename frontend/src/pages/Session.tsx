import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  fetchItem,
  submitAnswer,
  completeItem,
  runCode,
  streamAgent,
  fetchSettings,
} from "../api/client";
import type { AgentResponse, Item } from "../api/client";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { Flashcard } from "../components/Flashcard";
import { AgentStatusBar } from "../components/AgentStatusBar";
import { TagChip } from "../components/TagChip";
import { formatDifficultyChipLabel } from "../utils/difficulty";

type SubmissionResult = {
  correct: boolean;
  score: number;
  feedback: string;
  answer: string;
};

function normalizeAnswer(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Practice session for conceptual or coding items */
export function Session() {
  const { track, itemId } = useParams<{
    track: string;
    topicId: string;
    itemId: string;
  }>();
  const [item, setItem] = useState<Item | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);
  const [agentResponse, setAgentResponse] = useState<AgentResponse | null>(null);
  const [agentStreaming, setAgentStreaming] = useState(false);
  const [lastAgentAction, setLastAgentAction] = useState<string | null>(null);
  const [preferredAgent, setPreferredAgent] = useState("auto");
  const [currentStep, setCurrentStep] = useState(0);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cancelAgentRef = useRef<(() => void) | null>(null);
  const agentRunIdRef = useRef(0);

  useEffect(() => {
    if (itemId) {
      cancelAgentRef.current?.();
      agentRunIdRef.current += 1;
      fetchItem(itemId).then((data) => {
        setAnswer("");
        setFeedback(null);
        setSubmission(null);
        setTestResult(null);
        setAgentResponse(null);
        setLastAgentAction(null);
        setAgentStreaming(false);
        setItem(data);
        const lang = data.content.scaffold_python ? "python" : "python";
        setLanguage(lang);
        const scaffold =
          lang === "python"
            ? (data.content.scaffold_python as string)
            : (data.content.scaffold_cpp as string);
        if (scaffold) setCode(scaffold);
      });
      fetchSettings().then((s) => {
        if (s.preferred_agent) setPreferredAgent(s.preferred_agent);
        if (s.default_language) setLanguage(s.default_language);
      });
    }
  }, [itemId]);

  useEffect(() => {
    return () => cancelAgentRef.current?.();
  }, []);

  if (!item) {
    return <p className="text-[var(--color-on-surface-variant)]">Loading...</p>;
  }

  const content = item.content;
  const isConceptual = track === "conceptual";
  const format = content.format as string | undefined;
  const correctAnswer = normalizeAnswer(content.answer);

  function isSubmittedChoice(choice: string) {
    return submission
      ? normalizeAnswer(submission.answer) === normalizeAnswer(choice)
      : answer === choice;
  }

  function isCorrectChoice(choice: string) {
    return normalizeAnswer(choice) === correctAnswer;
  }

  function answerButtonClass(choice: string) {
    const base =
      "w-full text-left p-4 rounded-xl border transition-all disabled:cursor-default";

    if (submission) {
      if (isCorrectChoice(choice)) {
        return `${base} border-[var(--color-tertiary)] bg-[rgba(144,192,56,0.18)] text-[var(--color-on-surface)] shadow-[0_0_24px_rgba(170,221,81,0.32)]`;
      }

      if (isSubmittedChoice(choice) && !submission.correct) {
        return `${base} border-[var(--color-error)] bg-[rgba(147,0,10,0.28)] text-[var(--color-on-surface)] shadow-[0_0_24px_rgba(255,180,171,0.22)]`;
      }

      return `${base} border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)] opacity-55`;
    }

    return `${base} ${
      answer === choice
        ? "border-[var(--color-primary)] glow-primary bg-[var(--color-surface-container-high)]"
        : "border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]"
    }`;
  }

  function freeformAnswerClass() {
    const base =
      "w-full mt-2 p-4 rounded-xl bg-[var(--color-surface-container-lowest)] border text-[var(--color-on-surface)] outline-none transition-all disabled:cursor-default";

    if (!submission) {
      return `${base} border-[var(--color-outline-variant)] focus:border-[var(--color-primary)] focus:glow-primary`;
    }

    return submission.correct
      ? `${base} border-[var(--color-tertiary)] shadow-[0_0_24px_rgba(170,221,81,0.24)]`
      : `${base} border-[var(--color-error)] shadow-[0_0_24px_rgba(255,180,171,0.18)]`;
  }

  async function handleSubmit() {
    if (!itemId || !answer.trim() || isSubmitting || submission) return;

    setIsSubmitting(true);
    const submittedAnswer = answer;
    try {
      const result = await submitAnswer(itemId, submittedAnswer);
      setSubmission({ ...result, answer: submittedAnswer });
      setFeedback(result.feedback || "Marked complete.");
      setItem((current) =>
        current
          ? {
              ...current,
              completion: {
                status: "completed",
                score: result.score,
                attempts: (current.completion?.attempts ?? 0) + 1,
              },
            }
          : current
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRunCode() {
    if (!itemId) return;
    const result = await runCode(itemId, language, code);
    setTestResult(
      result.passed
        ? `All tests passed!\n${result.stdout}`
        : `Failed:\n${result.failures.join("\n")}\n${result.stderr}`
    );
  }

  function handleAgent(action: string, regenerate = false) {
    if (!itemId) return;
    cancelAgentRef.current?.();
    const runId = agentRunIdRef.current + 1;
    agentRunIdRef.current = runId;
    setAgentResponse(null);
    setAgentStreaming(true);
    setLastAgentAction(action);
    cancelAgentRef.current = streamAgent(
      action,
      {
        item_id: itemId,
        user_answer: answer,
        user_code: code,
        preferred_agent: preferredAgent,
        regenerate,
      },
      (response) => {
        if (runId === agentRunIdRef.current) {
          setAgentResponse(response);
        }
      },
      () => {
        if (runId === agentRunIdRef.current) {
          setAgentStreaming(false);
          cancelAgentRef.current = null;
        }
      }
    );
  }

  function handleRegenerate() {
    if (lastAgentAction) {
      handleAgent(lastAgentAction, true);
    }
  }

  async function handleMarkComplete() {
    if (!itemId) return;
    await completeItem(itemId);
    setFeedback("Marked complete!");
  }

  function switchLanguage(lang: string) {
    setLanguage(lang);
    const scaffold =
      lang === "python"
        ? (content.scaffold_python as string)
        : (content.scaffold_cpp as string);
    if (scaffold) setCode(scaffold);
  }

  // Conceptual session UI
  if (isConceptual) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex gap-2">
          <TagChip label={format || item.type} />
          <TagChip label={formatDifficultyChipLabel(item.difficulty)} />
        </div>

        {format === "mcq" ? (
          <GlassCard>
            <h2 className="text-headline-md mb-6">{content.question as string}</h2>
            <div className="space-y-3">
              {(content.options as string[])?.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setAnswer(opt)}
                  disabled={Boolean(submission) || isSubmitting}
                  aria-pressed={isSubmittedChoice(opt)}
                  className={answerButtonClass(opt)}
                >
                  <span className="text-[var(--color-on-surface-variant)] mr-3">
                    {String.fromCharCode(65 + i)}.
                  </span>
                  {opt}
                </button>
              ))}
            </div>
          </GlassCard>
        ) : format === "tf" ? (
          <GlassCard>
            <h2 className="text-headline-md mb-6">{content.question as string}</h2>
            <div className="flex flex-col gap-3 sm:flex-row">
              {["true", "false"].map((v) => (
                <button
                  key={v}
                  onClick={() => setAnswer(v)}
                  disabled={Boolean(submission) || isSubmitting}
                  aria-pressed={isSubmittedChoice(v)}
                  className={`${answerButtonClass(v)} flex-1 capitalize`}
                >
                  {v}
                </button>
              ))}
            </div>
          </GlassCard>
        ) : (
          <>
            <Flashcard
              question={content.question as string}
              answer={content.answer as string}
              explanation={content.explanation as string}
            />
            <GlassCard>
              <label className="text-label-caps text-[var(--color-on-surface-variant)]">
                Your answer
              </label>
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={Boolean(submission) || isSubmitting}
                className={freeformAnswerClass()}
                placeholder="Type your answer..."
              />
            </GlassCard>
          </>
        )}

        {feedback && (
          <GlassCard className={feedback.includes("Expected") ? "border-[var(--color-error)]" : ""}>
            <p className="text-body-md">{feedback}</p>
          </GlassCard>
        )}

        <SessionActionPanel
          isConceptual={true}
          isSubmitting={isSubmitting}
          submission={submission}
          answer={answer}
          handleSubmit={handleSubmit}
          handleAgent={handleAgent}
          handleMarkComplete={handleMarkComplete}
          preferredAgent={preferredAgent}
          agentStreaming={agentStreaming}
          agentResponse={agentResponse}
          lastAgentAction={lastAgentAction}
          handleRegenerate={handleRegenerate}
        />
      </div>
    );
  }

  // Coding session UI
  const steps = (content.steps as string[]) || [];
  const isWalkthrough = item.type === "walkthrough";
  const isExplain = item.type === "explain_code";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 items-center">
        <TagChip label={item.type} />
        <TagChip label={formatDifficultyChipLabel(item.difficulty)} />
        <div className="ml-auto flex gap-2">
          <PrimaryButton
            variant={language === "python" ? "primary" : "ghost"}
            onClick={() => switchLanguage("python")}
          >
            Python
          </PrimaryButton>
          <PrimaryButton
            variant={language === "cpp" ? "primary" : "ghost"}
            onClick={() => switchLanguage("cpp")}
          >
            C++
          </PrimaryButton>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="text-headline-md mb-4">{content.prompt as string}</h2>
          {isWalkthrough && steps.length > 0 && (
            <div className="space-y-3">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg cursor-pointer transition-all ${
                    i <= currentStep
                      ? "bg-[var(--color-surface-container-high)] border border-[var(--color-primary)]"
                      : "opacity-40"
                  }`}
                  onClick={() => setCurrentStep(i)}
                >
                  <span className="text-label-caps text-[var(--color-primary)]">
                    Step {i + 1}
                  </span>
                  <p className="text-body-md mt-1">{step}</p>
                </div>
              ))}
              {currentStep < steps.length - 1 && (
                <PrimaryButton onClick={() => setCurrentStep((s) => s + 1)}>
                  Next Step
                </PrimaryButton>
              )}
            </div>
          )}
          {isExplain && (
            <pre className="text-code-sm mt-4 p-4 rounded-xl bg-[var(--color-surface-container-lowest)] overflow-x-auto">
              {language === "python"
                ? (content.reference_python as string)
                : (content.reference_cpp as string) || (content.reference_python as string)}
            </pre>
          )}
          {(content.hints as string[]) && (
            <details className="mt-4">
              <summary className="text-label-caps text-[var(--color-secondary)] cursor-pointer">
                Hints
              </summary>
              <ul className="mt-2 space-y-1 text-sm text-[var(--color-on-surface-variant)]">
                {(content.hints as string[]).map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            </details>
          )}
        </GlassCard>

        {!isExplain && (
          <GlassCard className="p-0 overflow-hidden">
            <Editor
              height="400px"
              language={language === "cpp" ? "cpp" : "python"}
              theme="vs-dark"
              value={code}
              onChange={(v) => setCode(v || "")}
              options={{
                fontFamily: "JetBrains Mono",
                fontSize: 14,
                minimap: { enabled: false },
                padding: { top: 16 },
              }}
            />
          </GlassCard>
        )}
      </div>

      {testResult && (
        <GlassCard>
          <pre className="text-code-sm whitespace-pre-wrap">{testResult}</pre>
        </GlassCard>
      )}

      <SessionActionPanel
        isConceptual={false}
        isExplain={isExplain}
        handleRunCode={handleRunCode}
        handleAgent={handleAgent}
        handleMarkComplete={handleMarkComplete}
        preferredAgent={preferredAgent}
        agentStreaming={agentStreaming}
        agentResponse={agentResponse}
        lastAgentAction={lastAgentAction}
        handleRegenerate={handleRegenerate}
      />
    </div>
  );
}

function SessionActionPanel({
  isConceptual,
  isSubmitting,
  submission,
  answer,
  isExplain,
  handleSubmit,
  handleRunCode,
  handleAgent,
  handleMarkComplete,
  preferredAgent,
  agentStreaming,
  agentResponse,
  lastAgentAction,
  handleRegenerate,
}: {
  isConceptual: boolean;
  isSubmitting?: boolean;
  submission?: any;
  answer?: string;
  isExplain?: boolean;
  handleSubmit?: () => void;
  handleRunCode?: () => void;
  handleAgent: (action: string) => void;
  handleMarkComplete: () => void;
  preferredAgent: string;
  agentStreaming: boolean;
  agentResponse: any;
  lastAgentAction: string | null;
  handleRegenerate: () => void;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {isConceptual ? (
          <>
            <PrimaryButton
              onClick={handleSubmit}
              disabled={!answer?.trim() || Boolean(submission) || isSubmitting}
            >
              {isSubmitting ? "Submitting..." : submission ? "Complete" : "Submit"}
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => handleAgent("explain")}>
              Explain
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => handleAgent("generate")}>
              Harder Variant
            </PrimaryButton>
          </>
        ) : (
          <>
            {!isExplain && (
              <PrimaryButton onClick={handleRunCode}>Run Tests</PrimaryButton>
            )}
            <PrimaryButton variant="secondary" onClick={() => handleAgent("explain")}>
              Explain This Code
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => handleAgent("grade")}>
              Grade My Solution
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => handleAgent("generate")}>
              Generate Similar
            </PrimaryButton>
          </>
        )}
        <PrimaryButton variant="tertiary" onClick={handleMarkComplete}>
          Mark Complete
        </PrimaryButton>
      </div>

      <AgentStatusBar
        agent={preferredAgent}
        streaming={agentStreaming}
        response={agentResponse}
        canRegenerate={Boolean(lastAgentAction)}
        onRegenerate={handleRegenerate}
      />
    </>
  );
}
