export function formatDifficultyValue(difficulty?: string | null) {
  const value = typeof difficulty === "string" ? difficulty.trim() : "";

  if (!value) {
    return "N/A";
  }

  return value
    .replace(/[-_]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatDifficultyChipLabel(difficulty?: string | null) {
  return `Difficulty: ${formatDifficultyValue(difficulty)}`;
}
