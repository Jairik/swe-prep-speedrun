import type { ReactNode, ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "tertiary" | "ghost";
}

/** Electric Blue primary CTA with neon hover glow */
export function PrimaryButton({
  children,
  variant = "primary",
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:glow-primary hover:scale-[1.02]",
    secondary:
      "bg-[var(--color-secondary-container)] text-[var(--color-secondary)] hover:glow-secondary hover:scale-[1.02]",
    tertiary:
      "bg-[var(--color-tertiary-container)] text-[var(--color-on-tertiary)] hover:glow-tertiary hover:scale-[1.02]",
    ghost:
      "bg-transparent border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] hover:border-[var(--color-primary)]",
  };

  return (
    <button
      className={`rounded-[var(--radius-lg)] px-5 py-2.5 font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
