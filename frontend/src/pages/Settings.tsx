import { useEffect, useState } from "react";
import { fetchSettings, updateSettings } from "../api/client";
import { CliToolChecker } from "../components/CliToolChecker";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";

/** Settings page for agent and language preferences */
export function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings().then(setSettings);
  }, []);

  async function handleSave() {
    await updateSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-display-lg">Settings</h1>

      <CliToolChecker variant="full" />

      <GlassCard>
        <label className="text-label-caps text-[var(--color-on-surface-variant)]">
          Preferred Agent
        </label>
        <select
          value={settings.preferred_agent || "auto"}
          onChange={(e) =>
            setSettings({ ...settings, preferred_agent: e.target.value })
          }
          className="w-full mt-2 p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)]"
        >
          <option value="auto">Auto-detect</option>
          <option value="codex">Codex CLI</option>
          <option value="claude">Claude Code CLI</option>
          <option value="agy">Gemini AGY CLI</option>
        </select>
      </GlassCard>

      <GlassCard>
        <label className="text-label-caps text-[var(--color-on-surface-variant)]">
          Default Language
        </label>
        <select
          value={settings.default_language || "python"}
          onChange={(e) =>
            setSettings({ ...settings, default_language: e.target.value })
          }
          className="w-full mt-2 p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)]"
        >
          <option value="python">Python</option>
          <option value="cpp">C++</option>
        </select>
      </GlassCard>

      <PrimaryButton onClick={handleSave}>
        {saved ? "Saved!" : "Save Settings"}
      </PrimaryButton>
    </div>
  );
}
