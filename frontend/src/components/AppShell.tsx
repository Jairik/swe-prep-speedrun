import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { CliToolChecker } from "./CliToolChecker";

interface AppShellProps {
  children: ReactNode;
}

/** Global layout shell with header and gradient background */
export function AppShell({ children }: AppShellProps) {
  const location = useLocation();

  return (
    <div className="app-shell">
      <header className="sticky top-0 z-50 border-b border-[var(--color-outline-variant)] bg-[rgba(6,14,32,0.85)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 md:px-16">
          <Link to="/" className="text-headline-md text-[var(--color-primary)] no-underline">
            SWE Prep Speedrun
          </Link>
          <div className="flex items-center gap-4">
          <CliToolChecker variant="compact" />
          <nav className="flex gap-4">
            <Link
              to="/conceptual"
              className={`text-sm font-semibold no-underline ${location.pathname.startsWith("/conceptual") ? "text-[var(--color-primary)]" : "text-[var(--color-on-surface-variant)]"}`}
            >
              Conceptual
            </Link>
            <Link
              to="/coding"
              className={`text-sm font-semibold no-underline ${location.pathname.startsWith("/coding") ? "text-[var(--color-secondary)]" : "text-[var(--color-on-surface-variant)]"}`}
            >
              Coding
            </Link>
            <Link
              to="/settings"
              className={`text-sm font-semibold no-underline ${location.pathname === "/settings" ? "text-[var(--color-tertiary)]" : "text-[var(--color-on-surface-variant)]"}`}
            >
              Settings
            </Link>
          </nav>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-16">{children}</main>
    </div>
  );
}
