/** 8-week balanced prep pathway progress bar */

const WEEKS = [
  { label: "W1 Foundations", section: "foundations" },
  { label: "W2 Foundations", section: "foundations" },
  { label: "W3 Arrays/Hash", section: "core" },
  { label: "W4 Sort/Search", section: "core" },
  { label: "W5 Stacks/Graphs", section: "core" },
  { label: "W6 DP", section: "core" },
  { label: "W7 Timed OA", section: "interview" },
  { label: "W8 Live/Take-home", section: "polish" },
];

interface PathwayBarProps {
  currentWeek?: number;
}

export function PathwayBar({ currentWeek = 1 }: PathwayBarProps) {
  return (
    <div className="glass-card p-6">
      <p className="text-label-caps text-[var(--color-on-surface-variant)] mb-4">
        8-Week Balanced Path
      </p>
      <div className="flex gap-1 overflow-x-auto">
        {WEEKS.map((week, i) => {
          const weekNum = i + 1;
          const done = weekNum < currentWeek;
          const active = weekNum === currentWeek;
          return (
            <div key={week.label} className="flex-1 min-w-[80px]">
              <div
                className={`h-2 rounded-full mb-2 ${
                  done
                    ? "bg-[var(--color-tertiary)]"
                    : active
                      ? "bg-[var(--color-primary)]"
                      : "bg-[var(--color-surface-container-high)]"
                }`}
              />
              <p className="text-xs text-[var(--color-on-surface-variant)] truncate">
                {week.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
