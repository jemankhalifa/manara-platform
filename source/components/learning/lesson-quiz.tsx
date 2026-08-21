"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { CheckCircle2, XCircle, ChevronRight, ChevronLeft, HelpCircle, Lock } from "lucide-react"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { AnswerExplanationView } from "@/components/exams/answer-explanation-view"
import { ExamAnswerReview } from "@/components/exams/exam-answer-review"
import type { ExamQuestion } from "@/components/exams/exam-player-types"
import type { QuizQuestion, QuizQuestionType } from "@/lib/data"
import {
  gradeTextAnswer,
  extractAcceptedShortAnswers,
} from "@/lib/normalize-short-answer"
import {
  canStartQuizAttempt,
  normalizeQuizAttemptSettings,
  type QuizAttemptProgress,
  type QuizAttemptSettings,
} from "@/lib/quiz-attempt-policy"
import { applyQuestionRandomization } from "@/lib/shuffle-exam-questions"

function quizMediaSrc(url: string | null | undefined): string {
  if (!url?.trim()) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || resolveImageUrl(url, "")
}

export type LessonQuizAttemptStatus = {
  canAttempt: boolean
  reason: "ok" | "passed" | "max_attempts" | string
  progress: QuizAttemptProgress
  settings: Required<
    Pick<QuizAttemptSettings, "passingScore" | "maxAttempts" | "retakeUntilPass" | "requiredToContinue">
  >
}

interface LessonQuizProps {
  questions: QuizQuestion[]
  locale: "ar" | "en"
  dir: "ltr" | "rtl"
  settings?: QuizAttemptSettings | null
  attemptStatus?: LessonQuizAttemptStatus | null
  onComplete?: (
    score: number,
    total: number,
    scorePercent: number,
    extras?: {
      answers: Record<string, string>
      startedAt: number | null
      questionTimings: Record<string, number>
    },
  ) => void | Promise<void>
  onSubmitAnswer?: (questionId: string, answer: string) => void
  onBackToCourse?: () => void
  onAttemptStatusChange?: (status: LessonQuizAttemptStatus) => void
}

function getQuestionTypeLabel(type: QuizQuestionType, locale: "ar" | "en") {
  const labels: Record<QuizQuestionType, { ar: string; en: string }> = {
    mcq: { ar: "اختيار من متعدد", en: "Multiple Choice" },
    true_false: { ar: "صح أو غلط", en: "True or False" },
    mcq_image: { ar: "اختيار من متعدد مع صورة", en: "Multiple Choice with Image" },
    image_select: { ar: "اختر الصورة/الإجابة الصحيحة", en: "Select Correct Answer" },
    short_answer: { ar: "إجابة قصيرة", en: "Short Answer" },
    multiple_short_answer: { ar: "إجابات قصيرة متعددة", en: "Multiple Short Answers" },
  }
  return locale === "ar" ? labels[type]?.ar || type : labels[type]?.en || type
}

function isQuestionCorrect(question: QuizQuestion, userAnswer: string | null | undefined): boolean {
  if (!userAnswer?.trim()) return false
  if (question.type === "short_answer" || question.type === "multiple_short_answer") {
    return gradeTextAnswer(question.type, userAnswer, question.options, question.correctAnswerText)
  }
  return question.options.find((o) => o.id === userAnswer)?.isCorrect === true
}

function isPlaceholderQuestionText(text: string | undefined): boolean {
  const t = (text || "").trim()
  if (!t) return true
  const lower = t.toLowerCase()
  return lower === "question" || t === "[صورة]"
}

