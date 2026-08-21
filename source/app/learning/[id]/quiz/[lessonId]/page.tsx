"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { BluebookExamPlayer } from "@/components/exams/bluebook-exam-player"
import type { ExamQuestion, ExamPlayerSettings } from "@/components/exams/exam-player-types"
import { sortQuizRowsByOrder } from "@/lib/quiz-question-order"
import {
  extractAttemptStatusFromQuizResponse,
  statusFromFinishResponse,
} from "@/lib/quiz-attempt-client"
import type { LessonQuizAttemptStatus } from "@/components/learning/lesson-quiz"
import { Button } from "@/components/ui/button"
import { Lock } from "lucide-react"
import { normalizeQuizAttemptSettings } from "@/lib/quiz-attempt-policy"

function quizImageSrc(url: unknown): string | undefined {
  const raw = String(url || "").trim()
  if (!raw) return undefined
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || undefined
}

function mapQuestions(quizData: unknown): { questions: ExamQuestion[]; settings: ExamPlayerSettings } {
  let raw: Array<Record<string, unknown>> = []
  let settings: ExamPlayerSettings = {}

  if (Array.isArray(quizData)) {
    raw = quizData
  } else if (quizData && typeof quizData === "object") {
    const obj = quizData as Record<string, unknown>
    if (Array.isArray(obj.questions)) raw = obj.questions as Array<Record<string, unknown>>
    else if (Array.isArray(obj.data)) raw = obj.data as Array<Record<string, unknown>>
    if (obj.settings && typeof obj.settings === "object") {
      settings = obj.settings as ExamPlayerSettings
    }
    if (typeof obj.referenceUrl === "string") settings.referenceUrl = obj.referenceUrl
    if (typeof obj.timeLimit === "number") {
      settings.timeLimit = obj.timeLimit
      settings.timeLimitEnabled = true
    }
  }

  const questions = sortQuizRowsByOrder(raw).map((qq, idx) => {
    let opts: ExamQuestion["options"] = []
    const optionsRaw = qq.options
    if (Array.isArray(optionsRaw)) {
      opts = optionsRaw.map((o: Record<string, unknown>, i: number) => ({
        id: String(o.id ?? `opt-${idx}-${i}`),
        textAr: String(o.textAr ?? o.text ?? ""),
        textEn: String(o.textEn ?? o.text ?? ""),
        text: String(o.text ?? ""),
        image: quizImageSrc(o.image),
        isCorrect: Boolean(o.isCorrect),
      }))
    } else if (typeof optionsRaw === "string") {
      try {
        const parsed = JSON.parse(optionsRaw) as Array<Record<string, unknown>>
        opts = (parsed || []).map((o, i) => ({
          id: String(o.id ?? `opt-${idx}-${i}`),
          textAr: String(o.textAr ?? o.text ?? ""),
          textEn: String(o.textEn ?? o.text ?? ""),
          text: String(o.text ?? ""),
          image: quizImageSrc(o.image),
          isCorrect: Boolean(o.isCorrect),
        }))
      } catch {
        opts = []
      }
    }

    const rawType = String(qq.type ?? "mcq")
    const type =
      rawType === "short_answer" || rawType === "multiple_short_answer"
        ? rawType
        : rawType.replace("multiple_choice", "mcq")

    const accepted = opts
      .filter((o) => o.isCorrect !== false)
      .map((o) => o.textAr || o.textEn || "")
      .filter(Boolean)
    const correctFromOpt =
      accepted.join(" | ") ||
      opts.find((o) => o.isCorrect)?.textAr ||
      opts.find((o) => o.isCorrect)?.textEn ||
      ""
    const rawCorrect = String(qq.correctAnswerText || qq.correctAnswer || "")
    const correctAnswerText =
      type === "short_answer" || type === "multiple_short_answer"
        ? correctFromOpt ||
          (rawCorrect && !["ans", "answer", "a", "msa"].includes(rawCorrect.trim().toLowerCase())
            ? rawCorrect
            : "")
        : undefined

    return {
      id: String(qq.id ?? `q-${idx}`),
      type,
      questionAr: String(qq.questionAr ?? ""),
      questionEn: String(qq.questionEn ?? qq.question ?? ""),
      question: String(qq.question ?? ""),
      image: quizImageSrc(qq.questionImageUrl || qq.image),
      questionImageUrl: quizImageSrc(qq.questionImageUrl || qq.image),
      options: opts,
      correctAnswerText: correctAnswerText || undefined,
      answerExplanation: typeof qq.answerExplanation === "string" ? qq.answerExplanation : undefined,
    } satisfies ExamQuestion
  })

  return { questions, settings }
}

