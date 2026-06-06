import type { AgentResponse } from "../api/client";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { PrimaryButton } from "./PrimaryButton";

interface AgentStatusBarProps {
  agent: string;
  streaming: boolean;
  response?: AgentResponse | null;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
}

/** Shows selected agent and streaming state */
export function AgentStatusBar({
  agent,
  streaming,
  response,
  canRegenerate = false,
  onRegenerate,
}: AgentStatusBarProps) {
  return (
    <div className="glass-card p-4 mt-4">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <span className="text-label-caps text-[var(--color-secondary)]">
          Agent: {agent}
        </span>
        {streaming && (
          <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-secondary)] animate-pulse" />
        )}
        {onRegenerate && (
          <PrimaryButton
            type="button"
            variant="ghost"
            onClick={onRegenerate}
            disabled={!canRegenerate || streaming}
            className="ml-auto px-3 py-1.5 text-sm"
          >
            Regenerate
          </PrimaryButton>
        )}
      </div>

      {streaming && !response && (
        <p className="text-sm text-[var(--color-on-surface-variant)]">
          Waiting for agent response...
        </p>
      )}

      {response && (
        <div className="max-h-[32rem] overflow-y-auto pr-2">
          {response.summary && (
            <section className="mb-5 border-l-2 border-[var(--color-secondary)] pl-4">
              <h3 className="text-label-caps mb-2 text-[var(--color-secondary)]">
                Summary
              </h3>
              <MarkdownRenderer
                content={response.summary}
                className="text-[var(--color-on-surface)]"
              />
            </section>
          )}

          {response.contents && (
            <section>
              <h3 className="text-label-caps mb-3 text-[var(--color-on-surface-variant)]">
                Response
              </h3>
              <MarkdownRenderer
                content={response.contents}
                className="text-[var(--color-on-surface-variant)]"
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
