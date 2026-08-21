"use strict";
/**
 * Quiz attempt policy helpers (mirrored from frontend lib/quiz-attempt-policy.ts).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeQuizAttemptSettings = normalizeQuizAttemptSettings;
exports.emptyQuizAttemptProgress = emptyQuizAttemptProgress;
exports.parseQuizAttemptProgress = parseQuizAttemptProgress;
exports.canStartQuizAttempt = canStartQuizAttempt;
exports.applyQuizAttemptResult = applyQuizAttemptResult;
exports.mergeQuizProgressIntoData = mergeQuizProgressIntoData;

function normalizeQuizAttemptSettings(raw) {
    const hasMax = raw != null && raw.maxAttempts != null && raw.maxAttempts !== "";
    const maxAttemptsRaw = Number(raw?.maxAttempts);
    return {
        passingScore: Math.min(100, Math.max(0, Number(raw?.passingScore ?? 70) || 70)),
        // Missing maxAttempts = unlimited (legacy). Explicit 0 = unlimited.
        maxAttempts: hasMax && Number.isFinite(maxAttemptsRaw) ? Math.max(0, Math.floor(maxAttemptsRaw)) : 0,
        retakeUntilPass: Boolean(raw?.retakeUntilPass),
        requiredToContinue: Boolean(raw?.requiredToContinue),
    };
}

function emptyQuizAttemptProgress() {
    return { attempts: 0, bestScore: 0, lastScore: 0, passed: false, history: [] };
}

function parseQuizAttemptProgress(progressData) {
    const root = progressData && typeof progressData === "object" ? progressData : {};
    const quiz = root.quiz && typeof root.quiz === "object" ? root.quiz : {};
    return {
        attempts: Math.max(0, Number(quiz.attempts) || 0),
        bestScore: Math.max(0, Number(quiz.bestScore) || 0),
        lastScore: Math.max(0, Number(quiz.lastScore) || 0),
        passed: Boolean(quiz.passed),
        history: Array.isArray(quiz.history)
            ? quiz.history
                .map((h) => {
                if (!h || typeof h !== "object")
                    return null;
                return { score: Number(h.score) || 0, at: String(h.at || "") };
            })
                .filter(Boolean)
            : [],
    };
}

function canStartQuizAttempt(settingsInput, progressInput) {
    const settings = normalizeQuizAttemptSettings(settingsInput);
    const progress = progressInput || emptyQuizAttemptProgress();
    // retakeUntilPass: unlimited retries until pass, then lock.
    if (settings.retakeUntilPass) {
        if (progress.passed)
            return { allowed: false, reason: "passed" };
        return { allowed: true, reason: "ok" };
    }
    // maxAttempts 0 (or missing) = unlimited; passing score does not lock retakes.
    if (settings.maxAttempts <= 0)
        return { allowed: true, reason: "ok" };
    if (progress.attempts >= settings.maxAttempts)
        return { allowed: false, reason: "max_attempts" };
    return { allowed: true, reason: "ok" };
}

function applyQuizAttemptResult(settingsInput, previous, scorePercent) {
    const settings = normalizeQuizAttemptSettings(settingsInput);
    const prev = previous || emptyQuizAttemptProgress();
    const score = Math.min(100, Math.max(0, Math.round(Number(scorePercent) || 0)));
    const passed = score >= settings.passingScore;
    const history = [...(prev.history || []), { score, at: new Date().toISOString() }].slice(-20);
    return {
        attempts: prev.attempts + 1,
        bestScore: Math.max(prev.bestScore, score),
        lastScore: score,
        passed: prev.passed || passed,
        history,
    };
}

function mergeQuizProgressIntoData(existingRaw, quizProgress) {
    let existing = {};
    if (typeof existingRaw === "string" && existingRaw.trim()) {
        try {
            existing = JSON.parse(existingRaw) || {};
        }
        catch {
            existing = {};
        }
    }
    else if (existingRaw && typeof existingRaw === "object") {
        existing = { ...existingRaw };
    }
    return { ...existing, quiz: quizProgress };
}
