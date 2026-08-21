"use client"

import Image from "next/image"
import { CheckCircle2, XCircle } from "lucide-react"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { gradeTextAnswer, extractAcceptedShortAnswers } from "@/lib/normalize-short-answer"
import type { ExamQuestion } from "@/components/exams/exam-player-types"
import { AnswerExplanationView } from "@/components/exams/answer-explanation-view"

type Props = {
  questions: ExamQuestion[]
  answers: Record<string, string>
  locale?: "ar" | "en"
  dir?: "ltr" | "rtl"
  showCorrectAnswer?: boolean
  title?: string
  gradedResults?: Record<string, { correct: boolean; correctAnswerLabel?: string | null }>
}

function mediaSrc(url?: string | null) {
  const raw = String(url || "").trim()
  if (!raw) return ""
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || raw
}

function questionLabel(q: ExamQuestion, isAr: boolean) {
  const text = isAr ? q.questionAr || q.question || q.questionEn : q.questionEn || q.question || q.questionAr
  return (text || "").trim() || (isAr ? "سؤال بدون نص" : "Untitled question")
}

function optionLabel(opt: ExamQuestion["options"][number], isAr: boolean) {
  const text = isAr ? opt.textAr || opt.text || opt.textEn : opt.textEn || opt.text || opt.textAr
  return (text || opt.id || "").trim() || opt.id
}

function getCorrectAnswerLabel(
  q: ExamQuestion,
  isAr: boolean,
  gradedResults?: Record<string, { correct: boolean; correctAnswerLabel?: string | null }>,
): string {
  const fromServer = gradedResults?.[q.id]?.correctAnswerLabel
  if (fromServer && String(fromServer).trim() && fromServer !== "—") {
    return String(fromServer).trim()
  }
  if (q.type === "short_answer" || q.type === "multiple_short_answer") {
    const accepted = extractAcceptedShortAnswers(q.options, q.correctAnswerText)
    if (accepted.length) return accepted.join(" | ")
    return optionLabel(q.options.find((o) => o.isCorrect) || q.options[0] || { id: "", text: "" }, isAr)
  }
  const correct = q.options.find((o) => o.isCorrect)
  if (correct) return optionLabel(correct, isAr)
  const byCorrectAnswerId = q.options.find(
    (o) => o.id && q.correctAnswerText && o.id.toLowerCase() === q.correctAnswerText.toLowerCase(),
  )
  if (byCorrectAnswerId) return optionLabel(byCorrectAnswerId, isAr)
  return "—"
}

function getUserAnswerLabel(q: ExamQuestion, answer: string | undefined, isAr: boolean): string {
  if (!answer?.trim()) return isAr ? "لم تُجب" : "No answer"
  if (q.type === "short_answer" || q.type === "multiple_short_answer") return answer
  const opt = q.options.find((o) => o.id === answer || o.id?.toLowerCase() === answer.toLowerCase())
  if (opt) {
    const text = optionLabel(opt, isAr)
    const id = String(opt.id || answer).trim()
    // Letter-only options (text === "d") — show "D", not "D. d"
    if (!text || text.toLowerCase() === id.toLowerCase()) return id.toUpperCase()
    if (text.toLowerCase().startsWith(`${id.toLowerCase()}.`)) return text
    return `${id.toUpperCase()}. ${text}`
  }
  return answer.toUpperCase()
}

function isAnswerCorrect(
  q: ExamQuestion,
  answer: string | undefined,
  gradedResults?: Record<string, { correct: boolean; correctAnswerLabel?: string | null }>,
): boolean {
  if (!answer?.trim()) return false
  if (gradedResults && gradedResults[q.id]) {
    return Boolean(gradedResults[q.id]?.correct)
  }
  if (q.type === "short_answer" || q.type === "multiple_short_answer") {
    return gradeTextAnswer(q.type, answer, q.options, q.correctAnswerText)
  }
  return q.options.find((o) => o.id === answer)?.isCorrect === true
}

export function ExamAnswerReview({
  questions,
  answers,
  locale = "ar",
  dir = "rtl",
  showCorrectAnswer = true,
  title,
  gradedResults,
}: Props) {
  const isAr = locale === "ar"

  return (
    <div dir={dir} className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#0F172A] sm:text-xl">
          {title || (isAr ? "تفاصيل الإجابات" : "Answer details")}
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          {isAr
            ? "مراجعة أسئلة الاختبار وإجاباتك مع التفسيرات التي أضافها المعلم"
            : "Review each question, your answer, and instructor explanations"}
        </p>
      </div>

      {!questions.length ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center text-sm text-[#64748B] shadow-sm">
          {isAr ? "لا توجد أسئلة لعرضها" : "No questions to review"}
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const userAnswer = answers[q.id]
            const correct = isAnswerCorrect(q, userAnswer, gradedResults)
            const qImg = mediaSrc(q.questionImageUrl || q.image)
            return (
              <div key={q.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#94A3B8]">
                    {isAr ? `سؤال ${idx + 1}` : `Question ${idx + 1}`}
                  </span>
                  {correct ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-amber-600" />
                  )}
                </div>
                <p className="mb-3 font-semibold text-[#0F172A]">{questionLabel(q, isAr)}</p>
                {qImg ? (
                  <div className="relative mb-3 min-h-[12rem] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] sm:min-h-[16rem]">
                    <Image src={qImg} alt="" fill className="object-contain p-2" unoptimized />
                  </div>
                ) : null}
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-[#94A3B8]">{isAr ? "إجابتك: " : "Your answer: "}</span>
                    <span className={cn("font-medium", correct ? "text-emerald-700" : "text-amber-700")}>
                      {getUserAnswerLabel(q, userAnswer, isAr)}
                    </span>
                  </div>
                  {showCorrectAnswer ? (
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? "الإجابة الصحيحة: " : "Correct: "}</span>
                      <span className="font-medium text-emerald-700">
                        {getCorrectAnswerLabel(q, isAr, gradedResults)}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div className="mt-3">
                  <AnswerExplanationView raw={q.answerExplanation} locale={locale} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
