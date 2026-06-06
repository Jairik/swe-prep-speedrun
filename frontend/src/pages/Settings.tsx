import { useEffect, useState } from "react";
import { fetchSettings, updateSettings } from "../api/client";
import { CliToolChecker } from "../components/CliToolChecker";
import { GlassCard } from "../components/GlassCard";
import { PrimaryButton } from "../components/PrimaryButton";
import {
  BACKGROUND_EFFECTS,
  BACKGROUND_SETTING_EVENT,
  DEFAULT_BACKGROUND_EFFECT,
} from "../backgroundEffects";

/** Settings page for agent and language preferences */
export function Settings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings().then(setSettings);
  }, []);

  async function handleSave() {
    await updateSettings(settings);
    window.dispatchEvent(
      new CustomEvent(BACKGROUND_SETTING_EVENT, {
        detail: settings.background_effect || DEFAULT_BACKGROUND_EFFECT,
      })
    );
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
          className="mt-2 w-full min-w-48 max-w-sm p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] sm:w-1/2"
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
          className="mt-2 w-full min-w-48 max-w-sm p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] sm:w-1/2"
        >
          <option value="python">Python</option>
          <option value="cpp">C++</option>
        </select>
      </GlassCard>

      <GlassCard>
        <label className="text-label-caps text-[var(--color-on-surface-variant)]">
          Animated Background
        </label>
        <select
          value={settings.background_effect || DEFAULT_BACKGROUND_EFFECT}
          onChange={(e) =>
            setSettings({ ...settings, background_effect: e.target.value })
          }
          className="mt-2 w-full min-w-48 max-w-sm p-3 rounded-xl bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] sm:w-1/2"
        >
          {BACKGROUND_EFFECTS.map((effect) => (
            <option key={effect.value} value={effect.value}>
              {effect.label}
            </option>
          ))}
        </select>
      </GlassCard>

      <PrimaryButton onClick={handleSave}>
        {saved ? "Saved!" : "Save Settings"}
      </PrimaryButton>
    </div>
  );
}
