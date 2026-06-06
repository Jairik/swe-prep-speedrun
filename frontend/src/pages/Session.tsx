import { useEffect, useState } from "react";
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
import type { Item } from "../api/client";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { Flashcard } from "../components/Flashcard";
import { AgentStatusBar } from "../components/AgentStatusBar";
import { TagChip } from "../components/TagChip";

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
  const [agentText, setAgentText] = useState("");
  const [agentStreaming, setAgentStreaming] = useState(false);
  const [preferredAgent, setPreferredAgent] = useState("auto");
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (itemId) {
      fetchItem(itemId).then((data) => {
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

  if (!item) {
    return <p className="text-[var(--color-on-surface-variant)]">Loading...</p>;
  }

  const content = item.content;
  const isConceptual = track === "conceptual";
  const format = content.format as string | undefined;

  async function handleSubmit() {
    if (!itemId) return;
    const result = await submitAnswer(itemId, answer);
    setFeedback(result.feedback);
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

  function handleAgent(action: string) {
    if (!itemId) return;
    setAgentText("");
    setAgentStreaming(true);
    streamAgent(
      action,
      {
        item_id: itemId,
        user_answer: answer,
        user_code: code,
        preferred_agent: preferredAgent,
      },
      (chunk) => setAgentText((t) => t + chunk),
      () => setAgentStreaming(false)
    );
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
          <TagChip label={item.difficulty} />
        </div>

        {format === "mcq" ? (
          <GlassCard>
            <h2 className="text-headline-md mb-6">{content.question as string}</h2>
            <div className="space-y-3">
              {(content.options as string[])?.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setAnswer(opt)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    answer === opt
                      ? "border-[var(--color-primary)] glow-primary bg-[var(--color-surface-container-high)]"
                      : "border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]"
                  }`}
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
            <div className="flex gap-4">
              {["true", "false"].map((v) => (
                <PrimaryButton
                  key={v}
                  variant={answer === v ? "primary" : "ghost"}
                  onClick={() => setAnswer(v)}
                  className="flex-1 capitalize"
                >
                  {v}
                </PrimaryButton>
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
                className="w-full mt-2 p-4 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] focus:border-[var(--color-primary)] focus:glow-primary outline-none"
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

        <div className="flex flex-wrap gap-3">
          <PrimaryButton onClick={handleSubmit}>Submit</PrimaryButton>
          <PrimaryButton variant="secondary" onClick={() => handleAgent("explain")}>
            Explain
          </PrimaryButton>
          <PrimaryButton variant="secondary" onClick={() => handleAgent("generate")}>
            Harder Variant
          </PrimaryButton>
          <PrimaryButton variant="tertiary" onClick={handleMarkComplete}>
            Mark Complete
          </PrimaryButton>
        </div>

        <AgentStatusBar
          agent={preferredAgent}
          streaming={agentStreaming}
          text={agentText}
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
        <TagChip label={item.difficulty} />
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

      <div className="flex flex-wrap gap-3">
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
        <PrimaryButton variant="tertiary" onClick={handleMarkComplete}>
          Mark Complete
        </PrimaryButton>
      </div>

      <AgentStatusBar
        agent={preferredAgent}
        streaming={agentStreaming}
        text={agentText}
      />
    </div>
  );
}
