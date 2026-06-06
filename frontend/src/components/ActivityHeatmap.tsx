interface ActivityHeatmapProps {
  activity: { date: string; count: number }[];
}

/** GitHub-style heatmap with purple-to-lime intensity */
export function ActivityHeatmap({ activity }: ActivityHeatmapProps) {
  // Build last 12 weeks of cells
  const counts = new Map(activity.map((a) => [a.date, a.count]));
  const maxCount = Math.max(1, ...activity.map((a) => a.count));
  const cells: { date: string; count: number }[] = [];
  const today = new Date();

  for (let i = 83; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({ date: key, count: counts.get(key) || 0 });
  }

  function intensity(count: number): string {
    if (count === 0) return "rgba(45, 52, 73, 0.8)";
    const t = count / maxCount;
    if (t < 0.25) return "rgba(111, 0, 190, 0.5)";
    if (t < 0.5) return "rgba(111, 0, 190, 0.75)";
    if (t < 0.75) return "rgba(144, 192, 56, 0.6)";
    return "rgba(170, 221, 81, 0.9)";
  }

  return (
    <div>
      <p className="text-label-caps text-[var(--color-on-surface-variant)] mb-3">
        Practice Activity
      </p>
      <div className="grid grid-cols-[repeat(12,1fr)] gap-1 sm:grid-cols-[repeat(12,1fr)]">
        {cells.map((cell) => (
          <div
            key={cell.date}
            title={`${cell.date}: ${cell.count} sessions`}
            className="aspect-square rounded-sm min-w-[10px]"
            style={{ backgroundColor: intensity(cell.count) }}
          />
        ))}
      </div>
    </div>
  );
}
