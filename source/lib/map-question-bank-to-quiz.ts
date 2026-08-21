export type QuestionBankItemLike = {
  id: string
  question?: string
  questionAr?: string | null
  questionImageUrl?: string | null
  options?: string | null
  correctAnswer?: string | null
  type?: string | null
  category?: string | null
  difficulty?: string | null
  answerExplanation?: string | null
}

export type CourseQuizType = "multiple_choice" | "true_false" | "multi_select" | "short_answer" | "multiple_short_answer"

export type CourseQuizQuestion = {
  id: string
  type: CourseQuizType
  question: string
  questionAr?: string
  questionImageUrl?: string
  options: Array<{ id: string; text: string; textAr?: string; image?: string; isCorrect: boolean }>
  explanation?: string
  category?: string
  difficulty?: string
  answerExplanation?: string
  /** Expected answer text for short_answer questions */
  correctAnswerText?: string
}

function parseAnswerExplanationText(raw: string | null | undefined): string | undefined {
  if (!raw?.trim()) return undefined
  try {
    const parsed = JSON.parse(raw) as { text?: string; textAr?: string }
    return parsed.textAr || parsed.text || undefined
  } catch {
    return raw
  }
}

export function normalizeBankTypeForCourseQuiz(type?: string | null): CourseQuizType {
  if (type === "true_false") return "true_false"
  if (type === "multi_select") return "multi_select"
  if (type === "short_answer") return "short_answer"
  if (type === "multiple_short_answer") return "multiple_short_answer"
  return "multiple_choice"
}

export function mapQuestionBankItemToCourseQuiz(
  item: QuestionBankItemLike,
  generateId: () => string
): CourseQuizQuestion {
  const bankType = item.type || "multiple_choice"
  let opts: Array<{ id: string; text: string; textAr?: string; image?: string; isCorrect: boolean }> = []
  let correctAnswerText: string | undefined

  if (bankType === "short_answer") {
    let answer = item.correctAnswer?.trim() || ""
    try {
      const arr = JSON.parse(item.options || "[]") as Array<{ text?: string; textAr?: string }>
      const fromOpt = arr[0]?.textAr || arr[0]?.text || ""
      if (fromOpt.trim()) answer = fromOpt.trim()
    } catch {
      // ignore
    }
    // If correctAnswer was an option id like "ans", ignore it
    if (answer === "ans" || answer === "answer") answer = ""
    correctAnswerText = answer || undefined
    opts = [{ id: "answer", text: answer, textAr: answer, isCorrect: true }]
  } else if (bankType === "multiple_short_answer") {
    try {
      const arr = JSON.parse(item.options || "[]") as Array<{
        id?: string
        text?: string
        textAr?: string
        isCorrect?: boolean
      }>
      opts = (arr || [])
        .map((o, i) => {
          const text = (o.textAr || o.text || "").trim()
          return {
            id: String(o.id ?? `msa_${i}`),
            text,
            textAr: text,
            isCorrect: true,
          }
        })
        .filter((o) => o.text)
    } catch {
      opts = []
    }
    correctAnswerText = opts.map((o) => o.text).join(" | ") || undefined
  } else {
    try {
      const arr = JSON.parse(item.options || "[]") as Array<{
        id?: string
        text?: string
        textAr?: string
        image?: string
        isCorrect?: boolean
      }>
      opts = (arr || []).map((o) => ({
        id: String(o.id ?? generateId()),
        text: o.textAr || o.text || "",
        textAr: o.textAr || o.text || "",
        image: o.image?.trim() || undefined,
        isCorrect: o.isCorrect ?? String(o.id) === item.correctAnswer,
      }))
    } catch {
      opts = []
    }

    if (bankType === "true_false" && opts.length === 0) {
      opts = [
        { id: "true", text: "صح", isCorrect: item.correctAnswer === "true" },
        { id: "false", text: "خطأ", isCorrect: item.correctAnswer === "false" },
      ]
    }
  }

  if (opts.length < 2 && bankType !== "short_answer" && bankType !== "multiple_short_answer") {
    while (opts.length < 2) {
      opts.push({ id: generateId(), text: "", isCorrect: false })
    }
  }

  const questionText =
    item.questionAr?.trim() ||
    item.question?.trim() ||
    (item.questionImageUrl ? "[صورة]" : "")

  return {
    id: generateId(),
    type: normalizeBankTypeForCourseQuiz(bankType),
    question: questionText,
    questionAr: item.questionAr?.trim() || undefined,
    questionImageUrl: item.questionImageUrl?.trim() || undefined,
    options: opts,
    explanation: parseAnswerExplanationText(item.answerExplanation),
    category: item.category?.trim() || undefined,
    difficulty: item.difficulty?.trim() || undefined,
    answerExplanation: item.answerExplanation?.trim() || undefined,
    correctAnswerText,
  }
}

export function mapQuestionBankItemsToCourseQuiz(
  items: QuestionBankItemLike[],
  generateId: () => string
): CourseQuizQuestion[] {
  return items.map((item) => mapQuestionBankItemToCourseQuiz(item, generateId))
}
