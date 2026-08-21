"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, ArrowRight, Loader2, Save } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { safeStr } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

type SubmissionRow = {
  studentId: string
  studentName: string
  submittedAt?: string | null
  content?: string | null
  fileUrl?: string | null
  grade?: number | null
  feedback?: string | null
}

export function EducatorClassAssignmentGraderPage({ basePath }: { basePath: string }) {
  const { locale, dir } = useI18n()
  const isRTL = dir === "rtl"
  const { showToast } = useStore()
  const params = useParams()
  const assignmentId = params.id as string

  const { data: assignmentRes, loading, refetch } = useApi(() => api.getTeacherAssignment(assignmentId), { deps: [assignmentId] })
  const assignment = assignmentRes as any

  const submissions: SubmissionRow[] = useMemo(() => {
    const raw = assignment?.submissions
    if (!Array.isArray(raw)) return []
    return raw.map((s: any) => ({
      studentId: String(s.studentId ?? s.student?.id ?? ""),
      studentName: safeStr(s.student?.name, "Student"),
      submittedAt: s.submittedAt ?? null,
      content: s.content ?? null,
      fileUrl: s.fileUrl ?? null,
      grade: typeof s.grade === "number" ? s.grade : (s.grade == null ? null : Number(s.grade)),
      feedback: typeof s.feedback === "string" ? s.feedback : (s.feedback == null ? null : String(s.feedback)),
    })).filter((x) => !!x.studentId)
  }, [assignment])

  const [savingFor, setSavingFor] = useState<string | null>(null)
  const [draft, setDraft] = useState<Record<string, { grade: string; feedback: string }>>({})

  const getDraft = (studentId: string, currentGrade: number | null | undefined, currentFeedback: string | null | undefined) => {
    const existing = draft[studentId]
    if (existing) return existing
    return { grade: currentGrade == null ? "" : String(currentGrade), feedback: currentFeedback ?? "" }
  }

  const saveGrade = async (row: SubmissionRow) => {
    setSavingFor(row.studentId)
    try {
      const d = getDraft(row.studentId, row.grade ?? null, row.feedback ?? "")
      const gradeNum = d.grade.trim() === "" ? undefined : Number(d.grade)
      if (gradeNum != null && Number.isNaN(gradeNum)) {
        showToast(locale === "ar" ? "الدرجة يجب أن تكون رقم" : "Grade must be a number", "error")
        return
      }
      const res = await api.gradeTeacherAssignmentSubmission(assignmentId, row.studentId, {
        grade: gradeNum,
        feedback: d.feedback?.trim() || undefined,
      })
      if (res.success) {
        showToast(locale === "ar" ? "تم حفظ الدرجة" : "Grade saved", "success")
        refetch()
      }
    } finally {
      setSavingFor(null)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`${basePath}/assignments`} className="p-2 rounded-lg hover:bg-[#F1F5F9]">
          {isRTL ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
        </Link>
        <div>
          <h2 className="text-xl font-bold">{assignment?.title ?? (locale === "ar" ? "تصحيح الواجب" : "Grade Assignment")}</h2>
          <p className="text-sm text-[#64748B]">{assignment?.class?.name}</p>
        </div>
      </div>

      <div className="space-y-4">
        {submissions.map((row) => {
          const d = getDraft(row.studentId, row.grade ?? null, row.feedback ?? "")
          return (
            <motion.div key={row.studentId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-semibold">{row.studentName}</p>
                  {row.content && <p className="text-sm text-[#64748B] mt-2 whitespace-pre-wrap">{row.content}</p>}
                  {row.fileUrl && (
                    <a href={row.fileUrl} target="_blank" rel="noreferrer" className="text-sm text-[#059669] underline mt-2 inline-block">
                      {locale === "ar" ? "عرض الملف" : "View file"}
                    </a>
                  )}
                </div>
                <div className="flex flex-col gap-2 min-w-[200px]">
                  <input
                    type="number"
                    value={d.grade}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [row.studentId]: { ...getDraft(row.studentId, row.grade ?? null, row.feedback ?? ""), grade: e.target.value } }))}
                    placeholder={locale === "ar" ? "الدرجة" : "Grade"}
                    className="px-3 py-2 rounded-xl border text-sm"
                  />
                  <textarea
                    value={d.feedback}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [row.studentId]: { ...getDraft(row.studentId, row.grade ?? null, row.feedback ?? ""), feedback: e.target.value } }))}
                    placeholder={locale === "ar" ? "ملاحظات" : "Feedback"}
                    className="px-3 py-2 rounded-xl border text-sm min-h-[60px]"
                  />
                  <Button size="sm" onClick={() => saveGrade(row)} disabled={savingFor === row.studentId} className="gap-1">
                    <Save className="w-4 h-4" />
                    {savingFor === row.studentId ? "..." : (locale === "ar" ? "حفظ" : "Save")}
                  </Button>
                </div>
              </div>
            </motion.div>
          )
        })}
        {submissions.length === 0 && (
          <p className="text-center py-12 text-[#64748B]">{locale === "ar" ? "لا توجد تسليمات" : "No submissions yet"}</p>
        )}
      </div>
    </div>
  )
}
