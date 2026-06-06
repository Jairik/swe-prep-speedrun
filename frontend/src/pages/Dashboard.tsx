import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchDashboard } from "../api/client";
import type { DashboardData } from "../api/client";
import { GlassCard } from "../components/GlassCard";
import { ProgressRing } from "../components/ProgressRing";
import { ActivityHeatmap } from "../components/ActivityHeatmap";
import { PathwayBar } from "../components/PathwayBar";
import { TagChip } from "../components/TagChip";
import { CliToolChecker } from "../components/CliToolChecker";

/** Home dashboard with Conceptual and Coding entry cards */
export function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetchDashboard().then(setData);
  }, []);

  const conceptual = data?.tracks.conceptual;
  const coding = data?.tracks.coding;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display-lg text-[var(--color-on-surface)] mb-2">
          Interview Prep Dashboard
        </h1>
        <p className="text-body-md text-[var(--color-on-surface-variant)]">
          Master DSA fundamentals and coding patterns for entry-level SWE interviews.
        </p>
      </div>

      <CliToolChecker variant="full" />

      {/* Hero track cards */}
      <div className="grid gap-6 md:grid-cols-2">
        <GlassCard
          accent="primary"
          onClick={() => navigate("/conceptual")}
          className="flex items-center gap-6"
        >
          <ProgressRing percent={conceptual?.percent ?? 0} size={80} />
          <div>
            <h2 className="text-headline-md text-[var(--color-primary)]">
              Conceptual
            </h2>
            <p className="text-body-md text-[var(--color-on-surface-variant)]">
              MCQ, T/F, and fill-in-the-blank with AI explanations
            </p>
            <p className="text-sm mt-2 text-[var(--color-on-surface-variant)]">
              {conceptual?.completed ?? 0} / {conceptual?.total ?? 0} complete
            </p>
          </div>
        </GlassCard>

        <GlassCard
          accent="secondary"
          onClick={() => navigate("/coding")}
          className="flex items-center gap-6"
        >
          <ProgressRing percent={coding?.percent ?? 0} size={80} />
          <div>
            <h2 className="text-headline-md text-[var(--color-secondary)]">
              Coding
            </h2>
            <p className="text-body-md text-[var(--color-on-surface-variant)]">
              Explain code, walkthroughs, and fill-in implementations
            </p>
            <p className="text-sm mt-2 text-[var(--color-on-surface-variant)]">
              {coding?.completed ?? 0} / {coding?.total ?? 0} complete
            </p>
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PathwayBar currentWeek={2} />
        </div>
        <GlassCard>
          <ActivityHeatmap activity={data?.activity ?? []} />
        </GlassCard>
      </div>

      {/* Weak spots */}
      {data && data.weak_spots.length > 0 && (
        <GlassCard>
          <p className="text-label-caps text-[var(--color-on-surface-variant)] mb-4">
            Weak Spots
          </p>
          <div className="flex flex-wrap gap-2">
            {data.weak_spots.map((spot) => (
              <TagChip
                key={spot.id}
                label={`${spot.name} (${spot.pending} pending)`}
                variant="priority"
              />
            ))}
          </div>
        </GlassCard>
      )}

      {/* Spaced review queue */}
      {data && data.review_queue.length > 0 && (
        <GlassCard>
          <p className="text-label-caps text-[var(--color-tertiary)] mb-4">
            Spaced Review Queue
          </p>
          <ul className="space-y-2">
            {data.review_queue.map((item) => (
              <li key={item.id}>
                <button
                  className="text-left w-full text-body-md text-[var(--color-on-surface)] hover:text-[var(--color-primary)] bg-transparent border-none cursor-pointer p-2 rounded-lg hover:bg-[var(--color-surface-container-high)]"
                  onClick={() =>
                    navigate(`/session/${item.track}/${item.topic_id}/${item.id}`)
                  }
                >
                  {item.topic_name}
                  {item.score != null && (
                    <span className="text-sm text-[var(--color-on-surface-variant)] ml-2">
                      (score: {Math.round(item.score * 100)}%)
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </GlassCard>
      )}
    </div>
  );
}
