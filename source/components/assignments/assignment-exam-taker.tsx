"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { applyQuestionRandomization } from "@/lib/shuffle-exam-questions"

export type StudentExamQuestion = {
  id: string
  question: string
  questionAr?: string | null
  questionImageUrl?: string | null
  type?: string
  options?: string | null
  points?: number
  order?: number
}

type QuestionOption = { id: string; text?: string; textAr?: string; image?: string }

function parseOptions(raw: string | null | undefined): QuestionOption[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function mediaSrc(url: string | null | undefined): string {
  if (!url?.trim()) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || resolveImageUrl(url, "")
}

type Props = {
  assignmentId: string
  questions: StudentExamQuestion[]
  isAr: boolean
  submitting: boolean
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
  onSubmit: (answers: Record<string, string>, startedAt: string) => Promise<void>
}

export function AssignmentExamTaker({
  assignmentId,
  questions,
  isAr,
  submitting,
  randomizeQuestions = false,
  randomizeOptions = false,
  onSubmit,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const startedAtRef = useRef<string>(new Date().toISOString())

  useEffect(() => {
    startedAtRef.current = new Date().toISOString()
  }, [assignmentId])

  const sorted = useMemo(() => {
    const ordered = [...questions].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.id).localeCompare(String(b.id)),
    )
    return applyQuestionRandomization(ordered, { randomizeQuestions, randomizeOptions })
  }, [questions, randomizeQuestions, randomizeOptions])

  if (sorted.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
        {isAr
          ? "لم يُضف أي سؤال لهذا الاختبار بعد. تواصل مع المدرس."
          : "No questions have been added to this exam yet. Contact your instructor."}
      </div>
    )
  }

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
  }

  const handleSubmit = async () => {
    const missing = sorted.some((q) => !answers[q.id]?.trim())
    if (missing) {
      alert(isAr ? "أجب على جميع الأسئلة" : "Answer all questions")
      return
    }
    await onSubmit(answers, startedAtRef.current)
  }

  return (
    <div className="space-y-4" data-assignment-exam={assignmentId}>
      {sorted.map((q, index) => {
        const opts = parseOptions(q.options)
        const type = String(q.type || "multiple_choice")
        const isShort = type === "short_answer" || type === "text" || type === "multiple_short_answer"
        const isTrueFalse = type === "true_false"
        const label = isAr ? q.questionAr || q.question : q.question || q.questionAr || ""
        const showLabel =
          !!label &&
          label.trim() !== "[image]" &&
          label.trim() !== "[صورة]" &&
          label.trim() !== "Question"
        const questionImg = mediaSrc(q.questionImageUrl)
        const imageOpts = opts.filter((o) => o.image?.trim())

        return (
          <div key={q.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 space-y-3">
            <p className="text-sm font-semibold text-[#0F172A]">
              {isAr ? `سؤال ${index + 1}` : `Question ${index + 1}`}
              {q.points != null ? (
                <span className="text-xs font-normal text-[#94A3B8] ms-2">
                  ({q.points} {isAr ? "درجة" : "pts"})
                </span>
              ) : null}
            </p>
            {showLabel ? <p className="text-sm text-[#475569] whitespace-pre-wrap">{label}</p> : null}
            {questionImg ? (
              <div className="relative h-40 w-full max-w-lg overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                <Image src={questionImg} alt="" fill className="object-contain" unoptimized />
              </div>
            ) : null}

            {isShort ? (
              <Input
                value={answers[q.id] ?? ""}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                className="rounded-xl"
                placeholder={isAr ? "اكتب إجابتك" : "Your answer"}
              />
            ) : (
              <RadioGroup value={answers[q.id] ?? ""} onValueChange={(v) => setAnswer(q.id, v)} className="space-y-2">
                {(isTrueFalse && opts.length === 0
                  ? [
                      { id: "true", text: "True", textAr: "صح" },
                      { id: "false", text: "False", textAr: "خطأ" },
                    ]
                  : opts
                ).map((opt) => {
                  const optLabel = isAr ? opt.textAr || opt.text : opt.text || opt.textAr
                  const img = mediaSrc(opt.image)
                  return (
                    <label
                      key={opt.id}
                      className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 cursor-pointer hover:border-primary/40"
                    >
                      <RadioGroupItem value={opt.id} className="mt-0.5" />
                      <div className="min-w-0 flex-1">
                        {img ? (
                          <div className="relative h-24 w-full max-w-xs overflow-hidden rounded-lg border border-[#E2E8F0]">
                            <Image src={img} alt="" fill className="object-contain" unoptimized />
                          </div>
                        ) : (
                          <span className="text-sm text-[#334155]">{optLabel}</span>
                        )}
                      </div>
                    </label>
                  )
                })}
              </RadioGroup>
            )}

            {imageOpts.length > 0 && !isShort ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {imageOpts.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAnswer(q.id, opt.id)}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 ${
                      answers[q.id] === opt.id ? "border-primary ring-2 ring-primary/30" : "border-[#E2E8F0]"
                    }`}
                  >
                    <Image src={mediaSrc(opt.image)!} alt="" fill className="object-contain p-1" unoptimized />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}

      <Button
        type="button"
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full rounded-xl bg-primary gap-2"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {isAr ? "إرسال الإجابات" : "Submit answers"}
      </Button>
    </div>
  )
}
