"use client"

import { useParams, useRouter } from "next/navigation"
import { useMemo } from "react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { BluebookExamPlayer } from "@/components/exams/bluebook-exam-player"
import type { ExamQuestion, ExamPlayerSettings, ExamServerGradingResult } from "@/components/exams/exam-player-types"

type PublicTestPayload = {
  id: string
  title: string
  titleAr?: string | null
  duration?: number
  passingScore?: number
  maxAttempts?: number
  retakeUntilPass?: boolean
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
  pdfUrl?: string | null
  coverUrl?: string | null
    questions?: Array<{
    id: string
    question: string
    questionAr?: string | null
    questionImageUrl?: string | null
    type: string
    options?: string | null
    points?: number
    category?: string | null
  }>
}

function media(url?: string | null) {
  const raw = String(url || "").trim()
  if (!raw) return undefined
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || raw
}

export default function PublicTestPage() {
  const params = useParams()
  const router = useRouter()
  const testId = (params?.id ?? "") as string
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const { user } = useStore()

  const { data, loading, error } = useApi<PublicTestPayload>(
    () => api.getPublicTest(testId) as Promise<{ success: boolean; data?: PublicTestPayload }>,
    { deps: [testId], immediate: !!testId },
  )

  const { questions, settings } = useMemo(() => {
    const test = data
    const settings: ExamPlayerSettings = {
      title: test?.title,
      titleAr: test?.titleAr || undefined,
      timeLimit: test?.duration || 0,
      timeLimitEnabled: !!(test?.duration && test.duration > 0),
      passingScore: test?.passingScore ?? 70,
      maxAttempts: test?.maxAttempts ?? 1,
      retakeUntilPass: Boolean(test?.retakeUntilPass),
      randomizeQuestions: Boolean(test?.randomizeQuestions),
      randomizeOptions: Boolean(test?.randomizeOptions),
      referenceUrl: test?.pdfUrl || null,
      referenceType: test?.pdfUrl ? (test.pdfUrl.toLowerCase().includes(".pdf") ? "pdf" : "image") : null,
    }

    const questions: ExamQuestion[] = (test?.questions || []).map((q, idx) => {
      let opts: ExamQuestion["options"] = []
      try {
        const parsed = q.options ? (JSON.parse(q.options) as Array<Record<string, unknown>>) : []
        opts = (parsed || []).map((o, i) => ({
          id: String(o.id ?? `opt-${idx}-${i}`),
          textAr: String(o.textAr ?? o.text ?? ""),
          textEn: String(o.textEn ?? o.text ?? ""),
          text: String(o.text ?? ""),
          image: media(typeof o.image === "string" ? o.image : ""),
          isCorrect: Boolean(o.isCorrect),
        }))
      } catch {
        opts = []
      }
      return {
        id: q.id || `q-${idx}`,
        category: q.category ?? null,
        type: q.type === "short_answer" || q.type === "multiple_short_answer"
          ? q.type
          : q.type?.replace("multiple_choice", "mcq"),
        question: q.question,
        questionAr: q.questionAr || "",
        questionEn: q.question,
        questionImageUrl: media(q.questionImageUrl),
        image: media(q.questionImageUrl),
        options: opts,
        correctAnswerText:
          q.type === "short_answer" || q.type === "multiple_short_answer"
            ? opts
                .filter((o) => o.isCorrect !== false)
                .map((o) => o.textAr || o.textEn || o.text || "")
                .filter(Boolean)
                .join(" | ") || undefined
            : undefined,
      }
    })

    return { questions, settings }
  }, [data])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] text-sm text-[#64748B]" dir={dir}>
        {isAr ? "جاري تحميل الاختبار..." : "Loading test..."}
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#E8EDF3] p-6" dir={dir}>
        <p className="text-sm text-[#64748B]">{isAr ? "تعذر تحميل الاختبار" : "Could not load test"}</p>
        <button type="button" className="text-sm font-semibold text-sky-700" onClick={() => router.push("/tests")}>
          {isAr ? "العودة للاختبارات" : "Back to tests"}
        </button>
      </div>
    )
  }

  return (
    <BluebookExamPlayer
      questions={questions}
      settings={settings}
      locale={locale}
      dir={dir}
      examKey={`public-test:${testId}`}
      attemptTestId={testId}
      studentName={user?.name}
      showIntro
      multiModuleMode
      onBack={() => router.push("/tests")}
      onFinish={async ({ answers }) => {
        const list = Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer }))
        const res = await api.submitPublicTest(testId, list)
        const data = (res as { success?: boolean; data?: ExamServerGradingResult })?.data
        if (!res || (res as { success?: boolean }).success === false || !data) {
          throw new Error("submit failed")
        }
        return {
          correctCount: Number(data.correctCount ?? 0),
          totalQuestions: Number(data.totalQuestions ?? list.length),
          scorePercent: Number(data.score ?? data.scorePercent ?? 0),
          passed: Boolean(data.passed),
          graded: data.graded,
        }
      }}
    />
  )
}
