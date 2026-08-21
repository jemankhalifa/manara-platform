/** Fisher–Yates shuffle (non-mutating). */
export function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

type QuestionWithOptions = {
  id: string
  options?: Array<{ id: string }>
}

export function applyQuestionRandomization<T extends QuestionWithOptions>(
  questions: T[],
  opts: { randomizeQuestions?: boolean; randomizeOptions?: boolean },
): T[] {
  let result = opts.randomizeQuestions ? shuffleArray(questions) : [...questions]
  if (opts.randomizeOptions) {
    result = result.map((q) => ({
      ...q,
      options: q.options?.length ? shuffleArray(q.options) : q.options,
    }))
  }
  return result
}

export function orderQuestionsByIds<T extends { id: string }>(questions: T[], ids: string[]): T[] {
  if (!ids.length) return questions
  const map = new Map(questions.map((q) => [q.id, q]))
  const ordered = ids.map((id) => map.get(id)).filter((q): q is T => !!q)
  const seen = new Set(ordered.map((q) => q.id))
  for (const q of questions) {
    if (!seen.has(q.id)) ordered.push(q)
  }
  return ordered
}
