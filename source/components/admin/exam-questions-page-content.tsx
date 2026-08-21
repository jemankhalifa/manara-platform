"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  BookOpen,
  ChevronLeft,
  Circle,
  CheckCircle,
  ImageIcon,
  ListChecks,
  Loader2,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { normalizeApiList } from "@/lib/api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { QuestionBankPickerModal } from "@/components/admin/question-bank-picker-modal"
import {
  BoundQuestionDragHandle,
  ReorderableQuestionItem,
  ReorderableQuestionList,
} from "@/components/admin/question-reorder"

type ExamQuestion = {
  id: string
  question: string
  questionAr?: string | null
  questionImageUrl?: string | null
  options?: string | null
  correctAnswer?: string | null
  category?: string | null
  difficulty?: string | null
  order?: number | null
}

type Props = {
  mode: "admin" | "instructor"
  backHref: string
}

export function ExamQuestionsPageContent({ mode, backHref }: Props) {
  const params = useParams()
  const router = useRouter()
  const examId = params.id as string
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()

  const questionBankHref =
    mode === "admin"
      ? "/admin/question-bank?add=1"
      : backHref.startsWith("/instructor")
        ? "/instructor-dashboard/question-bank?add=1"
        : "/teacher-dashboard/question-bank?add=1"

  const goToQuestionBank = () => router.push(questionBankHref)

  const fetchExam = () =>
    mode === "admin" ? api.getAdminExam(examId) : api.getInstructorExamById(examId)

  const fetchBank = () =>
    mode === "admin" ? api.getAdminQuestionBank() : api.getInstructorQuestionBank()

  const { data: examData, loading, refetch } = useApi(fetchExam, { deps: [examId, mode] })
  const { data: bankRes } = useApi(fetchBank, { deps: [mode] })

  const [showBankModal, setShowBankModal] = useState(false)
  const [importing, setImporting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [orderedQuestions, setOrderedQuestions] = useState<ExamQuestion[]>([])
  const reorderInFlight = useRef(false)

  const exam =
    examData && typeof examData === "object" && "id" in examData
      ? (examData as {
          id: string
          title: string
          titleAr?: string | null
          questions?: ExamQuestion[]
        })
      : null

  useEffect(() => {
    const list = exam?.questions ?? []
    setOrderedQuestions(
      [...list].sort((a, b) => {
        const ao = typeof a.order === "number" ? a.order : 0
        const bo = typeof b.order === "number" ? b.order : 0
        return ao - bo
      }),
    )
  }, [exam?.questions])

  const questions = orderedQuestions

  const bankItems = useMemo(() => normalizeApiList(bankRes), [bankRes])

  const parseOpts = (o: string | null | undefined) => {
    if (!o) return []
    try {
      const arr = JSON.parse(o) as Array<{ id?: string; text?: string; textAr?: string; isCorrect?: boolean }>
      return Array.isArray(arr) ? arr : []
    } catch {
      return []
    }
  }

  const handleImport = async (selected: Array<{ id: string }>) => {
    if (selected.length === 0) {
      showToast(isAr ? "اختر سؤالاً واحداً على الأقل" : "Select at least one question", "error")
      return
    }
    setImporting(true)
    try {
      const ids = selected.map((i) => i.id)
      const res =
        mode === "admin"
          ? await api.importAdminExamQuestionsFromBank(examId, ids)
          : await api.importInstructorExamQuestionsFromBank(examId, ids)
      if (!res?.success) {
        throw new Error(res?.message || (isAr ? "فشل الاستيراد" : "Import failed"))
      }
      showToast(isAr ? "تم استيراد الأسئلة" : "Questions imported", "success")
      setShowBankModal(false)
      refetch()
    } catch (err) {
      const msg = err instanceof Error ? err.message : isAr ? "فشل الاستيراد" : "Import failed"
      showToast(msg, "error")
    } finally {
      setImporting(false)
    }
  }

  const handleDelete = async (qId: string) => {
    setDeletingId(qId)
    try {
      if (mode === "admin") {
        await api.deleteAdminExamQuestion(examId, qId)
      } else {
        await api.deleteInstructorExamQuestion(examId, qId)
      }
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const handleReorderQuestions = async (nextIds: string[]) => {
    const prev = orderedQuestions
    const byId = new Map(prev.map((q) => [q.id, q]))
    const next = nextIds.map((id, index) => {
      const q = byId.get(id)!
      return { ...q, order: index }
    })
    setOrderedQuestions(next)
    if (reorderInFlight.current) return
    reorderInFlight.current = true
    try {
      const res =
        mode === "admin"
          ? await api.reorderAdminExamQuestions(examId, nextIds)
          : await api.reorderInstructorExamQuestions(examId, nextIds)
      if (!res.success) {
        setOrderedQuestions(prev)
        showToast(res.message || (isAr ? "فشل إعادة الترتيب" : "Reorder failed"), "error")
      }
    } catch {
      setOrderedQuestions(prev)
      showToast(isAr ? "فشل إعادة الترتيب" : "Reorder failed", "error")
    } finally {
      reorderInFlight.current = false
    }
  }

  if (loading || !exam) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-primary">
        <ChevronLeft className="h-4 w-4" /> {isAr ? "العودة" : "Back"}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{exam.titleAr || exam.title}</h1>
          <p className="text-sm text-[#64748B]">
            {questions.length} {isAr ? "أسئلة" : "questions"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={goToQuestionBank} variant="outline" className="gap-2 rounded-xl">
            <PenLine className="h-4 w-4" /> {isAr ? "إضافة سؤال يدوياً" : "Add question manually"}
          </Button>
          <Button onClick={() => setShowBankModal(true)} className="gap-2 rounded-xl bg-primary">
            <BookOpen className="h-4 w-4" /> {isAr ? "استيراد من البنك" : "Import from bank"}
          </Button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center">
          <ListChecks className="mx-auto mb-4 h-12 w-12 text-[#94A3B8]" />
          <p className="text-sm font-medium text-[#64748B]">{isAr ? "لا توجد أسئلة بعد" : "No questions yet"}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button onClick={goToQuestionBank} variant="outline" className="gap-2 rounded-xl">
              <PenLine className="h-4 w-4" /> {isAr ? "إضافة يدوياً" : "Add manually"}
            </Button>
            <Button onClick={() => setShowBankModal(true)} className="gap-2 rounded-xl">
              <Plus className="h-4 w-4" /> {isAr ? "استيراد من البنك" : "Import from bank"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {questions.length > 1 && (
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "اسحب الأسئلة لإعادة ترتيبها — يظهر للطلاب بهذا الترتيب"
                : "Drag questions to reorder — students see them in this order"}
            </p>
          )}
          <ReorderableQuestionList
            values={questions.map((q) => q.id)}
            onReorder={handleReorderQuestions}
            className="space-y-4"
          >
            {questions.map((q, idx) => {
              const opts = parseOpts(q.options)
              const img = q.questionImageUrl
                ? toSameOriginUploadSrc(resolveImageUrl(q.questionImageUrl, "")) || q.questionImageUrl
                : ""
              const label = q.questionAr || q.question
              const showLabel = label && label !== "[image]"
              const canDrag = questions.length > 1

              const body = (dragControls?: Parameters<typeof BoundQuestionDragHandle>[0]["dragControls"]) => (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                  <div className="flex justify-between gap-4">
                    <div className="flex flex-1 gap-2 min-w-0">
                      {dragControls ? <BoundQuestionDragHandle dragControls={dragControls} isAr={isAr} /> : null}
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-semibold text-primary">
                          {isAr ? `سؤال ${idx + 1}` : `Q${idx + 1}`}
                        </span>
                        {img ? (
                          <div className="relative mt-2 mb-2 h-28 w-full max-w-md overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                            <Image src={img} alt="" fill className="object-contain" unoptimized />
                            <span className="absolute bottom-1 start-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                              <ImageIcon className="inline h-3 w-3" /> {isAr ? "صورة" : "Image"}
                            </span>
                          </div>
                        ) : null}
                        {showLabel ? <p className="mt-1 text-sm font-medium text-[#0F172A]">{label}</p> : null}
                        {opts.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {opts.map((o) => (
                              <li key={String(o.id)} className="flex items-center gap-2 text-sm text-[#64748B]">
                                {String(o.id) === q.correctAnswer ? (
                                  <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                                ) : (
                                  <Circle className="h-3.5 w-3.5 text-[#CBD5E1]" />
                                )}
                                {o.textAr || o.text || "—"}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(q.id)}
                      disabled={deletingId === q.id}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === q.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )

              if (!canDrag) {
                return <div key={q.id}>{body()}</div>
              }

              return (
                <ReorderableQuestionItem key={q.id} value={q.id}>
                  {(dragControls) => body(dragControls)}
                </ReorderableQuestionItem>
              )
            })}
          </ReorderableQuestionList>
        </>
      )}

      {showBankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <QuestionBankPickerModal
            data={bankItems}
            uploadScope={mode === "admin" ? "admin" : "instructor"}
            onClose={() => setShowBankModal(false)}
            onSelect={(items) => {
              void handleImport(items)
            }}
            title={isAr ? "بنك الأسئلة" : "Question Bank"}
            subtitle={
              isAr ? "اختر الأسئلة لإضافتها للاختبار" : "Select questions to add to this exam"
            }
            confirmLabel={
              importing
                ? isAr
                  ? "جاري الإضافة..."
                  : "Adding..."
                : isAr
                  ? "إضافة للاختبار"
                  : "Add to exam"
            }
            emptyMessage={isAr ? "لا توجد أسئلة في البنك" : "No questions in bank"}
          />
        </div>
      )}
    </div>
  )
}
