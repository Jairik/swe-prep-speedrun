interface AgentStatusBarProps {
  agent: string;
  streaming: boolean;
  text?: string;
}

/** Shows selected agent and streaming state */
export function AgentStatusBar({ agent, streaming, text }: AgentStatusBarProps) {
  return (
    <div className="glass-card p-4 mt-4">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-label-caps text-[var(--color-secondary)]">
          Agent: {agent}
        </span>
        {streaming && (
          <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-secondary)] animate-pulse" />
        )}
      </div>
      {text && (
        <pre className="text-code-sm whitespace-pre-wrap text-[var(--color-on-surface-variant)] max-h-64 overflow-y-auto">
          {text}
        </pre>
      )}
    </div>
  );
}
