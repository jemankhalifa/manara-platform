export function deriveQuizAttemptCounts(scorePercent: number, questionCount: number) {
  const totalScore = Math.max(0, Math.floor(Number(questionCount) || 0));
  const score = Math.min(100, Math.max(0, Number(scorePercent) || 0));
  const correctCount =
    totalScore === 0 ? 0 : Math.min(totalScore, Math.round((score / 100) * totalScore));
  const wrongCount = Math.max(0, totalScore - correctCount);

  return {
    correctCount,
    wrongCount,
    unansweredCount: 0,
    earnedScore: correctCount,
    totalScore,
    scorePercent: score,
  };
}
