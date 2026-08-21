"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, ArrowRight, BookOpen, Calendar, ExternalLink, Loader2, User, Users } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { resolveImageUrl, safeStr } from "@/lib/utils"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AssignmentExamQuestionsPanel } from "@/components/assignments/assignment-exam-questions-panel"

type SubmissionRow = {
  studentId: string
  studentName: string
  submittedAt?: string | null
  content?: string | null
  fileUrl?: string | null
  grade?: number | null
  feedback?: string | null
}

function fileHref(url: string | null | undefined): string {
  if (!url) return ""
  if (url.startsWith("http://") || url.startsWith("https://")) return url
  return resolveImageUrl(url, "")
}

export default function InstructorAssignmentDetailPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const { showToast } = useStore()
  const params = useParams()
  const pathname = usePathname()
  const basePath = pathname?.includes("/teacher-dashboard/") ? "/teacher-dashboard" : "/instructor-dashboard"
  const assignmentId = params.id as string
  const [gradingId, setGradingId] = useState<string | null>(null)

  const { data: assignmentRes, loading, refetch } = useApi(
    () => api.getInstructorAssignment(assignmentId),
    { deps: [assignmentId] },
  )

  const assignment = (assignmentRes as Record<string, unknown> | null)?.id
    ? (assignmentRes as Record<string, unknown>)
    : ((assignmentRes as { data?: Record<string, unknown> })?.data ?? null)

  const submissions: SubmissionRow[] = useMemo(() => {
    const raw = assignment?.submissions
    if (!Array.isArray(raw)) return []
    return raw
      .map((s: Record<string, unknown>) => {
        const student = s.student as { id?: string; name?: string } | null
        return {
          studentId: String(s.studentId ?? student?.id ?? ""),
          studentName: safeStr(student?.name, isAr ? "طالب" : "Student"),
          submittedAt: (s.submittedAt as string) ?? (s.createdAt as string) ?? null,
          content: (s.content as string) ?? null,
          fileUrl: (s.fileUrl as string) ?? null,
          grade: typeof s.grade === "number" ? s.grade : s.grade == null ? null : Number(s.grade),
          feedback: (s.feedback as string) ?? null,
        }
      })
      .filter((x) => !!x.studentId)
  }, [assignment, isAr])

  const examQuestions = useMemo(() => {
    const raw = assignment?.questions
    return Array.isArray(raw)
      ? (raw as Array<{ id: string; question: string; questionAr?: string | null; type?: string; options?: string | null; points?: number }>)
      : []
  }, [assignment?.questions])

  const handleGrade = async (studentId: string, grade: number, feedback: string) => {
    setGradingId(studentId)
    try {
      const res = await api.gradeInstructorAssignmentSubmission(assignmentId, studentId, { grade, feedback: feedback || undefined })
      if (res.success) {
        showToast(isAr ? "تم حفظ الدرجة" : "Grade saved", "success")
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setGradingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</p>
      </div>
    )
  }

  if (!assignment?.id) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-10 text-center">
        <p className="text-sm text-[#64748B]">{isAr ? "الواجب غير موجود" : "Assignment not found"}</p>
        <Link href={`${basePath}/assignments`} className="inline-block mt-4">
          <Button variant="outline" className="rounded-xl">{isAr ? "رجوع" : "Back"}</Button>
        </Link>
      </div>
    )
  }

  const title = safeStr(assignment.title as string, isAr ? "واجب" : "Assignment")
  const course = assignment.course as { title?: string; titleAr?: string } | null
  const courseTitle = safeStr(isAr ? course?.titleAr : course?.title, safeStr(course?.title, "—"))
  const dueDate = assignment.closesAt || assignment.dueDate
    ? new Date(String(assignment.closesAt ?? assignment.dueDate)).toLocaleString(isAr ? "ar-SA" : "en-US")
    : "—"
  const totalPoints = Number(assignment.totalPoints ?? 100)
  const isExam = String(assignment.kind ?? "") === "exam"

  return (
    <div dir={dir} className="space-y-6">
      <Link href={`${basePath}/assignments`} className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#0F172A]">
        {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
        {isAr ? "العودة للواجبات" : "Back to assignments"}
      </Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-[#0F172A] truncate">{title}</h1>
            <p className="text-sm text-[#64748B] mt-1 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              {isAr ? `الدورة: ${courseTitle}` : `Course: ${courseTitle}`}
            </p>
            {assignment.description && (
              <p className="text-sm text-[#475569] mt-3 leading-relaxed">{safeStr(assignment.description as string)}</p>
            )}
          </div>
          <div className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary shrink-0">
            {totalPoints} {isAr ? "درجة" : "pts"}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] px-4 py-3">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-xs text-[#64748B]">{isAr ? "موعد الإغلاق:" : "Closes:"}</span>
            <span className="text-xs font-bold text-[#0F172A]">{dueDate}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] px-4 py-3">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-xs text-[#64748B]">{isAr ? "عدد التسليمات:" : "Submissions:"}</span>
            <span className="text-xs font-bold text-[#0F172A]">{submissions.length}</span>
          </div>
        </div>
      </motion.div>

      {isExam ? (
        <AssignmentExamQuestionsPanel
          assignmentId={assignmentId}
          questions={examQuestions}
          isAr={isAr}
          onChanged={refetch}
        />
      ) : null}

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center gap-2.5 p-5 border-b border-[#E2E8F0]/60">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <User className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-sm font-bold text-[#0F172A]">{isAr ? "تسليمات الطلاب" : "Student submissions"}</h2>
        </div>

        {submissions.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">{isAr ? "لا توجد تسليمات حتى الآن." : "No submissions yet."}</div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/60">
            {submissions.map((s) => (
              <SubmissionGradeRow
                key={s.studentId}
                submission={s}
                totalPoints={totalPoints}
                isAr={isAr}
                saving={gradingId === s.studentId}
                onGrade={(grade, feedback) => handleGrade(s.studentId, grade, feedback)}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}

function SubmissionGradeRow({
  submission,
  totalPoints,
  isAr,
  saving,
  onGrade,
}: {
  submission: SubmissionRow
  totalPoints: number
  isAr: boolean
  saving: boolean
  onGrade: (grade: number, feedback: string) => void
}) {
  const [grade, setGrade] = useState(submission.grade != null ? String(submission.grade) : "")
  const [feedback, setFeedback] = useState(submission.feedback ?? "")
  const href = fileHref(submission.fileUrl)

  return (
    <div className="p-5 space-y-3">
      <div>
        <p className="text-sm font-bold text-[#0F172A]">{submission.studentName}</p>
        <p className="text-[11px] text-[#94A3B8] mt-1">
          {submission.submittedAt
            ? new Date(submission.submittedAt).toLocaleString(isAr ? "ar-SA" : "en-US")
            : isAr ? "بدون وقت" : "No timestamp"}
        </p>
        {submission.content && (
          <p className="mt-2 text-sm text-[#475569] whitespace-pre-wrap break-words rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            {submission.content}
          </p>
        )}
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            <ExternalLink className="w-4 h-4" />
            {isAr ? "فتح ملف الحل" : "Open solution file"}
          </a>
        )}
      </div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="w-full sm:w-32">
          <label className="text-xs font-medium text-[#64748B] block mb-1">{isAr ? "الدرجة" : "Grade"}</label>
          <Input
            type="number"
            min={0}
            max={totalPoints}
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="rounded-xl"
          />
        </div>
        <div className="flex-1">
          <label className="text-xs font-medium text-[#64748B] block mb-1">{isAr ? "ملاحظات" : "Feedback"}</label>
          <Input value={feedback} onChange={(e) => setFeedback(e.target.value)} className="rounded-xl" />
        </div>
        <Button
          onClick={() => onGrade(Number(grade), feedback)}
          disabled={saving || grade === "" || Number.isNaN(Number(grade))}
          className="rounded-xl shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ" : "Save"}
        </Button>
      </div>
    </div>
  )
}
