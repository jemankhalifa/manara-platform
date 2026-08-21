import type { CourseQuizQuestion, CourseQuizType } from "@/lib/map-question-bank-to-quiz"
import { normalizeBankTypeForCourseQuiz } from "@/lib/map-question-bank-to-quiz"

export type MathApexTestQuestionLike = {
  id?: string
  question?: string
  questionAr?: string | null
  questionImageUrl?: string | null
  type?: string | null
  options?: string | null
  correctAnswer?: string | null
  category?: string | null
  difficulty?: string | null
  answerExplanation?: string | null
  order?: number
}

export type MathApexTestLike = {
  id: string
  title?: string
  titleAr?: string | null
  duration?: number
  passingScore?: number
  maxAttempts?: number
  retakeUntilPass?: boolean
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
  questions?: MathApexTestQuestionLike[]
}

export type CourseQuizSettingsFromTest = {
  passingScore: number
  requiredToContinue: boolean
  timeLimit: number
  timeLimitEnabled: boolean
  maxAttempts: number
  retakeUntilPass: boolean
  randomizeQuestions: boolean
  randomizeOptions: boolean
  importedFromTestId: string
}

export function mapMathApexTestQuestionToCourseQuiz(
  q: MathApexTestQuestionLike,
  generateId: () => string
): CourseQuizQuestion {
  const bankType = q.type || "multiple_choice"
  let opts: Array<{ id: string; text: string; textAr?: string; image?: string; isCorrect: boolean }> = []
  let correctAnswerText: string | undefined

  if (bankType === "short_answer") {
    let answer = q.correctAnswer?.trim() || ""
    try {
      const arr = JSON.parse(q.options || "[]") as Array<{ text?: string; textAr?: string }>
      const fromOpt = arr[0]?.textAr || arr[0]?.text || ""
      if (fromOpt.trim()) answer = fromOpt.trim()
    } catch {
      // ignore
    }
    correctAnswerText = answer || undefined
    opts = [{ id: "answer", text: answer, textAr: answer, isCorrect: true }]
  } else if (bankType === "multiple_short_answer") {
    try {
      const arr = JSON.parse(q.options || "[]") as Array<{
        id?: string
        text?: string
        textAr?: string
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
      const arr = JSON.parse(q.options || "[]") as Array<{
        id?: string
        text?: string
        textAr?: string
        textEn?: string
        image?: string
        isCorrect?: boolean
      }>
      opts = (arr || []).map((o) => ({
        id: String(o.id ?? generateId()),
        text: o.textAr || o.text || o.textEn || "",
        textAr: o.textAr || o.text || "",
        image: o.image?.trim() || undefined,
        isCorrect: o.isCorrect ?? String(o.id) === q.correctAnswer,
      }))
    } catch {
      opts = []
    }

    if (bankType === "true_false" && opts.length === 0) {
      opts = [
        { id: "true", text: "صح", isCorrect: q.correctAnswer === "true" },
        { id: "false", text: "خطأ", isCorrect: q.correctAnswer === "false" },
      ]
    }
  }

  if (opts.length < 2 && bankType !== "short_answer" && bankType !== "multiple_short_answer") {
    while (opts.length < 2) {
      opts.push({ id: generateId(), text: "", isCorrect: false })
    }
  }

  const questionText =
    q.questionAr?.trim() ||
    q.question?.trim() ||
    (q.questionImageUrl ? "[صورة]" : "")

  return {
    id: generateId(),
    type: normalizeBankTypeForCourseQuiz(bankType) as CourseQuizType,
    question: questionText,
    questionAr: q.questionAr?.trim() || undefined,
    questionImageUrl: q.questionImageUrl?.trim() || undefined,
    options: opts,
    category: q.category?.trim() || undefined,
    difficulty: q.difficulty?.trim() || undefined,
    answerExplanation: q.answerExplanation?.trim() || undefined,
    correctAnswerText,
  }
}

export function mapMathApexTestToCourseQuiz(
  test: MathApexTestLike,
  generateId: () => string
): { questions: CourseQuizQuestion[]; settings: CourseQuizSettingsFromTest } {
  const sorted = [...(test.questions ?? [])].sort((a, b) => {
    const ao = typeof a.order === "number" ? a.order : 0
    const bo = typeof b.order === "number" ? b.order : 0
    return ao - bo
  })

  const duration = typeof test.duration === "number" && test.duration > 0 ? test.duration : 60

  return {
    questions: sorted.map((q) => mapMathApexTestQuestionToCourseQuiz(q, generateId)),
    settings: {
      passingScore: test.passingScore ?? 70,
      requiredToContinue: false,
      timeLimit: duration,
      timeLimitEnabled: duration > 0,
      maxAttempts: test.maxAttempts ?? 1,
      retakeUntilPass: Boolean(test.retakeUntilPass),
      randomizeQuestions: Boolean(test.randomizeQuestions),
      randomizeOptions: Boolean(test.randomizeOptions),
      importedFromTestId: test.id,
    },
  }
}
