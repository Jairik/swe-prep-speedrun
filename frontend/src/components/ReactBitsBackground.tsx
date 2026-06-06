import {
  DEFAULT_BACKGROUND_EFFECT,
  isBackgroundEffect,
} from "../backgroundEffects";

interface ReactBitsBackgroundProps {
  effect?: string;
}

/** React Bits-inspired animated background layer. */
export function ReactBitsBackground({ effect }: ReactBitsBackgroundProps) {
  const activeEffect = isBackgroundEffect(effect)
    ? effect
    : DEFAULT_BACKGROUND_EFFECT;

  return (
    <div
      className={`react-bits-background rb-bg-${activeEffect}`}
      aria-hidden="true"
    >
      <div className="rb-aurora rb-aurora-primary" />
      <div className="rb-aurora rb-aurora-secondary" />
      <div className="rb-aurora rb-aurora-tertiary" />
      <div className="rb-speed-field">
        {Array.from({ length: 18 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      <div className="rb-scan-grid" />
    </div>
  );
}
