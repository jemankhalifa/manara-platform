"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  FileText,
  BookOpen,
  GraduationCap,
  Calendar,
  Send,
  CheckCircle2,
  Loader2,
  X,
  Upload,
  ImageIcon,
  ExternalLink,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { AssignmentExamTaker, type StudentExamQuestion } from "@/components/assignments/assignment-exam-taker"
import { normalizeUploadUrl, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const ACCEPTED_SOLUTION_TYPES = "image/*,.pdf,application/pdf"

function formatDeadlineLine(dueDate: string | null | undefined, isAr: boolean) {
  if (!dueDate) {
    return isAr ? "بدون موعد تسليم" : "No deadline"
  }
  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) {
    return isAr ? "بدون موعد تسليم" : "No deadline"
  }
  const msLeft = due.getTime() - Date.now()
  const overdue = msLeft < 0
  const abs = Math.abs(msLeft)
  const hours = Math.floor(abs / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  const dateLabel = due.toLocaleString(isAr ? "ar-SA" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
  if (overdue) {
    const ago =
      days > 0
        ? isAr
          ? `متأخر ${days} يوم`
          : `overdue by ${days}d`
        : isAr
          ? `متأخر ${hours} ساعة`
          : `overdue by ${hours}h`
    return isAr ? `يجب التسليم قبل ${dateLabel} — ${ago}` : `Must submit by ${dateLabel} — ${ago}`
  }
  const left =
    days > 0
      ? isAr
        ? `${days} يوم متبقي`
        : `${days}d left`
      : isAr
        ? `${Math.max(1, hours)} ساعة متبقية`
        : `${Math.max(1, hours)}h left`
  return isAr ? `يجب التسليم قبل ${dateLabel} — ${left}` : `Must submit by ${dateLabel} — ${left}`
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

export default function StudentAssignmentsPage() {
  const { locale } = useI18n()
  const { showToast } = useStore()
  const searchParams = useSearchParams()
  const highlightId = searchParams.get("highlight")
  const themeCtx = useThemeConfigOptional()
  const isMathapex =
    (themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false) ||
    (typeof window !== "undefined" && isMathapexTenantHost(window.location.hostname))
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [submitContent, setSubmitContent] = useState<Record<string, string>>({})
  const [submitFiles, setSubmitFiles] = useState<Record<string, { url: string; name: string } | null>>({})
  const [uploadingId, setUploadingId] = useState<string | null>(null)

  const { data: res, refetch } = useApi(() => api.getStudentAssignments())
  const list = (() => {
    const r = res as { data?: any[] } | any[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })()

  useEffect(() => {
    if (!highlightId || list.length === 0) return
    const timer = window.setTimeout(() => {
      document.getElementById(`assignment-${highlightId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [highlightId, list])

  const handleFileSelect = async (assignmentId: string, file: File) => {
    if (!isAllowedSolutionFile(file)) {
      showToast(
        locale === "ar" ? "ارفع صورة أو ملف PDF فقط" : "Only image or PDF files are allowed",
        "error",
      )
      return
    }
    setUploadingId(assignmentId)
    try {
      const uploaded = await api.uploadMessageAttachment(file)
      if (uploaded?.url) {
        const absoluteUrl = uploaded.url.startsWith("http")
          ? uploaded.url
          : `${window.location.origin}${uploaded.url}`
        setSubmitFiles((prev) => ({ ...prev, [assignmentId]: { url: absoluteUrl, name: file.name } }))
        showToast(locale === "ar" ? "تم رفع الملف" : "File uploaded")
      }
    } catch {
      showToast(locale === "ar" ? "فشل رفع الملف" : "File upload failed", "error")
    } finally {
      setUploadingId(null)
    }
  }

  const handleSubmit = async (a: any) => {
    const content = submitContent[a.id]?.trim()
    const fileUrl = submitFiles[a.id]?.url
    if (!content && !fileUrl) {
      showToast(
        locale === "ar" ? "اكتب إجابة أو ارفع صورة/PDF للحل" : "Write an answer or upload an image/PDF",
        "error",
      )
      return
    }
    setSubmittingId(a.id)
    try {
      const payload = { ...(content ? { content } : {}), ...(fileUrl ? { fileUrl } : {}) }
      const result =
        a.type === "course"
          ? await api.submitCourseAssignment(a.id, payload)
          : await api.submitTeacherAssignment(a.id, payload)
      if (result.success) {
        setSubmitContent((prev) => ({ ...prev, [a.id]: "" }))
        setSubmitFiles((prev) => ({ ...prev, [a.id]: null }))
        refetch()
        showToast(locale === "ar" ? "تم التسليم" : "Submitted")
      } else {
        showToast(result.message || (locale === "ar" ? "فشل التسليم" : "Failed to submit"), "error")
      }
    } finally {
      setSubmittingId(null)
    }
  }

  const handleExamSubmit = async (
    assignmentId: string,
    answers: Record<string, string>,
    startedAt?: string,
  ) => {
    setSubmittingId(assignmentId)
    try {
      const result = await api.submitCourseAssignment(assignmentId, {
        answers,
        ...(startedAt ? { startedAt } : {}),
      })
      if (result.success) {
        refetch()
        showToast(locale === "ar" ? "تم تسليم الاختبار" : "Exam submitted")
      } else {
        showToast(result.message || (locale === "ar" ? "فشل التسليم" : "Failed to submit"), "error")
      }
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "الواجبات" : "Assignments"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isMathapex
            ? locale === "ar"
              ? "واجب الامتحان يُحل كاختبار — يجب التسليم قبل الموعد النهائي"
              : "Exam homework is taken as a test — submit before the deadline"
            : locale === "ar"
              ? "اعرض الواجبات، أو حل الاختبارات، أو ارفع صورة/PDF كحل"
              : "View assignments, take exams, or upload an image/PDF solution"}
        </p>
      </motion.div>

      {list.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center"
        >
          <FileText className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">
            {locale === "ar" ? "لا توجد واجبات حالياً" : "No assignments at the moment"}
          </p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {list.map((a: any, i: number) => {
            const submitted = a.mySubmission
            const selectedFile = submitFiles[a.id]
            const isExam = a.type === "course" && a.kind === "exam"
            const examQuestions = (Array.isArray(a.questions) ? a.questions : []) as StudentExamQuestion[]
            const isHighlighted = highlightId === a.id
            const isPending = isHighlighted && !submitted
            return (
              <motion.div
                key={a.id}
                id={`assignment-${a.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`rounded-2xl border p-5 ${
                  isHighlighted
                    ? "border-amber-300 bg-amber-50/90 ring-2 ring-amber-400/70 ring-offset-2 shadow-sm"
                    : "border-[#E2E8F0]/60 bg-white"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl shrink-0 ${
                        a.type === "course" ? "bg-[#8B5CF6]/10" : "bg-[#059669]/10"
                      }`}
                    >
                      {a.type === "course" ? (
                        <BookOpen className="w-6 h-6 text-[#8B5CF6]" />
                      ) : (
                        <GraduationCap className="w-6 h-6 text-[#059669]" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#0F172A]">
                          {locale === "ar" && a.titleAr ? a.titleAr : a.title}
                        </h3>
                        {isPending ? (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                            {locale === "ar" ? "بانتظارك" : "Pending"}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm text-[#64748B] mt-0.5">
                        {locale === "ar" && a.contextAr ? a.contextAr : a.context}
                      </p>
                      {a.description ? (
                        <p className="text-sm text-[#475569] mt-2 whitespace-pre-wrap">{a.description}</p>
                      ) : null}
                      {a.answerFileUrl ? (
                        <a
                          href={
                            toSameOriginUploadSrc(resolveImageUrl(normalizeUploadUrl(a.answerFileUrl), "")) ||
                            normalizeUploadUrl(a.answerFileUrl)
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {locale === "ar" ? "ملف الواجب / الأسئلة" : "Assignment sheet"}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : null}
                      <div className="flex flex-col gap-1.5 mt-2 text-xs text-[#94A3B8]">
                        <div className="flex flex-wrap items-center gap-3">
                          {isExam ? (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-medium">
                              {isMathapex
                                ? locale === "ar"
                                  ? "واجب امتحان"
                                  : "Exam homework"
                                : locale === "ar"
                                  ? "اختبار"
                                  : "Exam"}
                            </span>
                          ) : null}
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {a.dueDate
                              ? new Date(a.dueDate).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")
                              : "—"}
                          </span>
                          <span>
                            {a.totalPoints} {locale === "ar" ? "درجة" : "pts"}
                          </span>
                        </div>
                        {isMathapex && isExam ? (
                          <p
                            className={`font-semibold ${
                              a.dueDate && new Date(a.dueDate).getTime() < Date.now()
                                ? "text-red-600"
                                : "text-amber-800"
                            }`}
                          >
                            {formatDeadlineLine(a.dueDate, locale === "ar")}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  {submitted ? (
                    <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                      <div className="flex items-center gap-2 text-[#059669]">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="text-sm font-medium">
                          {locale === "ar" ? "تم التسليم" : "Submitted"}
                        </span>
                        {submitted.grade != null && (
                          <span className="text-sm font-bold">
                            {submitted.grade}/{a.totalPoints}
                          </span>
                        )}
                      </div>
                      {submitted.fileUrl ? (
                        <a
                          href={submitted.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {locale === "ar" ? "عرض الملف المرفوع" : "View uploaded file"}
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {!submitted && isExam ? (
                  <div className="mt-4 pt-4 border-t border-[#E2E8F0]/60">
                    <AssignmentExamTaker
                      assignmentId={a.id}
                      questions={examQuestions}
                      isAr={locale === "ar"}
                      submitting={submittingId === a.id}
                      randomizeQuestions={Boolean((a as { randomizeQuestions?: boolean }).randomizeQuestions)}
                      randomizeOptions={Boolean((a as { randomizeOptions?: boolean }).randomizeOptions)}
                      onSubmit={(answers, startedAt) => handleExamSubmit(a.id, answers, startedAt)}
                    />
                  </div>
                ) : null}

                {submitted && isExam && a.canRetake ? (
                  <div className="mt-4 pt-4 border-t border-[#E2E8F0]/60 space-y-3">
                    <p className="text-sm text-[#64748B]">
                      {locale === "ar"
                        ? `يمكنك إعادة المحاولة${
                            Number(a.maxAttempts) > 0
                              ? ` (${Number(a.attemptsUsed ?? 0)}/${Number(a.maxAttempts)} محاولات)`
                              : " (غير محدود)"
                          }`
                        : `You can retake${
                            Number(a.maxAttempts) > 0
                              ? ` (${Number(a.attemptsUsed ?? 0)}/${Number(a.maxAttempts)} attempts)`
                              : " (unlimited)"
                          }`}
                    </p>
                    <AssignmentExamTaker
                      assignmentId={a.id}
                      questions={examQuestions}
                      isAr={locale === "ar"}
                      submitting={submittingId === a.id}
                      randomizeQuestions={Boolean((a as { randomizeQuestions?: boolean }).randomizeQuestions)}
                      randomizeOptions={Boolean((a as { randomizeOptions?: boolean }).randomizeOptions)}
                      onSubmit={(answers, startedAt) => handleExamSubmit(a.id, answers, startedAt)}
                    />
                  </div>
                ) : null}

                {submitted && isExam && !a.canRetake ? (
                  <p className="mt-3 text-xs text-[#94A3B8]">
                    {locale === "ar"
                      ? Number(a.maxAttempts) > 0
                        ? `انتهت المحاولات (${Number(a.attemptsUsed ?? 0)}/${Number(a.maxAttempts)})`
                        : "لا يمكن إعادة المحاولة"
                      : Number(a.maxAttempts) > 0
                        ? `No attempts left (${Number(a.attemptsUsed ?? 0)}/${Number(a.maxAttempts)})`
                        : "Retakes not available"}
                  </p>
                ) : null}

                {!submitted && !isExam ? (
                  <div className="mt-4 pt-4 border-t border-[#E2E8F0]/60 space-y-3">
                    <textarea
                      value={submitContent[a.id] ?? ""}
                      onChange={(e) =>
                        setSubmitContent((prev) => ({ ...prev, [a.id]: e.target.value }))
                      }
                      rows={3}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                      placeholder={
                        locale === "ar"
                          ? "اكتب ملاحظاتك هنا (اختياري إن رفعت ملف الحل)..."
                          : "Add notes here (optional if you upload a solution file)..."
                      }
                    />

                    <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors">
                          <input
                            type="file"
                            className="hidden"
                            accept={ACCEPTED_SOLUTION_TYPES}
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleFileSelect(a.id, file)
                              e.target.value = ""
                            }}
                          />
                          {uploadingId === a.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          {locale === "ar" ? "رفع صورة أو PDF للحل" : "Upload image or PDF solution"}
                        </label>
                        <div className="flex items-center gap-3 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5" />
                            JPG / PNG / WEBP
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" />
                            PDF
                          </span>
                        </div>
                      </div>

                      {selectedFile ? (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 text-xs text-[#475569]">
                          <FileText className="w-3.5 h-3.5 text-primary" />
                          <span className="max-w-[220px] truncate">{selectedFile.name}</span>
                          <button
                            type="button"
                            onClick={() => setSubmitFiles((prev) => ({ ...prev, [a.id]: null }))}
                            className="text-[#94A3B8] hover:text-red-500"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-[#64748B]">
                          {locale === "ar"
                            ? "ارفع ملف الحل (صورة أو PDF) ثم اضغط تسليم"
                            : "Upload your solution (image or PDF), then click Submit"}
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      onClick={() => handleSubmit(a)}
                      disabled={!!submittingId || uploadingId === a.id}
                      className="bg-primary hover:bg-primary-hover text-white rounded-xl gap-2"
                    >
                      {submittingId === a.id ? (
                        <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {locale === "ar" ? "تسليم الحل" : "Submit solution"}
                    </Button>
                  </div>
                ) : null}
              </motion.div>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
