/** Normalize short-answer text for case/spacing-insensitive comparison. */
export function normalizeShortAnswer(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
}

export function isShortAnswerCorrect(
  userAnswer: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  const a = normalizeShortAnswer(userAnswer)
  const b = normalizeShortAnswer(expected)
  if (!a || !b) return false
  return a === b
}

/** True when the student answer contains any accepted answer (case/space insensitive). */
export function isMultipleShortAnswerCorrect(
  userAnswer: string | null | undefined,
  acceptedAnswers: Array<string | null | undefined> | null | undefined,
): boolean {
  const a = normalizeShortAnswer(userAnswer)
  if (!a || !Array.isArray(acceptedAnswers) || acceptedAnswers.length === 0) return false
  return acceptedAnswers.some((expected) => {
    const b = normalizeShortAnswer(expected)
    return !!b && a.includes(b)
  })
}

export function isSentinelAnswerId(value: string | null | undefined): boolean {
  const t = String(value || "").trim().toLowerCase()
  return t === "ans" || t === "answer" || t === "msa" || /^[a-z]$/i.test(t)
}

export function extractShortAnswerExpected(
  options: Array<{ text?: string; textAr?: string; textEn?: string; isCorrect?: boolean }> | null | undefined,
  correctAnswer?: string | null,
): string {
  if (Array.isArray(options) && options.length > 0) {
    const correct = options.find((o) => o.isCorrect) || options[0]
    const fromOpt = correct?.textAr || correct?.text || correct?.textEn || ""
    if (fromOpt.trim()) return fromOpt.trim()
  }
  // When correctAnswer is an option id like "ans", ignore it if options already covered.
  if (correctAnswer?.trim() && !isSentinelAnswerId(correctAnswer)) {
    return correctAnswer.trim()
  }
  return ""
}

/** All accepted answer strings for short_answer / multiple_short_answer. */
export function extractAcceptedShortAnswers(
  options: Array<{ text?: string; textAr?: string; textEn?: string; isCorrect?: boolean }> | null | undefined,
  correctAnswer?: string | null,
): string[] {
  const fromOptions =
    Array.isArray(options) && options.length > 0
      ? options
          .filter((o) => o.isCorrect !== false)
          .map((o) => (o.textAr || o.text || o.textEn || "").trim())
          .filter(Boolean)
      : []
  if (fromOptions.length > 0) return fromOptions
  if (correctAnswer?.trim() && !isSentinelAnswerId(correctAnswer)) {
    return [correctAnswer.trim()]
  }
  return []
}

export function gradeTextAnswer(
  type: string | null | undefined,
  userAnswer: string | null | undefined,
  options: Array<{ text?: string; textAr?: string; textEn?: string; isCorrect?: boolean }> | null | undefined,
  correctAnswer?: string | null,
): boolean {
  const t = String(type || "").toLowerCase()
  const accepted = extractAcceptedShortAnswers(options, correctAnswer)
  if (t === "multiple_short_answer" || t === "multi_short_answer") {
    return isMultipleShortAnswerCorrect(userAnswer, accepted)
  }
  if (t === "short_answer" || t === "text") {
    return isShortAnswerCorrect(userAnswer, accepted[0] || "")
  }
  return false
}
