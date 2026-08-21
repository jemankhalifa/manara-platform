"use client"

import { useMemo, useState } from "react"
import {
  ClipboardCheck,
  FileText,
  Loader2,
  Upload,
  CheckCircle2,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { AssignmentExamTaker, type StudentExamQuestion } from "@/components/assignments/assignment-exam-taker"
import { parseAssignmentLessonContent } from "@/lib/assignment-lesson"
import { normalizeUploadUrl, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

type Props = {
  courseId: string
  lessonContent?: string | null
  lessonTitle: string
  isAr: boolean
  onCompleted?: () => void
}

function isAllowedSolutionFile(file: File) {
  const name = file.name.toLowerCase()
  const type = (file.type || "").toLowerCase()
  return (
    type.startsWith("image/") ||
    type === "application/pdf" ||
    name.endsWith(".pdf") ||
    name.endsWith(".png") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".webp") ||
    name.endsWith(".gif")
  )
}

export function LearningAssignmentLesson({
  courseId,
  lessonContent,
  lessonTitle,
  isAr,
  onCompleted,
}: Props) {
  const { showToast } = useStore()
  const pointer = parseAssignmentLessonContent(lessonContent ?? undefined)
  const assignmentId = pointer?.courseAssignmentId ?? ""

  const { data: res, loading, refetch } = useApi(
    () => api.getStudentAssignments({ courseId, limit: 100 }),
    { immediate: !!courseId, deps: [courseId] },
  )

  const assignment = useMemo(() => {
    const list = (() => {
      const r = res as { data?: unknown[] } | unknown[] | undefined
      return Array.isArray(r) ? r : (r as { data?: unknown[] })?.data ?? []
    })() as Array<Record<string, unknown>>
    return list.find((a) => String(a.id) === assignmentId) ?? null
  }, [res, assignmentId])

  const [content, setContent] = useState("")
  const [file, setFile] = useState<{ url: string; name: string } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!assignmentId) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 text-center text-sm text-slate-500">
        {isAr ? "هذا الدرس غير مربوط بواجب بعد" : "This lesson is not linked to an assignment yet"}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    )
  }

  if (!assignment) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 text-center text-sm text-slate-500">
        {isAr
          ? "تعذر تحميل الواجب — تأكد أنك مسجل في الدورة"
          : "Could not load assignment — make sure you are enrolled in this course"}
      </div>
    )
  }

  const kind = String(assignment.kind ?? "assignment")
  const isExam = kind === "exam"
  const mySubmission = (assignment.mySubmission ?? assignment.submission ?? null) as
    | { grade?: number | null; fileUrl?: string | null; submittedAt?: string | null }
    | null
  const submitted = Boolean(mySubmission)
  const canRetake = isExam && Boolean(assignment.canRetake)
  const showExamTaker = isExam && (!submitted || canRetake)
  const questions = (assignment.questions ?? []) as StudentExamQuestion[]
  const maxAttempts = Number(assignment.maxAttempts ?? 1)
  const attemptsUsed = Number(assignment.attemptsUsed ?? 0)
  const answerFileUrl = normalizeUploadUrl(String(assignment.answerFileUrl ?? ""))
  const answerPreview = answerFileUrl
    ? toSameOriginUploadSrc(resolveImageUrl(answerFileUrl, "")) || answerFileUrl
    : ""

  const handleUpload = async (picked?: File | null) => {
    if (!picked) return
    if (!isAllowedSolutionFile(picked)) {
      showToast(isAr ? "ارفع صورة أو PDF فقط" : "Upload image or PDF only", "error")
      return
    }
    setUploading(true)
    try {
      const uploaded = await api.uploadMessageAttachment(picked)
      if (!uploaded?.url) throw new Error("upload failed")
      const absoluteUrl = uploaded.url.startsWith("http")
        ? uploaded.url
        : `${window.location.origin}${uploaded.url}`
      setFile({ url: absoluteUrl, name: picked.name })
      showToast(isAr ? "تم رفع الملف" : "File uploaded")
    } catch {
      showToast(isAr ? "فشل رفع الملف" : "Upload failed", "error")
    } finally {
      setUploading(false)
    }
  }

  const finishSuccess = async () => {
    showToast(isAr ? "تم التسليم" : "Submitted")
    await refetch()
    onCompleted?.()
  }

  const handlePdfSubmit = async () => {
    if (!content.trim() && !file?.url) {
      showToast(isAr ? "اكتب إجابة أو ارفع ملفاً" : "Write an answer or upload a file", "error")
      return
    }
    setSubmitting(true)
    try {
      const result = await api.submitCourseAssignment(assignmentId, {
        ...(content.trim() ? { content: content.trim() } : {}),
        ...(file?.url ? { fileUrl: file.url } : {}),
      })
      if (result.success) {
        setContent("")
        setFile(null)
        await finishSuccess()
      } else {
        showToast(result.message || (isAr ? "فشل التسليم" : "Submit failed"), "error")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleExamSubmit = async (answers: Record<string, string>, meta?: { startedAt: string }) => {
    setSubmitting(true)
    try {
      const result = await api.submitCourseAssignment(assignmentId, {
        answers,
        startedAt: meta?.startedAt,
      })
      if (result.success) await finishSuccess()
      else showToast(result.message || (isAr ? "فشل التسليم" : "Submit failed"), "error")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <ClipboardCheck className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">{lessonTitle}</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            {isExam
              ? isAr
                ? "واجب اختبار — أجب على الأسئلة ثم سلّم"
                : "Exam assignment — answer the questions then submit"
              : isAr
                ? "واجب — ارفع الحل أو اكتب إجابتك"
                : "Assignment — upload your solution or write your answer"}
          </p>
        </div>

        {submitted ? (
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {isAr ? "تم تسليم هذا الواجب" : "This assignment has been submitted"}
              {mySubmission?.grade != null ? (
                <span className="font-bold">
                  {mySubmission.grade}/{Number(assignment.totalPoints ?? 100)}
                </span>
              ) : null}
            </div>
            {isExam ? (
              <p className="text-center text-xs text-slate-500">
                {canRetake
                  ? isAr
                    ? maxAttempts > 0
                      ? `يمكنك إعادة المحاولة (${attemptsUsed}/${maxAttempts})`
                      : "يمكنك إعادة المحاولة (غير محدود)"
                    : maxAttempts > 0
                      ? `You can retake (${attemptsUsed}/${maxAttempts})`
                      : "You can retake (unlimited)"
                  : isAr
                    ? maxAttempts > 0
                      ? `انتهت المحاولات (${attemptsUsed}/${maxAttempts})`
                      : "لا يمكن إعادة المحاولة"
                    : maxAttempts > 0
                      ? `No attempts left (${attemptsUsed}/${maxAttempts})`
                      : "Retakes not available"}
              </p>
            ) : null}
          </div>
        ) : null}

        {showExamTaker ? (
          questions.length > 0 ? (
            <AssignmentExamTaker
              assignmentId={assignmentId}
              questions={questions}
              isAr={isAr}
              submitting={submitting}
              randomizeQuestions={Boolean(assignment.randomizeQuestions)}
              randomizeOptions={Boolean(assignment.randomizeOptions)}
              onSubmit={handleExamSubmit}
            />
          ) : (
            <p className="text-center text-sm text-slate-500">
              {isAr ? "لا توجد أسئلة في هذا الاختبار بعد" : "No questions in this exam yet"}
            </p>
          )
        ) : null}

        {!submitted && !isExam ? (
          <div className="space-y-4">
            {answerPreview ? (
              <a
                href={answerPreview}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                <FileText className="h-4 w-4" />
                {isAr ? "عرض ملف الواجب" : "View assignment file"}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              className="rounded-xl"
              placeholder={isAr ? "اكتب إجابتك هنا (اختياري إذا رفعت ملفاً)..." : "Write your answer (optional if uploading)..."}
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {isAr ? "رفع صورة / PDF" : "Upload image / PDF"}
                <input
                  type="file"
                  accept="image/*,.pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => void handleUpload(e.target.files?.[0])}
                />
              </label>
              {file ? <span className="text-xs text-emerald-600 truncate max-w-[200px]">{file.name}</span> : null}
              <Button
                onClick={() => void handlePdfSubmit()}
                disabled={submitting}
                className="rounded-xl gap-2 ms-auto"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isAr ? "تسليم الواجب" : "Submit assignment"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