export default function LessonQuizPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = (params?.id ?? "") as string
  const lessonId = (params?.lessonId ?? "") as string
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { isPurchased, isLoggedIn, hydrated, user } = useStore()

  const { data: quizData, loading } = useApi(() => api.getLessonQuiz(lessonId), {
    deps: [lessonId],
    immediate: !!lessonId,
  })

  const { questions, settings } = useMemo(() => mapQuestions(quizData), [quizData])
  const quizTitles = useMemo(() => {
    const obj = quizData && typeof quizData === "object" ? (quizData as Record<string, unknown>) : null
    return {
      title: typeof obj?.title === "string" ? obj.title : "",
      titleAr: typeof obj?.titleAr === "string" ? obj.titleAr : "",
    }
  }, [quizData])
  const [attemptStatus, setAttemptStatus] = useState<LessonQuizAttemptStatus | null>(null)

  useEffect(() => {
    setAttemptStatus(extractAttemptStatusFromQuizResponse(quizData))
  }, [quizData, lessonId])

  useEffect(() => {
    if (!hydrated) return
    if (!isLoggedIn) router.push("/login")
    else if (courseId && !isPurchased(courseId)) router.push(`/courses/${courseId}`)
  }, [hydrated, isLoggedIn, courseId, router, isPurchased])

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] text-sm text-[#64748B]" dir={dir}>
        {isAr ? "جاري التحميل..." : "Loading..."}
      </div>
    )
  }

  if (!isLoggedIn || (courseId && !isPurchased(courseId))) return null

  if (loading && !questions.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] text-sm text-[#64748B]" dir={dir}>
        {isAr ? "جاري تحميل الاختبار..." : "Loading exam..."}
      </div>
    )
  }

  const normalized = normalizeQuizAttemptSettings(attemptStatus?.settings || settings)
  const blocked = attemptStatus && !attemptStatus.canAttempt

  if (blocked) {
    const progress = attemptStatus.progress
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
        <div className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <Lock className="h-6 w-6 text-slate-500" />
          </div>
          <h2 className="mb-2 text-lg font-bold text-[#0F172A]">
            {attemptStatus.reason === "passed"
              ? isAr
                ? "لقد اجتزت هذا الاختبار"
                : "You already passed this quiz"
              : isAr
                ? "لا توجد محاولات متبقية"
                : "No attempts remaining"}
          </h2>
          <p className="mb-6 text-sm text-[#64748B]">
            {isAr
              ? `أفضل نتيجة: ${progress.bestScore}% · المحاولات: ${progress.attempts}`
              : `Best score: ${progress.bestScore}% · Attempts: ${progress.attempts}`}
            {!normalized.retakeUntilPass && normalized.maxAttempts > 0
              ? ` / ${normalized.maxAttempts}`
              : ""}
          </p>
          <Button type="button" className="rounded-xl" onClick={() => router.push(`/learning/${courseId}`)}>
            {isAr ? "العودة" : "Back"}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <BluebookExamPlayer
      questions={questions}
      settings={{
        ...settings,
        passingScore: normalized.passingScore,
        maxAttempts: normalized.maxAttempts,
        retakeUntilPass: normalized.retakeUntilPass,
        requiredToContinue: normalized.requiredToContinue,
        randomizeQuestions: normalized.randomizeQuestions,
        randomizeOptions: normalized.randomizeOptions,
        title: quizTitles.title || settings.title || (isAr ? "اختبار الدرس" : "Lesson Quiz"),
        titleAr: quizTitles.titleAr || settings.titleAr || quizTitles.title || "اختبار الدرس",
      }}
      locale={locale}
      dir={dir}
      examKey={`lesson:${lessonId}:a${attemptStatus?.progress.attempts ?? 0}`}
      studentName={user?.name}
      multiModuleMode={false}
      attemptsAfterFinish={
        attemptStatus
          ? {
              attempts: attemptStatus.progress.attempts,
              passed: attemptStatus.progress.passed,
            }
          : null
      }
      onBack={() => router.push(`/learning/${courseId}`)}
      onFinish={async ({ score, total, answers, startedAt, questionTimings }) => {
        const pct = total > 0 ? Math.round((score / total) * 100) : 0
        const res = await api
          .finishLessonQuizAttempt(lessonId, pct, {
            answers,
            startedAt,
            questionTimings,
            correctCount: score,
            totalQuestions: total,
          })
          .catch(() => null)
        const next = statusFromFinishResponse(res)
        if (next) setAttemptStatus(next)
      }}
      onSubmitAnswer={(questionId, answer) => {
        void api.submitQuizAnswer(lessonId, questionId, answer).catch(() => {})
      }}
    />
  )
}
