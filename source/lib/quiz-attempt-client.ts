import {
  canStartQuizAttempt,
  normalizeQuizAttemptSettings,
  type QuizAttemptProgress,
  type QuizAttemptSettings,
} from "@/lib/quiz-attempt-policy"
import type { LessonQuizAttemptStatus } from "@/components/learning/lesson-quiz"

export function parseQuizAttemptStatusPayload(raw: unknown): LessonQuizAttemptStatus | null {
  if (!raw || typeof raw !== "object") return null
  const obj = raw as Record<string, unknown>
  const settings = normalizeQuizAttemptSettings((obj.settings as QuizAttemptSettings) || undefined)
  const progressRaw = (obj.progress as Partial<QuizAttemptProgress>) || {}
  const progress: QuizAttemptProgress = {
    attempts: Math.max(0, Number(progressRaw.attempts) || 0),
    bestScore: Math.max(0, Number(progressRaw.bestScore) || 0),
    lastScore: Math.max(0, Number(progressRaw.lastScore) || 0),
    passed: Boolean(progressRaw.passed),
    history: Array.isArray(progressRaw.history) ? progressRaw.history : [],
  }
  const gate = canStartQuizAttempt(settings, progress)
  return {
    canAttempt: obj.canAttempt === false ? false : gate.allowed,
    reason: String(obj.reason || gate.reason),
    progress,
    settings,
  }
}

export function extractAttemptStatusFromQuizResponse(quizData: unknown): LessonQuizAttemptStatus | null {
  if (!quizData || typeof quizData !== "object") return null
  const obj = quizData as Record<string, unknown>
  if (obj.attemptStatus) return parseQuizAttemptStatusPayload(obj.attemptStatus)
  if ("canAttempt" in obj && "progress" in obj) return parseQuizAttemptStatusPayload(obj)
  return null
}

export function extractQuizSettingsFromResponse(quizData: unknown): QuizAttemptSettings {
  if (!quizData || typeof quizData !== "object") return normalizeQuizAttemptSettings(null)
  const obj = quizData as Record<string, unknown>
  if (obj.settings && typeof obj.settings === "object") {
    return normalizeQuizAttemptSettings(obj.settings as QuizAttemptSettings)
  }
  const fromStatus = extractAttemptStatusFromQuizResponse(quizData)
  return fromStatus?.settings || normalizeQuizAttemptSettings(null)
}

/** Prefer server status from finish response; fall back to local apply. */
export function statusFromFinishResponse(raw: unknown): LessonQuizAttemptStatus | null {
  if (!raw || typeof raw !== "object") return null
  const obj = raw as Record<string, unknown>
  // API client often returns { success, data: { status, ... } }
  if (obj.data && typeof obj.data === "object") {
    const inner = obj.data as Record<string, unknown>
    if (inner.status) return parseQuizAttemptStatusPayload(inner.status)
    if ("canAttempt" in inner && "progress" in inner) return parseQuizAttemptStatusPayload(inner)
  }
  if (obj.status) return parseQuizAttemptStatusPayload(obj.status)
  return parseQuizAttemptStatusPayload(obj)
}
