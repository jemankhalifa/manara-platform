/**
 * Shared retake policy for question-based assessments
 * (quizzes, exams, tests, assignment exams, comprehensive exams).
 *
 * - retakeUntilPass: unlimited until pass, then lock
 * - maxAttempts 0: unlimited; passing does not lock
 * - maxAttempts N: up to N attempts; passing does not lock early
 */
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canStartAssessmentAttempt = canStartAssessmentAttempt;

function canStartAssessmentAttempt(settingsInput, progressInput, defaultMaxAttempts = 1) {
    const retakeUntilPass = Boolean(settingsInput?.retakeUntilPass);
    const maxAttemptsRaw = Number(settingsInput?.maxAttempts);
    const maxAttempts =
        settingsInput?.maxAttempts != null && Number.isFinite(maxAttemptsRaw)
            ? Math.max(0, Math.floor(maxAttemptsRaw))
            : defaultMaxAttempts;
    const progress = progressInput ?? { attempts: 0, passed: false };

    if (retakeUntilPass) {
        if (progress.passed) {
            return { allowed: false, reason: "passed" };
        }
        return { allowed: true, reason: "ok" };
    }

    if (maxAttempts <= 0) {
        return { allowed: true, reason: "ok" };
    }

    if (progress.attempts >= maxAttempts) {
        return { allowed: false, reason: "max_attempts" };
    }

    return { allowed: true, reason: "ok" };
}
