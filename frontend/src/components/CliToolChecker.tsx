import { useCallback, useEffect, useState } from "react";
import { fetchAgentHealth } from "../api/client";
import type { AgentHealthResponse } from "../api/client";
import { GlassCard } from "./GlassCard";
import { PrimaryButton } from "./PrimaryButton";
import { TagChip } from "./TagChip";

interface CliToolCheckerProps {
  /** compact = header strip; full = card with details */
  variant?: "compact" | "full";
}

/** Scan local machine for codex, claude, and agy CLI tools */
export function CliToolChecker({ variant = "full" }: CliToolCheckerProps) {
  const [health, setHealth] = useState<AgentHealthResponse | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = useCallback(async () => {
    setScanning(true);
    setError(null);
    try {
      const data = await fetchAgentHealth();
      setHealth(data);
    } catch {
      setError("Could not reach backend to scan CLI tools.");
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    const scanTimer = window.setTimeout(() => {
      void scan();
    }, 0);
    return () => window.clearTimeout(scanTimer);
  }, [scan]);

  if (variant === "compact") {
    const ok = health?.any_available;
    return (
      <button
        type="button"
        onClick={scan}
        title="Click to rescan local agent CLIs"
        className="flex items-center gap-2 rounded-full border border-[var(--color-outline-variant)] px-3 py-1.5 text-xs font-semibold bg-[var(--color-surface-container-low)] hover:border-[var(--color-primary)] transition-all"
      >
        <span
          className={`inline-block w-2 h-2 rounded-full ${
            scanning
              ? "bg-[var(--color-primary)] animate-pulse"
              : ok
                ? "bg-[var(--color-tertiary)]"
                : "bg-[var(--color-error)]"
          }`}
        />
        {scanning
          ? "Scanning…"
          : ok
            ? `Agent: ${health?.resolved_agent ?? "ready"}`
            : "No CLI found"}
      </button>
    );
  }

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-4">
        <p className="text-label-caps text-[var(--color-on-surface-variant)]">
          Local CLI Tools
        </p>
        <PrimaryButton variant="ghost" onClick={scan} disabled={scanning}>
          {scanning ? "Scanning…" : "Rescan"}
        </PrimaryButton>
      </div>

      {error && (
        <p className="text-sm text-[var(--color-error)] mb-3">{error}</p>
      )}

      <div className="space-y-3">
        {health?.agents.map((agent) => (
          <div
            key={agent.name}
            className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--color-surface-container-lowest)]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-title-lg">{agent.label}</p>
              <p className="text-xs text-[var(--color-on-surface-variant)] font-mono">
                {agent.command}
              </p>
              {agent.path && (
                <p className="text-xs text-[var(--color-on-surface-variant)] mt-1 truncate max-w-full">
                  {agent.path}
                </p>
              )}
            </div>
            <TagChip
              label={agent.available ? "Found" : "Not found"}
              variant={agent.available ? "success" : "default"}
            />
          </div>
        ))}
      </div>

      {health && (
        <p className="text-sm text-[var(--color-on-surface-variant)] mt-4">
          Preferred: <strong>{health.preferred}</strong>
          {health.resolved_agent && (
            <>
              {" "}
              → active: <strong>{health.resolved_agent}</strong>
            </>
          )}
          {!health.any_available && (
            <span className="text-[var(--color-error)]">
              {" "}
              — install codex, claude, or agy to enable generation.
            </span>
          )}
        </p>
      )}
    </GlassCard>
  );
}
