"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Clock,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Bookmark,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Wrench,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { api } from "@/hooks/use-api"
import { safeStr, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { DesmosCalculatorPanel } from "@/components/mathapex/desmos-calculator-modal"
import { MathAnswerInput } from "@/components/exams/math-keyboard/math-answer-input"

type Question = {
  id: string
  question: string
  questionAr?: string | null
  questionImageUrl?: string | null
  type: string
  options?: string | null
  points: number
}

type Option = { id?: string; text?: string; textAr?: string }

type TestData = {
  id: string
  title: string
  titleAr?: string | null
  duration: number
  questions: Question[]
}

type SubmitResult = {
  score: number
  correctCount: number
  totalQuestions: number
}

function parseOptions(o: string | null | undefined): Option[] {
  if (!o) return []
  try {
    const arr = JSON.parse(o) as Option[]
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"]

export function MathapexInteractiveTestPlayer({ test }: { test: TestData }) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"

  const questions = test.questions
  const durationMinutes = test.duration ?? 60
  const title = isAr ? test.titleAr || test.title : test.title

  const [phase, setPhase] = useState<"intro" | "exam" | "result">("intro")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const answersRef = useRef(answers)
  answersRef.current = answers
  const [marked, setMarked] = useState<Set<string>>(new Set())
  const [currentIndex, setCurrentIndex] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60)
  const [timerVisible, setTimerVisible] = useState(true)
  const [navOpen, setNavOpen] = useState(false)
  const [desmosOpen, setDesmosOpen] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)

  const handleSubmit = useCallback(async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      const answerList = Object.entries(answersRef.current).map(([questionId, answer]) => ({
        questionId,
        answer,
      }))
      const res = await api.submitPublicTest(test.id, answerList)
      const d = (res as { data?: SubmitResult })?.data ?? (res as SubmitResult)
      setResult({
        score: d.score ?? 0,
        correctCount: d.correctCount ?? 0,
        totalQuestions: d.totalQuestions ?? questions.length,
      })
      setPhase("result")
      setNavOpen(false)
    } catch {
      setPhase("result")
      setResult({ score: 0, correctCount: 0, totalQuestions: questions.length })
    } finally {
      setSubmitting(false)
    }
  }, [submitting, test.id, questions.length])

  useEffect(() => {
    if (phase !== "exam") return
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t)
          handleSubmit()
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [phase, handleSubmit])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, "0")}`
  }

  const startExam = () => {
    setSecondsLeft(durationMinutes * 60)
    setPhase("exam")
  }

  if (phase === "intro") {
    return (
      <div dir={dir} className="flex min-h-screen flex-col items-center justify-center bg-[#F1F5F9] px-4">
        <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-lg text-center">
          <h1 className="mb-2 text-2xl font-bold text-[#0F172A]">{title}</h1>
          <p className="mb-6 text-[#64748B]">
            {questions.length} {isAr ? "سؤال" : "questions"} · {durationMinutes} {isAr ? "دقيقة" : "minutes"}
          </p>
          <ul className="mb-8 space-y-2 text-start text-sm text-[#475569]">
            <li>• {isAr ? "الوقت يبدأ فور بدء الاختبار" : "Timer starts when you begin"}</li>
            <li>• {isAr ? "يمكنك التنقل بين الأسئلة والعودة لاحقاً" : "Navigate freely between questions"}</li>
            <li>• {isAr ? "آلة Desmos تفتح بجانب السؤال من زر الأدوات" : "Desmos opens beside the question via Tools"}</li>
            <li>• {isAr ? "لا حاجة لتسجيل الدخول" : "No login required"}</li>
          </ul>
          <button
            onClick={startExam}
            className="w-full rounded-xl bg-medex-red px-6 py-3 text-base font-semibold text-white transition hover:bg-medex-red-dark"
          >
            {isAr ? "بدء الاختبار" : "Start Test"}
          </button>
          <Link href="/tests" className="mt-4 inline-block text-sm text-[#64748B] hover:text-medex-red">
            {isAr ? "← العودة للاختبارات" : "← Back to tests"}
          </Link>
        </div>
      </div>
    )
  }

  if (phase === "result" && result) {
    const passed = result.score >= 60
    return (
      <div dir={dir} className="flex min-h-screen flex-col items-center justify-center bg-[#F1F5F9] px-4">
        <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-lg text-center">
          <CheckCircle2 className={`mx-auto mb-4 h-14 w-14 ${passed ? "text-emerald-500" : "text-amber-500"}`} />
          <h1 className="mb-2 text-2xl font-bold text-[#0F172A]">
            {isAr ? "انتهى الاختبار" : "Test Complete"}
          </h1>
          <p className="mb-1 text-4xl font-bold text-medex-red">{result.score.toFixed(0)}%</p>
          <p className="mb-6 text-[#64748B]">
            {result.correctCount} / {result.totalQuestions} {isAr ? "إجابة صحيحة" : "correct"}
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => {
                setAnswers({})
                setMarked(new Set())
                setCurrentIndex(0)
                setResult(null)
                setPhase("intro")
              }}
              className="w-full rounded-xl border border-[#E2E8F0] px-6 py-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              {isAr ? "إعادة المحاولة" : "Try Again"}
            </button>
            <Link
              href="/tests"
              className="w-full rounded-xl bg-medex-red px-6 py-3 text-sm font-semibold text-white hover:bg-medex-red-dark"
            >
              {isAr ? "العودة للاختبارات" : "Back to Tests"}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const currentQ = questions[currentIndex]
  const opts = currentQ ? parseOptions(currentQ.options) : []
  const qText = currentQ
    ? isAr
      ? currentQ.questionAr ?? currentQ.question
      : currentQ.question ?? currentQ.questionAr
    : ""
  const qImage = currentQ?.questionImageUrl
    ? toSameOriginUploadSrc(resolveImageUrl(currentQ.questionImageUrl, "")) || currentQ.questionImageUrl
    : ""
  const showText = qText && qText !== "[image]" && qText !== "Question" && qText !== "[صورة]"

  return (
    <div dir={dir} className="flex h-screen flex-col overflow-hidden bg-[#E8EDF3]">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#CBD5E1] bg-white px-4 py-3 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#0F172A]">{title}</p>
          <p className="text-xs text-[#64748B]">
            {isAr ? "القسم: الرياضيات" : "Section: Math"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/tests"
            className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm font-medium text-[#64748B] hover:bg-[#F8FAFC]"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{isAr ? "خروج" : "Exit"}</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setNavOpen(false)
              setDesmosOpen((v) => !v)
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
              desmosOpen
                ? "border-medex-red bg-medex-red text-white hover:bg-medex-red-dark"
                : "border-medex-red bg-medex-red text-white hover:bg-medex-red-dark"
            }`}
            title={isAr ? "فتح/إغلاق آلة Desmos بجانب السؤال" : "Toggle Desmos calculator beside the question"}
          >
            <Wrench className="h-4 w-4" />
            <span className="hidden sm:inline">{isAr ? "أدوات" : "Tools"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTimerVisible((v) => !v)}
            className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]"
            title={isAr ? "إظهار/إخفاء الوقت" : "Show/hide timer"}
          >
            {timerVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
          {timerVisible ? (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                secondsLeft <= 300 ? "border-red-300 bg-red-50 text-red-600" : "border-[#E2E8F0] bg-white text-[#0F172A]"
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              {formatTime(secondsLeft)}
            </div>
          ) : (
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#94A3B8]">—:—</div>
          )}
        </div>
      </header>

      <div
        dir="ltr"
        className={
          desmosOpen
            ? "grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(280px,42vh)_minmax(0,1fr)] overflow-hidden sm:grid-cols-2 sm:grid-rows-[minmax(0,1fr)]"
            : "flex min-h-0 flex-1 flex-col"
        }
      >
        {desmosOpen ? (
          <div className="min-h-0 overflow-hidden border-b border-[#CBD5E1] sm:border-b-0 sm:border-e">
            <DesmosCalculatorPanel
              isAr={isAr}
              onClose={() => setDesmosOpen(false)}
              className="h-full min-h-0"
            />
          </div>
        ) : null}
        <div dir={isAr ? "rtl" : "ltr"} className={`flex min-h-0 flex-col ${desmosOpen ? "min-h-0" : "w-full flex-1"}`}>
      {/* Question area */}
      <main className="relative flex flex-1 flex-col items-center overflow-y-auto px-4 py-6">
        <div className="w-full max-w-3xl">
          {currentQ && (
            <motion.div
              key={currentQ.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A5F] text-sm font-bold text-white">
                  {currentIndex + 1}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMarked((prev) => {
                      const next = new Set(prev)
                      if (next.has(currentQ.id)) next.delete(currentQ.id)
                      else next.add(currentQ.id)
                      return next
                    })
                  }
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    marked.has(currentQ.id)
                      ? "border-amber-400 bg-amber-50 text-amber-700"
                      : "border-[#E2E8F0] text-[#64748B] hover:border-[#94A3B8]"
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${marked.has(currentQ.id) ? "fill-amber-500" : ""}`} />
                  {isAr ? "مراجعة لاحقاً" : "Mark for Review"}
                </button>
              </div>

              <div className="mb-6 text-lg font-medium leading-relaxed text-[#0F172A]">
                {qImage ? (
                  <div className="space-y-3">
                    {showText ? <p>{safeStr(qText)}</p> : null}
                    <a
                      href={qImage}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden hover:ring-2 hover:ring-medex-red/30"
                    >
                      <div className="relative mx-auto max-h-80 min-h-[120px] w-full">
                        <Image src={qImage} alt="" width={800} height={400} className="mx-auto h-auto max-h-80 w-full object-contain" unoptimized />
                      </div>
                    </a>
                  </div>
                ) : (
                  safeStr(qText)
                )}
              </div>

              {currentQ.type === "multiple_choice" && opts.length > 0 ? (
                <div className="space-y-3">
                  {opts.map((opt, i) => {
                    const optId = String(opt.id ?? OPTION_LABELS[i]?.toLowerCase() ?? i)
                    const optText = isAr ? opt.textAr ?? opt.text : opt.text ?? opt.textAr
                    const label = OPTION_LABELS[i] ?? optId.toUpperCase()
                    const displayText = safeStr(optText, label)
                    const isSelected = answers[currentQ.id] === optId
                    return (
                      <button
                        key={optId}
                        type="button"
                        onClick={() => setAnswers((a) => ({ ...a, [currentQ.id]: optId }))}
                        className={`flex w-full items-center gap-4 rounded-xl border-2 px-4 py-4 text-start transition ${
                          isSelected
                            ? "border-medex-red bg-red-50"
                            : "border-[#E2E8F0] bg-white hover:border-[#94A3B8]"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                            isSelected ? "border-medex-red bg-medex-red text-white" : "border-[#CBD5E1] text-[#64748B]"
                          }`}
                        >
                          {label}
                        </span>
                        <span className="text-[#0F172A]">{displayText}</span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <MathAnswerInput
                  value={answers[currentQ.id] ?? ""}
                  onChange={(v) => setAnswers((a) => ({ ...a, [currentQ.id]: v }))}
                  isAr={isAr}
                  placeholder={isAr ? "اكتب إجابتك..." : "Type your answer..."}
                />
              )}
            </motion.div>
          )}
        </div>

        {/* Question nav popover */}
        <AnimatePresence>
          {navOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/30"
                onClick={() => setNavOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="fixed bottom-20 left-1/2 z-50 w-[min(90vw,420px)] -translate-x-1/2 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xl"
              >
                <p className="mb-4 text-center text-sm font-semibold text-[#0F172A]">{title}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  {questions.map((q, i) => {
                    const answered = !!answers[q.id]
                    const isMarked = marked.has(q.id)
                    const isCurrent = i === currentIndex
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(i)
                          setNavOpen(false)
                        }}
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition ${
                          isCurrent
                            ? "bg-medex-red text-white"
                            : answered
                              ? "border-2 border-emerald-500 bg-emerald-50 text-emerald-700"
                              : isMarked
                                ? "border-2 border-dashed border-amber-400 text-amber-600"
                                : "border-2 border-dashed border-[#CBD5E1] text-[#64748B]"
                        }`}
                      >
                        {i + 1}
                        {isMarked && !isCurrent && (
                          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="sticky bottom-0 z-30 border-t border-[#CBD5E1] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#64748B] disabled:opacity-40 hover:bg-[#F8FAFC] disabled:hover:bg-transparent"
          >
            {isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {isAr ? "السابق" : "Previous"}
          </button>

          <button
            type="button"
            onClick={() => setNavOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            {isAr ? `سؤال ${currentIndex + 1} من ${questions.length}` : `Question ${currentIndex + 1} of ${questions.length}`}
            <ChevronUp className={`h-4 w-4 transition ${navOpen ? "rotate-180" : ""}`} />
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="flex items-center gap-1 rounded-xl bg-medex-red px-4 py-2 text-sm font-semibold text-white hover:bg-medex-red-dark"
            >
              {isAr ? "التالي" : "Next"}
              {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isAr ? "إنهاء" : "Submit"}
            </button>
          )}
        </div>
      </footer>
        </div>
      </div>
    </div>
  )
}
