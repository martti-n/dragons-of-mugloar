const TARGET_SCORE = 1000

export function summarizeScores(scores: number[]) {
  const sorted = [...scores].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median =
    sorted.length % 2 === 1
      ? (sorted[middle] ?? 0)
      : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2

  return {
    games: scores.length,
    passed: scores.filter((score) => score >= TARGET_SCORE).length,
    min: sorted[0] ?? 0,
    median,
    max: sorted.at(-1) ?? 0,
  }
}