function QuestionCard({
  question,
  index,
  total,
  locale,
  onAnswer,
  userAnswer,
  showResult,
}: {
  question: QuizQuestion
  index: number
  total: number
  locale: "ar" | "en"
  dir: "ltr" | "rtl"
  onAnswer: (value: string) => void
  userAnswer: string | null
  showResult: boolean
}) {
  const questionText = locale === "ar" ? question.questionAr || question.questionEn : question.questionEn || question.questionAr
  const questionImageSrc = quizMediaSrc(question.image)
  const showQuestionText = questionText && (!isPlaceholderQuestionText(questionText) || !questionImageSrc)
  const isShort = question.type === "short_answer" || question.type === "multiple_short_answer"
  const expectedShort = extractAcceptedShortAnswers(question.options, question.correctAnswerText).join(" | ")
  const isCorrect = isQuestionCorrect(question, userAnswer)
  const [draftShort, setDraftShort] = useState(userAnswer || "")

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
          {getQuestionTypeLabel(question.type, locale)}
        </span>
        <span className="text-xs font-medium text-[#94A3B8]">
          {locale === "ar" ? `${index + 1} / ${total}` : `${index + 1} / ${total}`}
        </span>
      </div>

      {showQuestionText ? (
        <p className="mb-4 text-base font-semibold text-[#0F172A] sm:text-lg">{questionText}</p>
      ) : null}
      {questionImageSrc ? (
        <div className="relative mb-4 h-40 w-full overflow-hidden rounded-xl border border-[#E2E8F0] sm:h-52">
          <Image src={questionImageSrc} alt="" fill className="object-contain" unoptimized />
        </div>
      ) : null}

      {isShort ? (
        <div className="space-y-3">
          <Textarea
            value={draftShort}
            onChange={(e) => setDraftShort(e.target.value)}
            disabled={showResult}
            placeholder={locale === "ar" ? "اكتب إجابتك هنا..." : "Type your answer here..."}
            className="min-h-[100px] rounded-xl"
          />
          {!showResult ? (
            <Button
              type="button"
              className="rounded-xl"
              disabled={!draftShort.trim()}
              onClick={() => onAnswer(draftShort.trim())}
            >
              {locale === "ar" ? "تأكيد الإجابة" : "Submit answer"}
            </Button>
          ) : null}
        </div>
      ) : (
        <RadioGroup
          value={userAnswer || ""}
          onValueChange={(v) => {
            if (!showResult) onAnswer(v)
          }}
          className="space-y-2"
          disabled={showResult}
        >
          {question.options.map((opt) => {
            const label = locale === "ar" ? opt.textAr || opt.textEn : opt.textEn || opt.textAr
            const optImg = quizMediaSrc(opt.image)
            const selected = userAnswer === opt.id
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                  selected ? "border-primary bg-primary/5" : "border-[#E2E8F0] hover:border-primary/40",
                  showResult && opt.isCorrect && "border-emerald-500 bg-emerald-50",
                  showResult && selected && !opt.isCorrect && "border-amber-500 bg-amber-50",
                )}
              >
                <RadioGroupItem value={opt.id} className="mt-1" />
                <div className="min-w-0 flex-1">
                  {label ? <p className="text-sm font-medium text-[#0F172A]">{label}</p> : null}
                  {optImg ? (
                    <div className="relative mt-2 h-24 w-full max-w-xs overflow-hidden rounded-lg border border-[#E2E8F0]">
                      <Image src={optImg} alt="" fill className="object-contain" unoptimized />
                    </div>
                  ) : null}
                </div>
              </label>
            )
          })}
        </RadioGroup>
      )}

      {showResult && question.answerExplanation ? (
        <div className="mt-3">
          <AnswerExplanationView raw={question.answerExplanation} locale={locale} />
        </div>
      ) : null}

      {showResult && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className={cn(
            "mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
            isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700",
          )}
        >
          {isCorrect ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              {locale === "ar" ? "إجابة صحيحة!" : "Correct!"}
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4" />
              {isShort
                ? locale === "ar"
                  ? `الإجابة الصحيحة: ${expectedShort}`
                  : `Correct answer: ${expectedShort}`
                : (() => {
                    const correctOption = question.options.find((o) => o.isCorrect)
                    const text = locale === "ar" ? correctOption?.textAr : correctOption?.textEn
                    return locale === "ar"
                      ? `الإجابة الصحيحة: ${text || ""}`
                      : `Correct answer: ${text || ""}`
                  })()}
            </>
          )}
        </motion.div>
      )}
    </motion.div>
  )
}

