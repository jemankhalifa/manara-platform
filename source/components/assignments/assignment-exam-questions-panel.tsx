"use client"

import { useState } from "react"
import { Loader2, Plus, Trash2, FileDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import {
  MathapexManualQuestionFields,
  serializeManualQuestion,
  createManualQuestionDraftEntry,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_DIFFICULTIES,
  serializeAnswerExplanation,
  type AnswerExplanation,
} from "@/lib/answer-explanation"
import type { PlatformUploadScope } from "@/lib/upload-platform-file"
import { api } from "@/hooks/use-api"
import { downloadQuestionsCsv, questionBankItemToExportRow } from "@/lib/mathapex-export-questions"
import { QuestionExcelImportButton } from "@/components/admin/question-excel-import-button"
import type { ParsedImportQuestion } from "@/lib/mathapex-import-questions"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import Image from "next/image"

type AssignmentQuestion = {
  id: string
  question: string
  questionAr?: string | null
  questionImageUrl?: string | null
  type?: string
  options?: string | null
  points?: number
}

type DraftEntry = {
  key: string
  form: ManualQuestionDraft
  answerExplanation: AnswerExplanation | null
}

type Props = {
  assignmentId: string
  questions: AssignmentQuestion[]
  isAr: boolean
  mode?: "admin" | "instructor"
  uploadScope?: PlatformUploadScope
  onChanged: () => void
}

export function AssignmentExamQuestionsPanel({
  assignmentId,
  questions,
  isAr,
  mode = "instructor",
  uploadScope = "instructor",
  onChanged,
}: Props) {
  const { showToast } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [draftEntries, setDraftEntries] = useState<DraftEntry[]>([
    { ...createManualQuestionDraftEntry(), answerExplanation: null },
  ])
  const [category, setCategory] = useState("")
  const [difficulty, setDifficulty] = useState("medium")
  const [saving, setSaving] = useState(false)
  const [importingExcel, setImportingExcel] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const resetForm = () => {
    setDraftEntries([{ ...createManualQuestionDraftEntry(), answerExplanation: null }])
    setCategory("")
    setDifficulty("medium")
    setShowForm(false)
  }

  const addAnotherDraft = () => {
    setDraftEntries((prev) => [...prev, { ...createManualQuestionDraftEntry(), answerExplanation: null }])
  }

  const removeDraft = (key: string) => {
    setDraftEntries((prev) => (prev.length <= 1 ? prev : prev.filter((d) => d.key !== key)))
  }

  const updateDraft = (key: string, patch: Partial<DraftEntry>) => {
    setDraftEntries((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)))
  }

  const saveQuestions = async () => {
    const entriesToSave = draftEntries
      .map((entry) => ({ entry, payload: serializeManualQuestion(entry.form) }))
      .filter((item) => item.payload !== null)

    if (entriesToSave.length === 0) {
      showToast(isAr ? "أكمل بيانات السؤال" : "Complete question fields", "error")
      return
    }

    setSaving(true)
    try {
      let savedCount = 0
      for (const { entry, payload } of entriesToSave) {
        const body = {
          ...payload!,
          ...(category ? { category } : {}),
          difficulty,
          answerExplanation: serializeAnswerExplanation(entry.answerExplanation),
        }
        const res =
          mode === "admin"
            ? await api.addAdminCourseAssignmentQuestion(assignmentId, body)
            : await api.addInstructorAssignmentQuestion(assignmentId, body)
        if (!res.success) {
          showToast(
            res.message ||
              (isAr ? `فشل إضافة السؤال ${savedCount + 1}` : `Failed to add question ${savedCount + 1}`),
            "error",
          )
          if (savedCount > 0) onChanged()
          return
        }
        savedCount += 1
      }
      showToast(
        isAr
          ? savedCount === 1
            ? "تمت إضافة السؤال"
            : `تمت إضافة ${savedCount} أسئلة`
          : savedCount === 1
            ? "Question added"
            : `Added ${savedCount} questions`,
        "success",
      )
      onChanged()
      resetForm()
    } catch {
      showToast(isAr ? "فشل الإضافة" : "Failed to add", "error")
    } finally {
      setSaving(false)
    }
  }

  const deleteQuestion = async (questionId: string) => {
    if (!confirm(isAr ? "حذف هذا السؤال؟" : "Delete this question?")) return
    setDeletingId(questionId)
    try {
      const res =
        mode === "admin"
          ? await api.deleteAdminCourseAssignmentQuestion(assignmentId, questionId)
          : await api.deleteInstructorAssignmentQuestion(assignmentId, questionId)
      if (res.success) {
        showToast(isAr ? "تم الحذف" : "Deleted", "success")
        onChanged()
      } else {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
      }
    } finally {
      setDeletingId(null)
    }
  }

  const handleExcelImport = async (rows: ParsedImportQuestion[]) => {
    setImportingExcel(true)
    try {
      let saved = 0
      for (const row of rows) {
        const body = {
          question: row.question,
          questionAr: row.questionAr,
          type: row.type,
          options: row.options,
          correctAnswer: row.correctAnswer,
          points: row.points,
          ...(row.category ? { category: row.category } : {}),
          difficulty: row.difficulty || difficulty,
        }
        const res =
          mode === "admin"
            ? await api.addAdminCourseAssignmentQuestion(assignmentId, body)
            : await api.addInstructorAssignmentQuestion(assignmentId, body)
        if (!res.success) {
          throw new Error(res.message || (isAr ? `فشل السطر ${row.rowNumber}` : `Row ${row.rowNumber} failed`))
        }
        saved += 1
      }
      showToast(
        isAr ? `تم استيراد ${saved} سؤال` : `Imported ${saved} questions`,
        "success",
      )
      onChanged()
    } finally {
      setImportingExcel(false)
    }
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0]/60 p-5">
        <div>
          <h2 className="text-sm font-bold text-[#0F172A]">
            {isAr ? "أسئلة الاختبار" : "Exam questions"}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {questions.length} {isAr ? "سؤال" : "questions"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {questions.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl gap-1.5"
              onClick={() => {
                downloadQuestionsCsv(
                  `assignment-${assignmentId}-questions.csv`,
                  questions.map((q) =>
                    questionBankItemToExportRow({
                      question: q.question,
                      questionAr: q.questionAr ?? undefined,
                      type: q.type,
                      options: q.options ?? undefined,
                      points: q.points,
                    }),
                  ),
                )
              }}
            >
              <FileDown className="h-4 w-4" />
              {isAr ? "تصدير Excel" : "Export Excel"}
            </Button>
          ) : null}
          <QuestionExcelImportButton
            isAr={isAr}
            disabled={importingExcel}
            size="sm"
            templateFilename={`assignment-${assignmentId}-questions-template.csv`}
            onImport={handleExcelImport}
            onError={(msg) => showToast(msg, "error")}
          />
          <Button type="button" size="sm" className="rounded-xl gap-1.5" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" />
            {isAr ? "إضافة سؤال" : "Add question"}
          </Button>
        </div>
      </div>

      {showForm ? (
        <div className="space-y-4 border-b border-[#E2E8F0]/60 p-5 bg-[#F8FAFC]/50">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">
                {isAr ? "التصنيف" : "Category"}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
              >
                <option value="">{isAr ? "اختياري" : "Optional"}</option>
                {QUESTION_BANK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">
                {isAr ? "المستوى" : "Difficulty"}
              </label>
              <div className="flex gap-2">
                {QUESTION_BANK_DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 rounded-xl border px-2 py-2 text-xs font-semibold capitalize ${
                      difficulty === d ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {draftEntries.map((entry, index) => (
            <div
              key={entry.key}
              className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A]">
                  {isAr ? `سؤال ${index + 1}` : `Question ${index + 1}`}
                </h4>
                {draftEntries.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeDraft(entry.key)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <MathapexManualQuestionFields
                value={entry.form}
                onChange={(next) => updateDraft(entry.key, { form: next })}
                isAr={isAr}
                uploadScope={uploadScope}
              />
              <AnswerExplanationFields
                value={entry.answerExplanation}
                onChange={(next) => updateDraft(entry.key, { answerExplanation: next })}
                isAr={isAr}
                uploadScope={uploadScope}
              />
            </div>
          ))}

          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={addAnotherDraft}
              className="rounded-xl border-primary text-primary gap-2"
            >
              <Plus className="h-4 w-4" />
              {isAr ? "إضافة سؤال آخر" : "Add another question"}
            </Button>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={resetForm}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button type="button" className="rounded-xl" disabled={saving} onClick={saveQuestions}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isAr ? "إضافة" : "Add"}
            </Button>
          </div>
        </div>
      ) : null}

      {questions.length === 0 ? (
        <p className="p-8 text-center text-sm text-[#64748B]">
          {isAr ? "لا توجد أسئلة بعد. أضف أسئلة الاختبار هنا." : "No questions yet. Add exam questions here."}
        </p>
      ) : (
        <div className="divide-y divide-[#E2E8F0]/60">
          {questions.map((q, i) => {
            const label = q.questionAr || q.question
            const showLabel =
              !!label &&
              label.trim() !== "[image]" &&
              label.trim() !== "[صورة]" &&
              label.trim() !== "Question"
            const img = q.questionImageUrl
              ? toSameOriginUploadSrc(resolveImageUrl(q.questionImageUrl, "")) || q.questionImageUrl
              : ""
            return (
            <div key={q.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#94A3B8]">
                  {isAr ? `سؤال ${i + 1}` : `Question ${i + 1}`}
                </p>
                {img ? (
                  <div className="relative mt-2 mb-2 h-24 w-full max-w-sm overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                    <Image src={img} alt="" fill className="object-contain" unoptimized />
                  </div>
                ) : null}
                {showLabel ? (
                  <p className="text-sm font-medium text-[#0F172A] mt-0.5">{label}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => deleteQuestion(q.id)}
                disabled={deletingId === q.id}
                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                {deletingId === q.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
