"use strict";
/**
 * Comprehensive exam retake policy (mirrored from lib/comprehensive-exam-attempt-policy.ts).
 *
 * retakeUntilPass: unlimited retries until pass, then lock.
 * Otherwise: numeric maxAttempts only (0 = unlimited), pass does not lock.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.canStartComprehensiveExamAttempt = canStartComprehensiveExamAttempt;

function canStartComprehensiveExamAttempt(settingsInput, progressInput) {
    const retakeUntilPass = Boolean(settingsInput?.retakeUntilPass);
    const maxAttemptsRaw = Number(settingsInput?.maxAttempts);
    const maxAttempts =
        settingsInput?.maxAttempts != null && Number.isFinite(maxAttemptsRaw)
            ? Math.max(0, Math.floor(maxAttemptsRaw))
            : 2;
    const progress = progressInput ?? { attempts: 0, passed: false };
    if (retakeUntilPass) {
        if (progress.passed)
            return { allowed: false, reason: "passed" };
        return { allowed: true, reason: "ok" };
    }
    if (maxAttempts <= 0)
        return { allowed: true, reason: "ok" };
    if (progress.attempts >= maxAttempts)
        return { allowed: false, reason: "max_attempts" };
    return { allowed: true, reason: "ok" };
}
