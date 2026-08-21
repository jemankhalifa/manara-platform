export type ExamOption = {
  id: string
  textAr?: string
  textEn?: string
  text?: string
  image?: string
  isCorrect?: boolean
}

export type ExamQuestion = {
  id: string
  type?: string
  questionAr?: string
  questionEn?: string
  question?: string
  image?: string
  questionImageUrl?: string
  /** SAT | EST1 | EST2 | ACT1 | ACT2 — drives multi-module section layout */
  category?: string | null
  options: ExamOption[]
  correctAnswerText?: string
  answerExplanation?: string | null
}

export type ExamPlayerSettings = {
  passingScore?: number
  requiredToContinue?: boolean
  timeLimit?: number
  timeLimitEnabled?: boolean
  maxAttempts?: number
  retakeUntilPass?: boolean
  /** @deprecated — students always see the fixed platform reference sheet */
  referenceUrl?: string | null
  /** @deprecated */
  referenceType?: "pdf" | "image" | null
  title?: string
  titleAr?: string
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
}

export type ExamFinishPayload = {
  score: number
  total: number
  answers: Record<string, string>
  flaggedIds: string[]
  startedAt?: number | null
  questionTimings?: Record<string, number>
}

/** Server-side grading returned after submit (e.g. public past trials). */
export type ExamServerGradingResult = {
  correctCount: number
  totalQuestions: number
  scorePercent: number
  passed?: boolean
  graded?: Record<string, { correct: boolean; correctAnswerLabel?: string | null }>
}
