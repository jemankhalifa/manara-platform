/**
 * Shared retake policy for any question-based assessment
 * (quizzes, exams, tests, assignment exams, comprehensive exams).
 *
 * - retakeUntilPass: unlimited until pass, then lock
 * - maxAttempts 0: unlimited; passing does not lock
 * - maxAttempts N: up to N attempts; passing does not lock early
 */

export type AssessmentAttemptSettings = {
  maxAttempts?: number | null
  retakeUntilPass?: boolean | null
}

export type AssessmentAttemptProgress = {
  attempts: number
  passed?: boolean
}

export function canStartAssessmentAttempt(
  settingsInput?: AssessmentAttemptSettings | null,
  progressInput?: AssessmentAttemptProgress | null,
  defaultMaxAttempts = 1,
): { allowed: boolean; reason: "ok" | "passed" | "max_attempts" } {
  const retakeUntilPass = Boolean(settingsInput?.retakeUntilPass)
  const maxAttemptsRaw = Number(settingsInput?.maxAttempts)
  const maxAttempts =
    settingsInput?.maxAttempts != null && Number.isFinite(maxAttemptsRaw)
      ? Math.max(0, Math.floor(maxAttemptsRaw))
      : defaultMaxAttempts
  const progress = progressInput ?? { attempts: 0, passed: false }

  if (retakeUntilPass) {
    if (progress.passed) {
      return { allowed: false, reason: "passed" }
    }
    return { allowed: true, reason: "ok" }
  }

  if (maxAttempts <= 0) {
    return { allowed: true, reason: "ok" }
  }

  if (progress.attempts >= maxAttempts) {
    return { allowed: false, reason: "max_attempts" }
  }

  return { allowed: true, reason: "ok" }
}
