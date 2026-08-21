/** Preserve teacher-defined question order for lesson quizzes (array index + optional `order` field). */

export type QuizQuestionOrderable = { order?: number | null }

/** Sort by stored `order` field (for loading legacy JSON / reading from API). */
export function normalizeQuizQuestionsOrder<T extends QuizQuestionOrderable>(
  questions: T[],
): Array<T & { order: number }> {
  return [...questions]
    .map((q, index) => ({ q, index }))
    .sort((a, b) => {
      const ao = typeof a.q.order === "number" && Number.isFinite(a.q.order) ? a.q.order : a.index
      const bo = typeof b.q.order === "number" && Number.isFinite(b.q.order) ? b.q.order : b.index
      if (ao !== bo) return ao - bo
      return a.index - b.index
    })
    .map(({ q }, index) => ({ ...q, order: index }))
}

/** Assign `order` from current array positions (for drag/arrow reorder in the builder). */
export function renumberQuizQuestionsOrder<T extends QuizQuestionOrderable>(
  questions: T[],
): Array<T & { order: number }> {
  return questions.map((q, index) => ({ ...q, order: index }))
}

/** MathApex-only manual reorder uses array position; other tenants keep legacy normalize on save. */
export function finalizeQuizQuestionsOrder<T extends QuizQuestionOrderable>(
  questions: T[],
  manualReorderEnabled: boolean,
): Array<T & { order: number }> {
  return manualReorderEnabled
    ? renumberQuizQuestionsOrder(questions)
    : normalizeQuizQuestionsOrder(questions)
}

export function sortQuizRowsByOrder<T extends QuizQuestionOrderable>(rows: T[]): T[] {
  return normalizeQuizQuestionsOrder(rows)
}
