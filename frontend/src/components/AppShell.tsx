import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchSettings } from "../api/client";
import {
  BACKGROUND_SETTING_EVENT,
  DEFAULT_BACKGROUND_EFFECT,
  isBackgroundEffect,
  type BackgroundEffect,
} from "../backgroundEffects";
import { CliToolChecker } from "./CliToolChecker";
import { ReactBitsBackground } from "./ReactBitsBackground";

interface AppShellProps {
  children: ReactNode;
}

/** Global layout shell with header and gradient background */
export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const [backgroundEffect, setBackgroundEffect] = useState<BackgroundEffect>(
    DEFAULT_BACKGROUND_EFFECT
  );

  useEffect(() => {
    fetchSettings()
      .then((settings) => {
        if (isBackgroundEffect(settings.background_effect)) {
          setBackgroundEffect(settings.background_effect);
        }
      })
      .catch(() => {
        /* keep default background if settings are unavailable */
      });

    const handleBackgroundChange = (event: Event) => {
      const value = (event as CustomEvent<string>).detail;
      if (isBackgroundEffect(value)) {
        setBackgroundEffect(value);
      }
    };

    window.addEventListener(BACKGROUND_SETTING_EVENT, handleBackgroundChange);
    return () =>
      window.removeEventListener(
        BACKGROUND_SETTING_EVENT,
        handleBackgroundChange
      );
  }, []);

  return (
    <div className="app-shell">
      <ReactBitsBackground effect={backgroundEffect} />
      <header className="sticky top-0 z-50 border-b border-[var(--color-outline-variant)] bg-[rgba(6,14,32,0.85)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between md:px-16">
          <Link
            to="/"
            className="brand-link text-headline-md text-[var(--color-primary)] no-underline"
          >
            <span className="brand-speedmark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            SWE Prep Speedrun
          </Link>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <CliToolChecker variant="compact" />
            <nav className="flex flex-wrap gap-3 sm:gap-4">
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
      <main className="relative z-10 mx-auto max-w-[1440px] px-4 py-8 md:px-16">
        {children}
      </main>
    </div>
  );
}