function toExamQuestions(questions: QuizQuestion[]): ExamQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    type: q.type,
    questionAr: q.questionAr,
    questionEn: q.questionEn,
    image: q.image,
    options: q.options.map((o) => ({
      id: o.id,
      textAr: o.textAr,
      textEn: o.textEn,
      image: o.image,
      isCorrect: o.isCorrect,
    })),
    correctAnswerText: q.correctAnswerText,
    answerExplanation: q.answerExplanation,
  }))
}

function LockedQuizView({
  locale,
  reason,
  progress,
  settings,
  onBackToCourse,
}: {
  locale: "ar" | "en"
  reason: string
  progress: QuizAttemptProgress
  settings: LessonQuizAttemptStatus["settings"]
  onBackToCourse?: () => void
}) {
  const passed = reason === "passed"
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
        <Lock className="h-7 w-7 text-slate-500" />
      </div>
      <h3 className="mb-2 text-lg font-bold text-[#0F172A]">
        {passed
          ? locale === "ar"
            ? "لقد اجتزت هذا الاختبار"
            : "You already passed this quiz"
          : locale === "ar"
            ? "لا توجد محاولات متبقية"
            : "No attempts remaining"}
      </h3>
      <p className="text-sm text-[#64748B]">
        {locale === "ar"
          ? `أفضل نتيجة: ${progress.bestScore}% · المحاولات: ${progress.attempts}${
              settings.retakeUntilPass ? "" : ` / ${settings.maxAttempts || "∞"}`
            }`
          : `Best score: ${progress.bestScore}% · Attempts: ${progress.attempts}${
              settings.retakeUntilPass ? "" : ` / ${settings.maxAttempts || "∞"}`
            }`}
      </p>
      {onBackToCourse ? (
        <Button onClick={onBackToCourse} className="mt-6 rounded-xl bg-primary">
          {locale === "ar" ? "العودة للدورة" : "Back to Course"}
        </Button>
      ) : null}
    </div>
  )
}

