import type { ExamQuestion } from "@/components/exams/exam-player-types"

const DEFAULT_TRUE_FALSE_OPTIONS = [
  { id: "true", text: "True", textAr: "صح", textEn: "True", isCorrect: true },
  { id: "false", text: "False", textAr: "خطأ", textEn: "False", isCorrect: false },
]

function media(url?: string | null, resolve?: (raw: string) => string | undefined) {
  const raw = String(url || "").trim()
  if (!raw) return undefined
  return resolve?.(raw) || raw
}

export function mapComprehensiveExamQuestions(
  rawQuestions: Array<{
    id: string
    question: string
    questionAr?: string | null
    questionImageUrl?: string | null
    type: string
    options?: string | null
    correctAnswer?: string | null
    points?: number
    answerExplanation?: string | null
  }>,
  resolveMedia?: (raw: string) => string | undefined,
): ExamQuestion[] {
  return (rawQuestions || []).map((q, idx) => {
    let opts: ExamQuestion["options"] = []
    try {
      const parsed = q.options ? (JSON.parse(q.options) as Array<Record<string, unknown>>) : []
      opts = (parsed || []).map((o, i) => ({
        id: String(o.id ?? `opt-${idx}-${i}`),
        textAr: String(o.textAr ?? o.text ?? ""),
        textEn: String(o.textEn ?? o.text ?? ""),
        text: String(o.text ?? ""),
        image: media(typeof o.image === "string" ? o.image : "", resolveMedia),
        isCorrect: Boolean(o.isCorrect),
      }))
    } catch {
      opts = []
    }

    const typeRaw = String(q.type || "multiple_choice")
    const isTrueFalse = typeRaw === "true_false"
    if (isTrueFalse && opts.length < 2) {
      const correctId = String(q.correctAnswer || "true").toLowerCase()
      opts = DEFAULT_TRUE_FALSE_OPTIONS.map((o) => ({
        ...o,
        isCorrect: o.id === correctId,
      }))
    }

    if (isTrueFalse && q.correctAnswer) {
      const correctId = String(q.correctAnswer).toLowerCase()
      opts = opts.map((o) => ({
        ...o,
        isCorrect: o.id.toLowerCase() === correctId,
      }))
    }

    const type =
      typeRaw === "true_false"
        ? "true_false"
        : typeRaw === "short_answer" || typeRaw === "multiple_short_answer"
          ? typeRaw
          : typeRaw.replace("multiple_choice", "mcq")

    return {
      id: q.id || `q-${idx}`,
      type,
      question: q.question,
      questionAr: q.questionAr || "",
      questionEn: q.question,
      questionImageUrl: media(q.questionImageUrl, resolveMedia),
      image: media(q.questionImageUrl, resolveMedia),
      options: opts,
      correctAnswerText:
        typeRaw === "short_answer" || typeRaw === "multiple_short_answer"
          ? opts
              .filter((o) => o.isCorrect !== false)
              .map((o) => o.textAr || o.textEn || o.text || "")
              .filter(Boolean)
              .join(" | ") || undefined
          : undefined,
      answerExplanation: typeof q.answerExplanation === "string" ? q.answerExplanation : undefined,
    }
  })
}
