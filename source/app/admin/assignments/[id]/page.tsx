"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ExternalLink,
  GraduationCap,
  Loader2,
  User,
  Users,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { resolveImageUrl, safeStr } from "@/lib/utils"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { AssignmentExamQuestionsPanel } from "@/components/assignments/assignment-exam-questions-panel"

type SubmissionRow = {
  studentId: string
  studentName: string
  studentEmail?: string | null
  submittedAt?: string | null
  content?: string | null
  fileUrl?: string | null
  grade?: number | null
}

function fileHref(url: string | null | undefined): string {
  if (!url) return ""
  if (url.startsWith("http://") || url.startsWith("https://")) return url
  return resolveImageUrl(url, "")
}

export default function AdminAssignmentSubmissionsPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const params = useParams()
  const searchParams = useSearchParams()
  const assignmentId = params.id as string
  const assignmentType = searchParams.get("type") === "teacher" ? "teacher" : "instructor"

  const { data: assignmentRes, loading, refetch } = useApi(
    () => api.getAdminAssignment(assignmentId, assignmentType),
    { deps: [assignmentId, assignmentType] },
  )

  const assignment = (assignmentRes as Record<string, unknown> | null)?.id
    ? (assignmentRes as Record<string, unknown>)
    : ((assignmentRes as { data?: Record<string, unknown> })?.data ?? null)

  const submissions: SubmissionRow[] = useMemo(() => {
    const raw = assignment?.submissions
    if (!Array.isArray(raw)) return []
    return raw
      .map((s: Record<string, unknown>) => {
        const student = s.student as { id?: string; name?: string; email?: string } | null
        return {
          studentId: String(s.studentId ?? student?.id ?? ""),
          studentName: safeStr(student?.name, isAr ? "طالب" : "Student"),
          studentEmail: student?.email ?? null,
          submittedAt: (s.submittedAt as string) ?? (s.createdAt as string) ?? null,
          content: (s.content as string) ?? null,
          fileUrl: (s.fileUrl as string) ?? null,
          grade: typeof s.grade === "number" ? s.grade : s.grade == null ? null : Number(s.grade),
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
        <Link href="/admin/assignments" className="inline-block mt-4">
          <Button variant="outline" className="rounded-xl">
            {isAr ? "رجوع" : "Back"}
          </Button>
        </Link>
      </div>
    )
  }

  const title = safeStr(
    isAr ? (assignment.titleAr as string) : (assignment.title as string),
    safeStr(assignment.title as string, isAr ? "واجب" : "Assignment"),
  )
  const course = assignment.course as { title?: string; titleAr?: string } | null
  const klass = assignment.class as { name?: string; nameAr?: string } | null
  const contextTitle =
    assignmentType === "instructor"
      ? safeStr(isAr ? course?.titleAr : course?.title, safeStr(course?.title, "—"))
      : safeStr(isAr ? klass?.nameAr : klass?.name, safeStr(klass?.name, "—"))
  const creator = assignment.creator as { name?: string } | null
  const dueDate = assignment.dueDate
    ? new Date(String(assignment.dueDate)).toLocaleDateString(isAr ? "ar-SA" : "en-US")
    : "—"
  const totalPoints = Number(assignment.totalPoints ?? 100)
  const isExam = assignmentType === "instructor" && String(assignment.kind ?? "") === "exam"

  return (
    <div dir={dir} className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin/assignments"
          className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#0F172A]"
        >
          {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          {isAr ? "العودة للواجبات" : "Back to assignments"}
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-6 shadow-sm"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                  assignmentType === "instructor"
                    ? "bg-[#8B5CF6]/10 text-[#7C3AED]"
                    : "bg-[#059669]/10 text-[#059669]"
                }`}
              >
                {assignmentType === "instructor"
                  ? isAr
                    ? "واجب دورة"
                    : "Course assignment"
                  : isAr
                    ? "واجب صف"
                    : "Class assignment"}
              </span>
              {assignment.kind === "exam" && (
                <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                  {isAr ? "اختبار" : "Exam"}
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-[#0F172A] truncate">{title}</h1>
            <p className="text-sm text-[#64748B] mt-1 flex items-center gap-1.5">
              {assignmentType === "instructor" ? (
                <BookOpen className="w-4 h-4 shrink-0" />
              ) : (
                <GraduationCap className="w-4 h-4 shrink-0" />
              )}
              {assignmentType === "instructor"
                ? isAr
                  ? `الدورة: ${contextTitle}`
                  : `Course: ${contextTitle}`
                : isAr
                  ? `الصف: ${contextTitle}`
                  : `Class: ${contextTitle}`}
            </p>
            {creator?.name && (
              <p className="text-xs text-[#94A3B8] mt-1">
                {isAr ? "أنشأه:" : "Created by:"} {creator.name}
              </p>
            )}
            {assignment.description && (
              <p className="text-sm text-[#475569] mt-3 leading-relaxed">
                {safeStr(assignment.description as string)}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary shrink-0">
            {totalPoints} {isAr ? "درجة" : "pts"}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] px-4 py-3">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-xs text-[#64748B]">{isAr ? "تاريخ التسليم:" : "Due:"}</span>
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
          mode="admin"
          uploadScope="admin"
          onChanged={refetch}
        />
      ) : null}

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden"
      >
        <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <User className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-sm font-bold text-[#0F172A]">
              {isAr ? "تسليمات الطلاب" : "Student submissions"}
            </h2>
          </div>
        </div>

        {submissions.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            {isAr ? "لا توجد تسليمات حتى الآن." : "No submissions yet."}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]/60">
            {submissions.map((s, i) => {
              const href = fileHref(s.fileUrl)
              return (
                <div key={`${s.studentId}-${i}`} className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0F172A]">{s.studentName}</p>
                      {s.studentEmail && (
                        <p className="text-xs text-[#94A3B8] mt-0.5">{s.studentEmail}</p>
                      )}
                      <p className="text-[11px] text-[#94A3B8] mt-1">
                        {s.submittedAt
                          ? new Date(s.submittedAt).toLocaleString(isAr ? "ar-SA" : "en-US")
                          : isAr
                            ? "بدون وقت"
                            : "No timestamp"}
                      </p>
                      {s.grade != null && !Number.isNaN(s.grade) && (
                        <p className="mt-2 text-xs font-semibold text-emerald-700">
                          {isAr ? "الدرجة:" : "Grade:"} {s.grade} / {totalPoints}
                        </p>
                      )}
                      {s.content && (
                        <p className="mt-2 text-sm text-[#475569] whitespace-pre-wrap break-words rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                          {s.content}
                        </p>
                      )}
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                        >
                          <ExternalLink className="w-4 h-4" />
                          {isAr ? "فتح ملف الحل" : "Open solution file"}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </motion.div>
    </div>
  )
}