export function LessonQuiz({
  questions,
  locale,
  dir,
  settings,
  attemptStatus,
  onComplete,
  onSubmitAnswer,
  onBackToCourse,
}: LessonQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [showResults, setShowResults] = useState<Record<string, boolean>>({})
  const [quizFinished, setQuizFinished] = useState(false)
  const [showAnswerReview, setShowAnswerReview] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [localStatus, setLocalStatus] = useState<LessonQuizAttemptStatus | null>(attemptStatus ?? null)
  const startedAtRef = useRef<number>(Date.now())
  const questionTimingsRef = useRef<Record<string, number>>({})
  const questionEnteredAtRef = useRef<number>(Date.now())
  const lastQuestionIdRef = useRef<string | null>(null)

  useEffect(() => {
    setLocalStatus(attemptStatus ?? null)
  }, [attemptStatus])

  const normalizedSettings = useMemo(
    () => normalizeQuizAttemptSettings(localStatus?.settings || settings),
    [localStatus?.settings, settings],
  )

  const displayQuestions = useMemo(
    () =>
      applyQuestionRandomization(questions, {
        randomizeQuestions: normalizedSettings.randomizeQuestions,
        randomizeOptions: normalizedSettings.randomizeOptions,
      }),
    [questions, normalizedSettings.randomizeQuestions, normalizedSettings.randomizeOptions],
  )

  const gate = useMemo(() => {
    if (localStatus) {
      return { allowed: localStatus.canAttempt, reason: localStatus.reason }
    }
    return canStartQuizAttempt(normalizedSettings, null)
  }, [localStatus, normalizedSettings])

  const currentQuestion = displayQuestions[currentIndex]
  const userAnswer = currentQuestion ? (answers[currentQuestion.id] ?? null) : null
  const showResult = currentQuestion ? (showResults[currentQuestion.id] ?? false) : false
  const hasAnswered = userAnswer !== null && userAnswer.trim() !== ""
  const isLastQuestion = currentIndex === displayQuestions.length - 1

  useEffect(() => {
    if (quizFinished) return
    const qid = displayQuestions[currentIndex]?.id
    if (!qid) return
    const now = Date.now()
    if (lastQuestionIdRef.current && lastQuestionIdRef.current !== qid) {
      const prev = lastQuestionIdRef.current
      const elapsed = Math.max(0, Math.round((now - questionEnteredAtRef.current) / 1000))
      questionTimingsRef.current[prev] = (questionTimingsRef.current[prev] || 0) + elapsed
    }
    if (lastQuestionIdRef.current !== qid) {
      lastQuestionIdRef.current = qid
      questionEnteredAtRef.current = now
    }
  }, [currentIndex, displayQuestions, quizFinished])

  const handleAnswer = (value: string) => {
    if (!currentQuestion || !gate.allowed) return
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }))
    setShowResults((prev) => ({ ...prev, [currentQuestion.id]: true }))
    onSubmitAnswer?.(currentQuestion.id, value)
  }

  const finishQuiz = useCallback(async () => {
    const correct = displayQuestions.filter((q) => isQuestionCorrect(q, answers[q.id])).length
    const scorePercent = displayQuestions.length > 0 ? Math.round((correct / displayQuestions.length) * 100) : 0
    if (lastQuestionIdRef.current) {
      const elapsed = Math.max(0, Math.round((Date.now() - questionEnteredAtRef.current) / 1000))
      questionTimingsRef.current[lastQuestionIdRef.current] =
        (questionTimingsRef.current[lastQuestionIdRef.current] || 0) + elapsed
    }
    setQuizFinished(true)
    setFinishing(true)
    try {
      await onComplete?.(correct, displayQuestions.length, scorePercent, {
        answers: { ...answers },
        startedAt: startedAtRef.current,
        questionTimings: { ...questionTimingsRef.current },
      })
    } finally {
      setFinishing(false)
    }
  }, [answers, onComplete, displayQuestions])

  const handleNext = () => {
    if (isLastQuestion) {
      void finishQuiz()
    } else {
      setCurrentIndex((i) => Math.min(i + 1, displayQuestions.length - 1))
    }
  }

  const handlePrev = () => {
    setCurrentIndex((i) => Math.max(i - 1, 0))
  }

  const correctCount = displayQuestions.filter((q) => isQuestionCorrect(q, answers[q.id])).length
  const scorePercent = displayQuestions.length > 0 ? Math.round((correctCount / displayQuestions.length) * 100) : 0
  const isPassed = scorePercent >= normalizedSettings.passingScore

  const canRetakeNow = useMemo(() => {
    if (!quizFinished) return false
    if (localStatus) return Boolean(localStatus.canAttempt)
    const after: QuizAttemptProgress = {
      attempts: 1,
      bestScore: scorePercent,
      lastScore: scorePercent,
      passed: isPassed,
    }
    return canStartQuizAttempt(normalizedSettings, after).allowed
  }, [quizFinished, localStatus, scorePercent, isPassed, normalizedSettings])

  if (displayQuestions.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
        <HelpCircle className="mx-auto mb-3 h-12 w-12 text-[#94A3B8]" />
        <p className="text-sm font-medium text-[#64748B]">
          {locale === "ar" ? "لا يوجد اختبار لهذا الدرس" : "No quiz for this lesson"}
        </p>
      </div>
    )
  }

  if (!gate.allowed && !quizFinished) {
    return (
      <LockedQuizView
        locale={locale}
        reason={gate.reason}
        progress={
          localStatus?.progress || {
            attempts: 0,
            bestScore: 0,
            lastScore: 0,
            passed: gate.reason === "passed",
          }
        }
        settings={normalizedSettings}
        onBackToCourse={onBackToCourse}
      />
    )
  }

  if (!currentQuestion) {
    return null
  }

  if (quizFinished && showAnswerReview) {
    return (
      <div className="space-y-4">
        <ExamAnswerReview
          questions={toExamQuestions(displayQuestions)}
          answers={answers}
          locale={locale}
          dir={dir}
        />
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" className="rounded-xl" onClick={() => setShowAnswerReview(false)}>
            {locale === "ar" ? "العودة للنتيجة" : "Back to score"}
          </Button>
          {onBackToCourse ? (
            <Button onClick={onBackToCourse} className="rounded-xl bg-primary">
              {locale === "ar" ? "العودة للدورة" : "Back to Course"}
            </Button>
          ) : null}
        </div>
      </div>
    )
  }

  if (quizFinished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm"
      >
        <div
          className={cn(
            "mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full",
            isPassed ? "bg-emerald-100" : "bg-amber-100",
          )}
        >
          {isPassed ? (
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          ) : (
            <XCircle className="h-10 w-10 text-amber-600" />
          )}
        </div>
        <h3 className="mb-2 text-xl font-bold text-[#0F172A]">
          {locale === "ar" ? "انتهى الاختبار!" : "Quiz Complete!"}
        </h3>
        <p className="mb-4 text-4xl font-black text-primary">{scorePercent}%</p>
        <p className="text-sm text-[#64748B]">
          {locale === "ar"
            ? `أجبت بشكل صحيح على ${correctCount} من ${displayQuestions.length} سؤال · النجاح من ${normalizedSettings.passingScore}%`
            : `You got ${correctCount} out of ${displayQuestions.length} correct · Pass at ${normalizedSettings.passingScore}%`}
        </p>
        {isPassed ? (
          <p className="mt-2 text-sm font-medium text-emerald-600">
            {locale === "ar" ? "مبروك! لقد نجحت في الاختبار" : "Congratulations! You passed the quiz"}
          </p>
        ) : (
          <p className="mt-2 text-sm font-medium text-amber-600">
            {canRetakeNow
              ? locale === "ar"
                ? "يمكنك إعادة المحاولة"
                : "You can try again"
              : locale === "ar"
                ? "لا توجد محاولات متبقية"
                : "No attempts remaining"}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Button onClick={() => setShowAnswerReview(true)} className="gap-2 rounded-xl bg-primary">
            {locale === "ar" ? "تفاصيل الإجابات" : "Answer details"}
          </Button>
          {canRetakeNow ? (
            <Button
              onClick={() => {
                setQuizFinished(false)
                setCurrentIndex(0)
                setAnswers({})
                setShowResults({})
                startedAtRef.current = Date.now()
                questionTimingsRef.current = {}
                lastQuestionIdRef.current = null
                questionEnteredAtRef.current = Date.now()
              }}
              variant="outline"
              className="gap-2 rounded-xl"
              disabled={finishing}
            >
              {locale === "ar" ? "إعادة الاختبار" : "Retake Quiz"}
            </Button>
          ) : null}
          {onBackToCourse && (
            <Button onClick={onBackToCourse} className="gap-2 rounded-xl bg-primary">
              {locale === "ar" ? "العودة للدورة" : "Back to Course"}
            </Button>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      {(normalizedSettings.maxAttempts > 0 || normalizedSettings.retakeUntilPass) && (
        <p className="text-xs text-[#64748B]">
          {normalizedSettings.retakeUntilPass
            ? locale === "ar"
              ? `محاولات غير محدودة حتى النجاح (${normalizedSettings.passingScore}%) · المحاولات المستخدمة: ${localStatus?.progress.attempts ?? 0}`
              : `Unlimited until pass (${normalizedSettings.passingScore}%) · Used: ${localStatus?.progress.attempts ?? 0}`
            : locale === "ar"
              ? `المحاولات: ${localStatus?.progress.attempts ?? 0} / ${normalizedSettings.maxAttempts}`
              : `Attempts: ${localStatus?.progress.attempts ?? 0} / ${normalizedSettings.maxAttempts}`}
        </p>
      )}
      <AnimatePresence mode="wait">
        <QuestionCard
          key={currentQuestion.id}
          question={currentQuestion}
          index={currentIndex}
          total={displayQuestions.length}
          locale={locale}
          dir={dir}
          onAnswer={handleAnswer}
          userAnswer={userAnswer}
          showResult={showResult}
        />
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4" />
          {locale === "ar" ? "السابق" : "Previous"}
        </Button>
        <Button
          type="button"
          className="rounded-xl"
          onClick={handleNext}
          disabled={!hasAnswered || finishing}
        >
          {isLastQuestion
            ? locale === "ar"
              ? "إنهاء"
              : "Finish"
            : locale === "ar"
              ? "التالي"
              : "Next"}
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
