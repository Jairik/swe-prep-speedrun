import type { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  accent?: "primary" | "secondary" | "tertiary" | "none";
  onClick?: () => void;
}

/** Standard glassmorphic container per DESIGN.md */
export function GlassCard({
  children,
  className = "",
  accent = "none",
  onClick,
}: GlassCardProps) {
  const accentClass =
    accent === "primary"
      ? "hover:glow-primary"
      : accent === "secondary"
        ? "hover:glow-secondary"
        : accent === "tertiary"
          ? "hover:glow-tertiary"
          : "";

  return (
    <div
      className={`glass-card p-6 transition-all duration-200 ${accentClass} ${onClick ? "cursor-pointer hover:scale-[1.02]" : ""} ${className}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") onClick();
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}
