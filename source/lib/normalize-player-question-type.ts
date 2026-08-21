/** Normalize stored quiz/exam question types for student players. */
export function normalizePlayerQuestionType(raw: string | null | undefined): string {
  const t = String(raw || "mcq").trim()
  if (t === "short_answer" || t === "multiple_short_answer") return t
  if (t === "text") return "short_answer"
  if (t === "multi_short_answer") return "multiple_short_answer"
  return t.replace("multiple_choice", "mcq")
}

export function isTextEntryQuestionType(type: string | null | undefined): boolean {
  const t = String(type || "")
  return t === "short_answer" || t === "multiple_short_answer" || t === "text"
}
