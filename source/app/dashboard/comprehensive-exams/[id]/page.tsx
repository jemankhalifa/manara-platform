"use client"

import { useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { BluebookExamPlayer } from "@/components/exams/bluebook-exam-player"
import type { ExamPlayerSettings } from "@/components/exams/exam-player-types"
import { canStartComprehensiveExamAttempt } from "@/lib/comprehensive-exam-attempt-policy"
import { mapComprehensiveExamQuestions } from "@/lib/map-comprehensive-exam-questions"
import { Loader2 } from "lucide-react"

type Question = {
  id: string
  question: string
  questionAr?: string | null
  questionImageUrl?: string | null
  type: string
  options?: string | null
  correctAnswer?: string | null
  points: number
}

function media(url?: string | null) {
  const raw = String(url || "").trim()
  if (!raw) return undefined
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || raw
}

export default function TakeComprehensiveExamPage() {
  const params = useParams()
  const router = useRouter()
  const examId = (params?.id ?? "") as string
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { user } = useStore()

  const { data, loading, error } = useApi(() => api.getComprehensiveExam(examId), { deps: [examId] })
  const exam =
    data && typeof data === "object" && "id" in data
      ? (data as {
          id: string
          title: string
          titleAr?: string
          duration?: number
          passingScore?: number
          maxAttempts?: number
          retakeUntilPass?: boolean
          referenceUrl?: string | null
          pdfUrl?: string | null
          questions?: Question[]
          existingResult?: { score: number; passed: boolean; attempts?: number } | null
          showCorrectAnswer?: boolean
          course?: { title?: string; titleAr?: string }
        })
      : null

  const attemptsUsed = exam?.existingResult?.attempts ?? 0
  const [attemptNo, setAttemptNo] = useState(() => attemptsUsed + 1)
  const [resultSnapshot, setResultSnapshot] = useState<{ attempts: number; passed: boolean; score: number } | null>(null)

  const effectiveProgress = resultSnapshot ?? (exam?.existingResult
    ? {
        attempts: exam.existingResult.attempts ?? 0,
        passed: Boolean(exam.existingResult.passed),
      }
    : null)

  const gate = canStartComprehensiveExamAttempt(
    {
      maxAttempts: exam?.maxAttempts,
      retakeUntilPass: exam?.retakeUntilPass,
    },
    effectiveProgress,
  )
  const canRetake = gate.allowed

  const maxAttempts = exam?.maxAttempts ?? 2

  const { questions, settings } = useMemo(() => {
    const settings: ExamPlayerSettings = {
      title: exam?.title,
      titleAr: exam?.titleAr,
      timeLimit: exam?.duration || 0,
      timeLimitEnabled: !!(exam?.duration && exam.duration > 0),
      passingScore: exam?.passingScore,
      randomizeQuestions: Boolean(exam?.randomizeQuestions),
      randomizeOptions: Boolean(exam?.randomizeOptions),
      referenceUrl: exam?.referenceUrl || exam?.pdfUrl || null,
      referenceType: (exam?.referenceUrl || exam?.pdfUrl || "").toLowerCase().includes(".pdf")
        ? "pdf"
        : exam?.referenceUrl || exam?.pdfUrl
          ? "image"
          : null,
    }

    const questions = mapComprehensiveExamQuestions(exam?.questions || [], media)

    return { questions, settings }
  }, [exam])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-[#E8EDF3]" dir={dir}>
        <Loader2 className="h-5 w-5 animate-spin text-[#64748B]" />
        <span className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</span>
      </div>
    )
  }

  if (error || !exam) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#E8EDF3] p-6" dir={dir}>
        <p className="text-sm text-[#64748B]">{isAr ? "تعذر تحميل الامتحان" : "Could not load exam"}</p>
        <button type="button" className="text-sm font-semibold text-sky-700" onClick={() => router.push("/dashboard")}>
          {isAr ? "العودة" : "Back"}
        </button>
      </div>
    )
  }

  if (exam.existingResult && !canRetake && !resultSnapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
        <div className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
          <h2 className="mb-2 text-xl font-bold">
            {gate.reason === "passed"
              ? isAr
                ? "تم الاجتياز"
                : "Already passed"
              : isAr
                ? "انتهت المحاولات"
                : "No attempts left"}
          </h2>
          <p className="mb-4 text-[#475569]">
            {isAr ? `الدرجة: ${exam.existingResult.score}%` : `Score: ${exam.existingResult.score}%`}
            {" · "}
            {exam.existingResult.passed ? (isAr ? "ناجح" : "Passed") : isAr ? "راسب" : "Failed"}
          </p>
          <p className="mb-4 text-sm text-[#94A3B8]">
            {gate.reason === "passed"
              ? isAr
                ? "الامتحان مقفل بعد النجاح"
                : "Exam is locked after passing"
              : exam?.retakeUntilPass
                ? isAr
                  ? `المحاولات المستخدمة: ${attemptsUsed}`
                  : `Attempts used: ${attemptsUsed}`
                : maxAttempts <= 0
                  ? isAr
                    ? `المحاولات المستخدمة: ${attemptsUsed}`
                    : `Attempts used: ${attemptsUsed}`
                  : isAr
                    ? `استخدمت ${attemptsUsed} من ${maxAttempts} محاولات`
                    : `You used ${attemptsUsed} of ${maxAttempts} attempts`}
          </p>
          <button
            type="button"
            className="rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white"
            onClick={() => router.push("/dashboard/comprehensive-exams")}
          >
            {isAr ? "العودة" : "Back"}
          </button>
        </div>
      </div>
    )
  }

  return (
    <BluebookExamPlayer
      questions={questions}
      settings={settings}
      locale={locale}
      dir={dir}
      examKey={`comprehensive:${examId}:${attemptNo}`}
      showIntro
      studentName={user?.name}
      showCorrectAnswer={exam.showCorrectAnswer !== false}
      comprehensiveRetakePolicy={{
        maxAttempts: exam.maxAttempts,
        retakeUntilPass: exam.retakeUntilPass,
      }}
      attemptsAfterFinish={resultSnapshot}
      onRetake={() => {
        setAttemptNo((n) => n + 1)
        setResultSnapshot(null)
      }}
      onBack={() => router.push("/dashboard/comprehensive-exams")}
      onFinish={async ({ answers, score: correctCount, total, startedAt, questionTimings }) => {
        const list = Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer }))
        const localScore = total > 0 ? Math.round((correctCount / total) * 100) : 0
        const localPassed = localScore >= (exam.passingScore ?? 60)
        const cumulativePassed = localPassed || Boolean(exam.existingResult?.passed)
        setResultSnapshot({
          attempts: attemptNo,
          passed: cumulativePassed,
          score: localScore,
        })

        const res = await api
          .completeComprehensiveExam(examId, list, { startedAt, questionTimings })
          .catch(() => null)
        const payload =
          res && typeof res === "object" && "data" in (res as object)
            ? ((res as { data?: { score?: number; passed?: boolean; result?: { score?: number; passed?: boolean; attempts?: number } } }).data ?? res)
            : res
        const row = payload as { score?: number; passed?: boolean; result?: { score?: number; passed?: boolean; attempts?: number } } | null
        if (!row) return
        const score = row.score ?? row.result?.score ?? localScore
        const passed = Boolean(row.passed ?? row.result?.passed ?? cumulativePassed)
        const attempts = row.result?.attempts ?? attemptNo
        setResultSnapshot({ attempts, passed, score })
      }}
    />
  )
}
