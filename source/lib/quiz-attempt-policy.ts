/** Shared helpers for course-lesson quiz attempt limits. */

export type QuizAttemptSettings = {
  passingScore?: number
  maxAttempts?: number
  retakeUntilPass?: boolean
  requiredToContinue?: boolean
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
}

export type QuizAttemptProgress = {
  attempts: number
  bestScore: number
  lastScore: number
  passed: boolean
  history?: Array<{ score: number; at: string }>
}

export function normalizeQuizAttemptSettings(raw?: QuizAttemptSettings | null): Required<
  Pick<QuizAttemptSettings, "passingScore" | "maxAttempts" | "retakeUntilPass" | "requiredToContinue">
> &
  Pick<QuizAttemptSettings, "randomizeQuestions" | "randomizeOptions"> {
  const hasMax = raw != null && raw.maxAttempts != null && raw.maxAttempts !== ("" as unknown)
  const maxAttemptsRaw = Number(raw?.maxAttempts)
  return {
    passingScore: Math.min(100, Math.max(0, Number(raw?.passingScore ?? 70) || 70)),
    // Missing maxAttempts = unlimited (legacy quizzes). Explicit 0 = unlimited. New quizzes default to 1 in the builder.
    maxAttempts: hasMax && Number.isFinite(maxAttemptsRaw) ? Math.max(0, Math.floor(maxAttemptsRaw)) : 0,
    retakeUntilPass: Boolean(raw?.retakeUntilPass),
    requiredToContinue: Boolean(raw?.requiredToContinue),
    randomizeQuestions: Boolean(raw?.randomizeQuestions),
    randomizeOptions: Boolean(raw?.randomizeOptions),
  }
}

export function emptyQuizAttemptProgress(): QuizAttemptProgress {
  return { attempts: 0, bestScore: 0, lastScore: 0, passed: false, history: [] }
}

export function parseQuizAttemptProgress(progressData: unknown): QuizAttemptProgress {
  const root =
    progressData && typeof progressData === "object" ? (progressData as Record<string, unknown>) : {}
  const quiz = root.quiz && typeof root.quiz === "object" ? (root.quiz as Record<string, unknown>) : {}
  return {
    attempts: Math.max(0, Number(quiz.attempts) || 0),
    bestScore: Math.max(0, Number(quiz.bestScore) || 0),
    lastScore: Math.max(0, Number(quiz.lastScore) || 0),
    passed: Boolean(quiz.passed),
    history: Array.isArray(quiz.history)
      ? quiz.history
          .map((h) => {
            if (!h || typeof h !== "object") return null
            const row = h as Record<string, unknown>
            return {
              score: Number(row.score) || 0,
              at: String(row.at || ""),
            }
          })
          .filter((h): h is { score: number; at: string } => !!h)
      : [],
  }
}

export function canStartQuizAttempt(
  settingsInput?: QuizAttemptSettings | null,
  progressInput?: QuizAttemptProgress | null,
): { allowed: boolean; reason: "ok" | "passed" | "max_attempts" } {
  const settings = normalizeQuizAttemptSettings(settingsInput)
  const progress = progressInput || emptyQuizAttemptProgress()

  // retakeUntilPass: unlimited retries until pass, then lock.
  if (settings.retakeUntilPass) {
    if (progress.passed) {
      return { allowed: false, reason: "passed" }
    }
    return { allowed: true, reason: "ok" }
  }

  // maxAttempts 0 (or missing) = unlimited; passing score does not lock retakes.
  if (settings.maxAttempts <= 0) {
    return { allowed: true, reason: "ok" }
  }

  if (progress.attempts >= settings.maxAttempts) {
    return { allowed: false, reason: "max_attempts" }
  }

  return { allowed: true, reason: "ok" }
}

export function applyQuizAttemptResult(
  settingsInput: QuizAttemptSettings | null | undefined,
  previous: QuizAttemptProgress | null | undefined,
  scorePercent: number,
): QuizAttemptProgress {
  const settings = normalizeQuizAttemptSettings(settingsInput)
  const prev = previous || emptyQuizAttemptProgress()
  const score = Math.min(100, Math.max(0, Math.round(Number(scorePercent) || 0)))
  const passed = score >= settings.passingScore
  const history = [...(prev.history || []), { score, at: new Date().toISOString() }].slice(-20)
  return {
    attempts: prev.attempts + 1,
    bestScore: Math.max(prev.bestScore, score),
    lastScore: score,
    passed: prev.passed || passed,
    history,
  }
}
