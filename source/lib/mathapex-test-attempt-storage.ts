import {
  applyQuizAttemptResult,
  canStartQuizAttempt,
  emptyQuizAttemptProgress,
  normalizeQuizAttemptSettings,
  type QuizAttemptProgress,
  type QuizAttemptSettings,
} from "@/lib/quiz-attempt-policy"

const STORAGE_PREFIX = "mathapex-test-progress:"

function storageKey(testId: string) {
  return `${STORAGE_PREFIX}${testId}`
}

export function readMathApexTestProgress(testId: string): QuizAttemptProgress {
  if (typeof window === "undefined") return emptyQuizAttemptProgress()
  try {
    const raw = localStorage.getItem(storageKey(testId))
    if (!raw) return emptyQuizAttemptProgress()
    const parsed = JSON.parse(raw) as QuizAttemptProgress
    return {
      attempts: Math.max(0, Number(parsed.attempts) || 0),
      bestScore: Math.max(0, Number(parsed.bestScore) || 0),
      lastScore: Math.max(0, Number(parsed.lastScore) || 0),
      passed: Boolean(parsed.passed),
      history: Array.isArray(parsed.history) ? parsed.history : [],
    }
  } catch {
    return emptyQuizAttemptProgress()
  }
}

export function writeMathApexTestProgress(testId: string, progress: QuizAttemptProgress) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(storageKey(testId), JSON.stringify(progress))
  } catch {
    // ignore quota errors
  }
}

export function recordMathApexTestAttempt(
  testId: string,
  settings: QuizAttemptSettings | null | undefined,
  scorePercent: number,
): QuizAttemptProgress {
  const next = applyQuizAttemptResult(
    settings,
    readMathApexTestProgress(testId),
    scorePercent,
  )
  writeMathApexTestProgress(testId, next)
  return next
}

export function canStartMathApexTest(
  testId: string,
  settings: QuizAttemptSettings | null | undefined,
) {
  return canStartQuizAttempt(settings, readMathApexTestProgress(testId))
}

export function getMathApexTestAttemptSettings(test: {
  passingScore?: number | null
  maxAttempts?: number | null
  retakeUntilPass?: boolean | null
}): QuizAttemptSettings {
  return normalizeQuizAttemptSettings({
    passingScore: test.passingScore ?? undefined,
    maxAttempts: test.maxAttempts ?? undefined,
    retakeUntilPass: test.retakeUntilPass ?? undefined,
  })
}
