"use client"

import { useMemo, useState, useEffect } from "react"
import { AlertTriangle, ClipboardList, FileText, HelpCircle, Loader2, XCircle } from "lucide-react"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { cn } from "@/lib/utils"

type AssessmentRow = {
  id: string
  type: "exam" | "assignment" | "quiz"
  title: string
  context: string
  score: number | null
  maxScore?: number | null
  percentage?: number | null
  wrongCount?: number | null
  passed?: boolean | null
  submittedAt: string
}

type Props = {
  studentId: string
  isAr: boolean
  className?: string
}

function rowPercentage(row: AssessmentRow): number | null {
  if (row.percentage != null && Number.isFinite(row.percentage)) return row.percentage
  if (row.score != null && row.maxScore != null && row.maxScore > 0) {
    return (row.score / row.maxScore) * 100
  }
  if (row.type === "exam" && row.score != null && (row.maxScore == null || row.maxScore === 100)) {
    return row.score
  }
  return null
}

function isFailedRow(row: AssessmentRow): boolean {
  if (row.passed === false) return true
  if (row.passed === true) return false
  const pct = rowPercentage(row)
  if (pct != null && pct < 50) return true
  return false
}

function typeLabel(type: AssessmentRow["type"], isAr: boolean) {
  if (type === "exam") return isAr ? "امتحان" : "Exam"
  if (type === "assignment") return isAr ? "واجب" : "Homework"
  return isAr ? "اختبار" : "Quiz"
}

function TypeIcon({ type }: { type: AssessmentRow["type"] }) {
  if (type === "exam") return <FileText className="h-4 w-4 text-amber-600" />
  if (type === "assignment") return <ClipboardList className="h-4 w-4 text-violet-600" />
  return <HelpCircle className="h-4 w-4 text-sky-600" />
}

function formatDate(value: string, isAr: boolean) {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString(isAr ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

/**
 * MathApex-only: list of failed exams / homework with scores for a student.
 */
export function StudentErrorsView({ studentId, isAr, className }: Props) {
  const { user } = useStore()
  const [rows, setRows] = useState<AssessmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [mathapex, setMathapex] = useState(false)

  useEffect(() => {
    setMathapex(isMathapexTenantHost(typeof window !== "undefined" ? window.location.hostname : ""))
  }, [])

  useEffect(() => {
    if (!mathapex || !studentId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const role = String(user?.role || "").toUpperCase()
        const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN"
        const res = isAdmin
          ? await api.getAdminAssessmentResults({ studentId, limit: 100, page: 1 })
          : await api.getInstructorAssessmentResults({ studentId, limit: 100, page: 1 })
        if (cancelled) return
        const raw = Array.isArray(res.data) ? res.data : []
        const mapped: AssessmentRow[] = raw.map((r: Record<string, unknown>) => ({
          id: String(r.id ?? ""),
          type: (r.type === "exam" || r.type === "assignment" || r.type === "quiz"
            ? r.type
            : "quiz") as AssessmentRow["type"],
          title: String(r.title ?? ""),
          context: String(r.context ?? ""),
          score: r.score == null ? null : Number(r.score),
          maxScore: r.maxScore == null ? null : Number(r.maxScore),
          percentage: r.percentage == null ? null : Number(r.percentage),
          wrongCount: r.wrongCount == null ? null : Number(r.wrongCount),
          passed: typeof r.passed === "boolean" ? r.passed : null,
          submittedAt: String(r.submittedAt ?? r.endedAt ?? ""),
        }))
        setRows(mapped.filter(isFailedRow))
      } catch {
        if (!cancelled) setRows([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [mathapex, studentId, user?.role])

  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const ta = new Date(a.submittedAt).getTime() || 0
        const tb = new Date(b.submittedAt).getTime() || 0
        return tb - ta
      }),
    [rows],
  )

  if (!mathapex) return null

  return (
    <div className={cn("rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm p-6", className)}>
      <div className="mb-4 flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-amber-600" />
        <h2 className="text-lg font-bold text-[#0F172A]">{isAr ? "عرض — أخطاء الطالب" : "View — Student errors"}</h2>
      </div>
      <p className="mb-4 text-xs text-[#64748B]">
        {isAr
          ? "الامتحانات والواجبات التي رسب فيها الطالب أو حصل فيها على درجة منخفضة"
          : "Failed or low-scoring exams and homework for this student"}
      </p>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#94A3B8]">
          {isAr ? "لا توجد أخطاء مسجّلة" : "No failed assessments yet"}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <th className="px-3 py-2 text-start font-semibold">{isAr ? "العنوان" : "Title"}</th>
                <th className="px-3 py-2 text-start font-semibold">{isAr ? "النوع" : "Type"}</th>
                <th className="px-3 py-2 text-start font-semibold">{isAr ? "الدرجة" : "Score"}</th>
                <th className="px-3 py-2 text-start font-semibold">{isAr ? "التاريخ" : "Date"}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => {
                const pct = rowPercentage(row)
                return (
                  <tr key={row.id} className="border-b border-[#F1F5F9]">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{row.title}</p>
                      {row.context ? <p className="text-xs text-[#94A3B8]">{row.context}</p> : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                        <TypeIcon type={row.type} />
                        {typeLabel(row.type, isAr)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        <XCircle className="h-3 w-3" />
                        {pct != null
                          ? `${Math.round(pct)}%`
                          : row.score != null
                            ? `${row.score}${row.maxScore != null ? ` / ${row.maxScore}` : ""}`
                            : "—"}
                        {row.wrongCount != null && row.wrongCount > 0
                          ? ` · ${row.wrongCount} ${isAr ? "خطأ" : "wrong"}`
                          : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#64748B]">{formatDate(row.submittedAt, isAr)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
