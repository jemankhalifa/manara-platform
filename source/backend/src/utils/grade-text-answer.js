"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeAnswerText = normalizeAnswerText;
exports.parseQuestionOptions = parseQuestionOptions;
exports.extractAcceptedShortAnswers = extractAcceptedShortAnswers;
exports.gradeTextQuestion = gradeTextQuestion;
exports.isQuestionAnswerCorrect = isQuestionAnswerCorrect;

function normalizeAnswerText(value) {
    return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function parseQuestionOptions(raw) {
    if (Array.isArray(raw))
        return raw;
    if (typeof raw === "string" && raw.trim()) {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
        catch {
            return [];
        }
    }
    return [];
}

function isSentinelAnswerId(value) {
    const t = String(value || "").trim().toLowerCase();
    return t === "ans" || t === "answer" || t === "msa" || /^[a-z]$/i.test(t);
}

function extractAcceptedShortAnswers(options, correctAnswer) {
    const list = Array.isArray(options) ? options : [];
    const fromOptions = list
        .filter((o) => o && o.isCorrect !== false)
        .map((o) => String(o.textAr || o.text || o.textEn || "").trim())
        .filter(Boolean);
    if (fromOptions.length > 0)
        return fromOptions;
    const ca = String(correctAnswer || "").trim();
    if (ca && !isSentinelAnswerId(ca))
        return [ca];
    return [];
}

function gradeTextQuestion(type, userAnswer, optionsRaw, correctAnswer) {
    const t = String(type || "").toLowerCase();
    const accepted = extractAcceptedShortAnswers(parseQuestionOptions(optionsRaw), correctAnswer);
    const a = normalizeAnswerText(userAnswer);
    if (!a || accepted.length === 0)
        return false;
    if (t === "multiple_short_answer" || t === "multi_short_answer") {
        return accepted.some((expected) => {
            const b = normalizeAnswerText(expected);
            return Boolean(b) && a.includes(b);
        });
    }
    if (t === "short_answer" || t === "text") {
        return a === normalizeAnswerText(accepted[0]);
    }
    return false;
}

/** Unified grading for MCQ / TF / short_answer / multiple_short_answer. */
function isQuestionAnswerCorrect(question, userAnswer) {
    const type = String(question.type || "multiple_choice").replace(/mcq/i, "multiple_choice");
    const trimmed = String(userAnswer || "").trim();
    if (!trimmed)
        return false;
    if (type === "short_answer" || type === "text" || type === "multiple_short_answer" || type === "multi_short_answer") {
        return gradeTextQuestion(type, trimmed, question.options, question.correctAnswer);
    }
    const options = parseQuestionOptions(question.options);
    const byId = options.find((o) => String(o.id || "").trim() === trimmed);
    if (byId)
        return Boolean(byId.isCorrect);
    if (question.correctAnswer && normalizeAnswerText(trimmed) === normalizeAnswerText(question.correctAnswer)) {
        // Avoid treating sentinel ids as free-text matches
        if (!isSentinelAnswerId(question.correctAnswer) || options.length === 0) {
            if (String(question.correctAnswer).trim() === trimmed)
                return true;
            if (!isSentinelAnswerId(question.correctAnswer))
                return true;
        }
    }
    const byText = options.find((o) => normalizeAnswerText(o.textAr || o.text || o.textEn) === normalizeAnswerText(trimmed));
    return Boolean(byText?.isCorrect);
}
