export const BACKGROUND_SETTING_EVENT = "swe-prep-background-effect-change";

export const BACKGROUND_EFFECTS = [
  { value: "aurora-speed", label: "Aurora Speedline" },
  { value: "plasma-flow", label: "Plasma Flow" },
  { value: "circuit-grid", label: "Circuit Grid" },
  { value: "comet-trails", label: "Comet Trails" },
] as const;

export const DEFAULT_BACKGROUND_EFFECT = "aurora-speed";

export type BackgroundEffect = (typeof BACKGROUND_EFFECTS)[number]["value"];

export function isBackgroundEffect(value: unknown): value is BackgroundEffect {
  return (
    typeof value === "string" &&
    BACKGROUND_EFFECTS.some((effect) => effect.value === value)
  );
}
