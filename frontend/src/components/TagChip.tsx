interface TagChipProps {
  label: string;
  variant?: "default" | "success" | "priority";
}

/** Pill-shaped tag chip */
export function TagChip({ label, variant = "default" }: TagChipProps) {
  const styles = {
    default:
      "border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)]",
    success: "border-[var(--color-tertiary)] text-[var(--color-tertiary)]",
    priority:
      "border-[var(--color-secondary)] text-[var(--color-secondary)]",
  };

  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${styles[variant]}`}
    >
      {label}
    </span>
  );
}
