export function getExamPointsPerCorrectAnswer(features: string | null | undefined): number {
  try {
    const value = Number(
      features ? JSON.parse(features)?.exam_points_per_correct_answer : 1,
    );
    return Number.isFinite(value) && value > 0 ? value : 1;
  } catch {
    return 1;
  }
}

export function calculateBestAttemptPoints(
  previousBestCorrectCount: number,
  currentCorrectCount: number,
  pointsPerCorrectAnswer: number,
) {
  const previous = Math.max(0, previousBestCorrectCount);
  const current = Math.max(0, currentCorrectCount);
  const ratio = Math.max(0, pointsPerCorrectAnswer);
  const bestCorrectCount = Math.max(previous, current);
  const bestPoints = Math.round(bestCorrectCount * ratio);
  const previousPoints = Math.round(previous * ratio);

  return {
    bestCorrectCount,
    bestPoints,
    pointsDelta: Math.max(0, bestPoints - previousPoints),
    improved: current > previous,
  };
}
