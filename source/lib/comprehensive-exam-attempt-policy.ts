/** Retake policy for comprehensive exams (distinct from lesson quizzes). */

import {
  canStartAssessmentAttempt,
  type AssessmentAttemptProgress,
  type AssessmentAttemptSettings,
} from "@/lib/assessment-attempt-policy"

export type ComprehensiveExamAttemptSettings = AssessmentAttemptSettings
export type ComprehensiveExamAttemptProgress = AssessmentAttemptProgress & { passed: boolean }

export function canStartComprehensiveExamAttempt(
  settingsInput?: ComprehensiveExamAttemptSettings | null,
  progressInput?: ComprehensiveExamAttemptProgress | null,
): { allowed: boolean; reason: "ok" | "passed" | "max_attempts" } {
  return canStartAssessmentAttempt(settingsInput, progressInput, 2)
}
