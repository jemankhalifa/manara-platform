"use client"

import { useEffect, useMemo, useState, Fragment } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Search,
  Loader2,
  FileText,
  ClipboardList,
  HelpCircle,
  CheckCircle,
  XCircle,
  ExternalLink,
  User,
  ChevronDown,
  ChevronRight,
  BarChart3,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { isMathapexTenantHost } from "@/lib/mathapex"

type ResultType = "all" | "exam" | "assignment" | "quiz"
type PageView = "results" | "analysis"

type AnalysisCatalogItem = {
  referenceType: string
  referenceId: string
  kind: string
  title: string
  context?: string
  questionCount?: number
  attemptCount?: number
}

type QuestionAnalysisRow = {
  questionId: string
  questionNumber: number
  questionText?: string | null
  correctAnswer?: string | null
  correctCount: number
  wrongCount: number
  unansweredCount: number
  totalAttempts: number
  avgTimeSpentSec?: number | null
}

type QuestionAnalysisPayload = {
  referenceType: string
  referenceId: string
  title: string
  context?: string
  studentCount: number
  questionCount: number
  questions: QuestionAnalysisRow[]
}

type AnswerDetail = {
  questionId: string
  studentAnswer?: string | null
  correct?: boolean | null
  questionText?: string | null
  correctAnswer?: string | null
  timeSpentSec?: number | null
}

type AssessmentResultRow = {
  id: string
  type: "exam" | "assignment" | "quiz"
  subtype?: string
  studentId: string
  studentName: string
  studentEmail?: string
  title: string
  context: string
  score: number | null
  maxScore?: number | null
  percentage?: number | null
  answeredCount?: number | null
  correctCount?: number | null
  wrongCount?: number | null
  passed?: boolean | null
  graded?: boolean
  isCorrect?: boolean
  attempts?: number
  startedAt?: string | null
  endedAt?: string | null
  submittedAt: string
  timeTaken?: number | null
  referenceId?: string
  referenceType?: string
  answerDetail?: AnswerDetail[]
}

function mapResultRow(r: AssessmentResultRow): AssessmentResultRow {
  return {
    id: String(r.id ?? ""),
    type: r.type,
    subtype: r.subtype,
    studentId: String(r.studentId ?? ""),
    studentName: String(r.studentName ?? ""),
    studentEmail: r.studentEmail,
    title: String(r.title ?? ""),
    context: String(r.context ?? ""),
    score: r.score == null ? null : Number(r.score),
    maxScore: r.maxScore == null ? null : Number(r.maxScore),
    percentage: r.percentage == null ? null : Number(r.percentage),
    answeredCount: r.answeredCount == null ? null : Number(r.answeredCount),
    correctCount: r.correctCount == null ? null : Number(r.correctCount),
    wrongCount: r.wrongCount == null ? null : Number(r.wrongCount),
    passed: r.passed,
    graded: r.graded,
    isCorrect: r.isCorrect,
    attempts: r.attempts,
    startedAt: r.startedAt ? String(r.startedAt) : null,
    endedAt: r.endedAt ? String(r.endedAt) : r.submittedAt ? String(r.submittedAt) : null,
    submittedAt: String(r.submittedAt ?? ""),
    timeTaken: r.timeTaken == null ? null : Number(r.timeTaken),
    referenceId: r.referenceId,
    referenceType: r.referenceType,
    answerDetail: Array.isArray(r.answerDetail)
      ? r.answerDetail.map((d) => ({
          questionId: String(d.questionId ?? ""),
          studentAnswer: d.studentAnswer == null ? null : String(d.studentAnswer),
          correct: d.correct,
          questionText: d.questionText == null ? null : String(d.questionText),
          correctAnswer: d.correctAnswer == null ? null : String(d.correctAnswer),
          timeSpentSec:
            d.timeSpentSec == null || !Number.isFinite(Number(d.timeSpentSec))
              ? null
              : Math.max(0, Math.round(Number(d.timeSpentSec))),
        }))
      : undefined,
  }
}

function formatDateTime(value: string | null | undefined, isAr: boolean) {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString(isAr ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDurationSec(sec: number | null | undefined, isAr: boolean) {
  if (sec == null || !Number.isFinite(sec) || sec < 0) return "—"
  const total = Math.round(sec)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return isAr ? `${h}س ${m}د ${s}ث` : `${h}h ${m}m ${s}s`
  }
  if (m > 0) {
    return isAr ? `${m}د ${s}ث` : `${m}m ${s}s`
  }
  return isAr ? `${s}ث` : `${s}s`
}

function rowPercentage(row: AssessmentResultRow): number | null {
  if (row.percentage != null && Number.isFinite(row.percentage)) return row.percentage
  if (row.score != null && row.maxScore != null && row.maxScore > 0) {
    return (row.score / row.maxScore) * 100
  }
  if (row.type === "exam" && row.score != null && (row.maxScore == null || row.maxScore === 100)) {
    return row.score
  }
  return null
}

type ResultsPayload = {
  rows: AssessmentResultRow[]
  pagination?: { total?: number; page?: number; totalPages?: number }
}

function typeLabel(type: AssessmentResultRow["type"], isAr: boolean) {
  if (type === "exam") return isAr ? "امتحان" : "Exam"
  if (type === "assignment") return isAr ? "واجب" : "Assignment"
  return isAr ? "اختبار" : "Quiz"
}

function typeIcon(type: AssessmentResultRow["type"]) {
  if (type === "exam") return FileText
  if (type === "assignment") return ClipboardList
  return HelpCircle
}

function statusBadge(row: AssessmentResultRow, isAr: boolean) {
  if (row.type === "quiz") {
    if (row.passed != null) {
      return row.passed ? (
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
          <CheckCircle className="w-3 h-3" />
          {isAr ? "ناجح" : "Passed"}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
          <XCircle className="w-3 h-3" />
          {isAr ? "راسب" : "Failed"}
        </span>
      )
    }
    if (row.isCorrect != null) {
      return row.isCorrect ? (
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
          <CheckCircle className="w-3 h-3" />
          {isAr ? "صحيح" : "Correct"}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
          <XCircle className="w-3 h-3" />
          {isAr ? "خطأ" : "Incorrect"}
        </span>
      )
    }
    return null
  }
  if (row.type === "exam" && row.passed != null) {
    return row.passed ? (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
        <CheckCircle className="w-3 h-3" />
        {isAr ? "ناجح" : "Passed"}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
        <XCircle className="w-3 h-3" />
        {isAr ? "راسب" : "Failed"}
      </span>
    )
  }
  if (row.type === "assignment") {
    if (row.graded || row.score != null) {
      return (
        <span className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
          {isAr ? "مقيّم" : "Graded"}
        </span>
      )
    }
    return (
      <span className="rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">
        {isAr ? "بانتظار التقييم" : "Pending"}
      </span>
    )
  }
  return null
}

function detailHref(role: "admin" | "teacher", row: AssessmentResultRow): string | null {
  if (row.referenceType === "course-assignment" && row.referenceId) {
    const base = role === "admin" ? "/admin" : "/teacher-dashboard"
    return `${base}/assignments/${row.referenceId}${role === "admin" ? "?type=instructor" : ""}`
  }
  if (row.referenceType === "class-assignment" && row.referenceId && role === "admin") {
    return `/admin/assignments/${row.referenceId}?type=teacher`
  }
  if (row.referenceType === "comprehensive-exam" && role === "admin") {
    return "/admin/comprehensive-exams"
  }
  if (row.referenceType === "comprehensive-exam" && role === "teacher") {
    return "/teacher-dashboard/comprehensive-exams"
  }
  return null
}

export function StudentResultsPage({ role }: { role: "admin" | "teacher" }) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [pageView, setPageView] = useState<PageView>("results")
  const [typeFilter, setTypeFilter] = useState<ResultType>("all")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [mathapex, setMathapex] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())
  const [detailFilterByRow, setDetailFilterByRow] = useState<Record<string, "all" | "correct" | "wrong">>({})
  const [analysisSearch, setAnalysisSearch] = useState("")
  const [selectedAssessment, setSelectedAssessment] = useState<{
    referenceType: string
    referenceId: string
  } | null>(null)
  const limit = 20

  useEffect(() => {
    setMathapex(isMathapexTenantHost(typeof window !== "undefined" ? window.location.hostname : ""))
  }, [])

  const fetcher = async (): Promise<{ success: boolean; data?: ResultsPayload; message?: string }> => {
    const params = {
      page,
      limit,
      type: typeFilter,
      search: search || undefined,
      ...(mathapex ? { includeAnswers: 1 as const } : {}),
    }
    const result =
      role === "admin"
        ? await api.getAdminAssessmentResults(params)
        : await api.getInstructorAssessmentResults(params)
    if (!result.success) return { success: false, message: result.message }
    const rows = Array.isArray(result.data) ? result.data.map(mapResultRow) : []
    return {
      success: true,
      data: {
        rows,
        pagination: (result as { pagination?: ResultsPayload["pagination"] }).pagination,
      },
    }
  }

  const { data: res, loading, refetch } = useApi(fetcher, {
    deps: [typeFilter, search, page, mathapex, pageView],
    immediate: pageView === "results",
  })

  const catalogFetcher = async (): Promise<{
    success: boolean
    data?: AnalysisCatalogItem[]
    message?: string
  }> => {
    if (pageView !== "analysis") return { success: true, data: [] }
    const result =
      role === "admin"
        ? await api.getAdminAssessmentAnalysisCatalog({ search: analysisSearch || undefined })
        : await api.getInstructorAssessmentAnalysisCatalog({ search: analysisSearch || undefined })
    if (!result.success) return { success: false, message: result.message }
    return {
      success: true,
      data: Array.isArray(result.data) ? (result.data as AnalysisCatalogItem[]) : [],
    }
  }

  const { data: catalog, loading: catalogLoading, refetch: refetchCatalog } = useApi(catalogFetcher, {
    deps: [analysisSearch, role, pageView],
    immediate: pageView === "analysis",
  })

  const analysisFetcher = async (): Promise<{
    success: boolean
    data?: QuestionAnalysisPayload
    message?: string
  }> => {
    if (pageView !== "analysis" || !selectedAssessment) return { success: true, data: undefined }
    const result =
      role === "admin"
        ? await api.getAdminAssessmentQuestionAnalysis(selectedAssessment)
        : await api.getInstructorAssessmentQuestionAnalysis(selectedAssessment)
    if (!result.success) return { success: false, message: result.message }
    return { success: true, data: result.data as QuestionAnalysisPayload }
  }

  const {
    data: analysis,
    loading: analysisLoading,
    refetch: refetchAnalysis,
  } = useApi(analysisFetcher, {
    deps: [selectedAssessment?.referenceType, selectedAssessment?.referenceId, role, pageView],
    immediate: pageView === "analysis" && !!selectedAssessment,
  })

  const rows = res?.rows ?? []
  const pagination = res?.pagination
  const total = pagination?.total ?? rows.length
  const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil(total / limit))
  const catalogItems = catalog ?? []

  const stats = useMemo(() => ({
    exams: rows.filter((r) => r.type === "exam").length,
    assignments: rows.filter((r) => r.type === "assignment").length,
    quizzes: rows.filter((r) => r.type === "quiz").length,
  }), [rows])

  const tabs: { key: ResultType; label: string }[] = [
    { key: "all", label: isAr ? "الكل" : "All" },
    { key: "exam", label: isAr ? "الامتحانات" : "Exams" },
    { key: "assignment", label: isAr ? "الواجبات" : "Assignments" },
    { key: "quiz", label: isAr ? "الاختبارات" : "Quizzes" },
  ]

  const toggleExpand = (rowKey: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(rowKey)) next.delete(rowKey)
      else next.add(rowKey)
      return next
    })
  }

  const openDetailFilter = (rowKey: string, filter: "all" | "correct" | "wrong") => {
    setDetailFilterByRow((prev) => ({ ...prev, [rowKey]: filter }))
    setExpandedIds((prev) => new Set(prev).add(rowKey))
  }

  const openAnalysisForRow = (row: AssessmentResultRow) => {
    if (!row.referenceType || !row.referenceId) return
    setSelectedAssessment({
      referenceType: row.referenceType,
      referenceId: row.referenceId,
    })
    setPageView("analysis")
  }

  const colSpan = mathapex ? 13 : 12

  const kindLabel = (kind: string) => {
    if (kind === "exam") return isAr ? "امتحان" : "Exam"
    if (kind === "assignment") return isAr ? "واجب" : "Assignment"
    if (kind === "quiz") return isAr ? "اختبار" : "Quiz"
    return kind
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">
          {isAr ? "نتائج الطلاب" : "Student Results"}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "عرض نتائج الامتحانات والواجبات واختبارات الدروس وتحليل الأسئلة"
            : "View student results and per-question analysis for exams, assignments, and quizzes"}
        </p>
      </motion.div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPageView("results")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            pageView === "results"
              ? "bg-[#7C3AED] text-white shadow-md"
              : "bg-white text-[#64748B] border border-[#E2E8F0]/60 hover:border-[#7C3AED]/30"
          }`}
        >
          <User className="w-3.5 h-3.5" />
          {isAr ? "نتائج التسليم" : "Submissions"}
        </button>
        <button
          type="button"
          onClick={() => setPageView("analysis")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            pageView === "analysis"
              ? "bg-[#7C3AED] text-white shadow-md"
              : "bg-white text-[#64748B] border border-[#E2E8F0]/60 hover:border-[#7C3AED]/30"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          {isAr ? "تحليل الأسئلة" : "Question Analysis"}
        </button>
      </div>

      {pageView === "analysis" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(240px,320px)_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden"
          >
            <div className="border-b border-[#E2E8F0]/60 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0]/60 bg-[#F8FAFC] px-3 py-2">
                <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
                <input
                  type="text"
                  value={analysisSearch}
                  onChange={(e) => setAnalysisSearch(e.target.value)}
                  placeholder={isAr ? "بحث عن امتحان أو واجب..." : "Search assessment..."}
                  className="bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none flex-1"
                />
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {catalogLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
                </div>
              ) : catalogItems.length === 0 ? (
                <div className="py-10 text-center px-4">
                  <p className="text-sm text-[#64748B]">
                    {isAr ? "لا توجد تقييمات بعد" : "No assessments yet"}
                  </p>
                  <Button variant="outline" className="mt-3 rounded-xl" onClick={refetchCatalog}>
                    {isAr ? "إعادة المحاولة" : "Retry"}
                  </Button>
                </div>
              ) : (
                catalogItems.map((item) => {
                  const active =
                    selectedAssessment?.referenceId === item.referenceId &&
                    selectedAssessment?.referenceType === item.referenceType
                  return (
                    <button
                      key={`${item.referenceType}-${item.referenceId}`}
                      type="button"
                      onClick={() =>
                        setSelectedAssessment({
                          referenceType: item.referenceType,
                          referenceId: item.referenceId,
                        })
                      }
                      className={`w-full text-start border-b border-[#E2E8F0]/40 px-4 py-3 transition-colors ${
                        active ? "bg-[#7C3AED]/8" : "hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                          {kindLabel(item.kind)}
                        </span>
                        <span className="text-[10px] text-[#94A3B8]">
                          {item.attemptCount ?? 0} {isAr ? "محاولة" : "attempts"}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A] line-clamp-2">{item.title}</p>
                      {item.context ? (
                        <p className="text-xs text-[#94A3B8] mt-0.5 truncate">{item.context}</p>
                      ) : null}
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden"
          >
            {!selectedAssessment ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 px-6 text-center">
                <BarChart3 className="w-10 h-10 text-[#CBD5E1]" />
                <p className="text-sm text-[#64748B]">
                  {isAr
                    ? "اختر امتحاناً أو واجباً أو اختباراً لعرض تحليل كل سؤال"
                    : "Select an exam, assignment, or quiz to see per-question analysis"}
                </p>
              </div>
            ) : analysisLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
                <p className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</p>
              </div>
            ) : !analysis ? (
              <div className="py-16 text-center">
                <p className="text-sm text-[#64748B]">
                  {isAr ? "تعذر تحميل التحليل" : "Could not load analysis"}
                </p>
                <Button variant="outline" className="mt-4 rounded-xl" onClick={refetchAnalysis}>
                  {isAr ? "إعادة المحاولة" : "Retry"}
                </Button>
              </div>
            ) : (
              <div>
                <div className="border-b border-[#E2E8F0]/60 px-5 py-4">
                  <h2 className="text-lg font-bold text-[#0F172A]">{analysis.title}</h2>
                  {analysis.context ? (
                    <p className="text-xs text-[#94A3B8] mt-1">{analysis.context}</p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                      {isAr ? "الطلاب" : "Students"}: {analysis.studentCount}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                      {isAr ? "الأسئلة" : "Questions"}: {analysis.questionCount}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-[#E2E8F0]/40">
                  {(analysis.questions || []).length === 0 ? (
                    <p className="px-5 py-10 text-center text-sm text-[#64748B]">
                      {isAr ? "لا توجد أسئلة لهذا التقييم" : "No questions for this assessment"}
                    </p>
                  ) : (
                    analysis.questions.map((q) => {
                      const totalAns = q.correctCount + q.wrongCount + q.unansweredCount
                      const correctPct =
                        totalAns > 0 ? Math.round((q.correctCount / totalAns) * 100) : 0
                      return (
                        <div key={q.questionId} className="px-5 py-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-[#0F172A]">
                              {isAr ? `سؤال ${q.questionNumber}` : `Question ${q.questionNumber}`}
                              {q.questionText ? (
                                <span className="font-normal text-[#475569]"> — {q.questionText}</span>
                              ) : null}
                            </p>
                            <span className="shrink-0 rounded-md bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold text-[#64748B]">
                              {isAr ? "متوسط الوقت" : "Avg time"}:{" "}
                              {formatDurationSec(q.avgTimeSpentSec, isAr)}
                            </span>
                          </div>
                          {q.correctAnswer ? (
                            <p className="mt-1 text-xs text-[#64748B]">
                              <span className="text-[#94A3B8]">{isAr ? "الإجابة الصحيحة: " : "Correct: "}</span>
                              {q.correctAnswer}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                              <CheckCircle className="w-3.5 h-3.5" />
                              {isAr ? "صح" : "Correct"}: {q.correctCount}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                              <XCircle className="w-3.5 h-3.5" />
                              {isAr ? "غلط" : "Wrong"}: {q.wrongCount}
                            </span>
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                              {isAr ? "بدون إجابة" : "Unanswered"}: {q.unansweredCount}
                            </span>
                            <span className="rounded-lg bg-[#7C3AED]/10 px-2.5 py-1 text-xs font-bold text-[#7C3AED]">
                              {correctPct}% {isAr ? "نجاح" : "success"}
                            </span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${correctPct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      ) : (
        <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#7C3AED] mb-3">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-[#0F172A]">{stats.exams}</p>
          <p className="text-xs text-[#94A3B8] mt-0.5">{isAr ? "امتحانات (هذه الصفحة)" : "Exams (this page)"}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 mb-3">
            <ClipboardList className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-[#0F172A]">{stats.assignments}</p>
          <p className="text-xs text-[#94A3B8] mt-0.5">{isAr ? "واجبات (هذه الصفحة)" : "Assignments (this page)"}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 mb-3">
            <HelpCircle className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-[#0F172A]">{stats.quizzes}</p>
          <p className="text-xs text-[#94A3B8] mt-0.5">{isAr ? "اختبارات (هذه الصفحة)" : "Quizzes (this page)"}</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col lg:flex-row gap-3"
      >
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setTypeFilter(tab.key)
                setPage(1)
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                typeFilter === tab.key
                  ? "bg-[#7C3AED] text-white shadow-md"
                  : "bg-white text-[#64748B] border border-[#E2E8F0]/60 hover:border-[#7C3AED]/30"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 border border-[#E2E8F0]/60 flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={isAr ? "بحث بالطالب أو العنوان..." : "Search student or title..."}
            className="bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none flex-1"
          />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm overflow-hidden"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
            <p className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center">
            <User className="w-10 h-10 text-[#CBD5E1] mx-auto mb-3" />
            <p className="text-sm text-[#64748B]">
              {isAr ? "لا توجد نتائج بعد" : "No results yet"}
            </p>
            <Button variant="outline" className="mt-4 rounded-xl" onClick={refetch}>
              {isAr ? "إعادة المحاولة" : "Retry"}
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                <tr>
                  {mathapex ? <th className="p-4 w-10" /> : null}
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الطالب" : "Student"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "النوع" : "Type"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "العنوان" : "Title"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B] hidden xl:table-cell">{isAr ? "السياق" : "Context"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الأسئلة" : "Questions"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "صح / غلط" : "Correct / Wrong"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "النسبة" : "%"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الدرجة" : "Score"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B] hidden lg:table-cell">{isAr ? "البداية" : "Started"}</th>
                  <th className="text-start p-4 font-semibold text-[#64748B] hidden lg:table-cell">{isAr ? "النهاية" : "Ended"}</th>
                  <th className="p-4" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const Icon = typeIcon(row.type)
                  const href = detailHref(role, row)
                  const pct = rowPercentage(row)
                  const answered = row.answeredCount
                  const totalQ = row.maxScore
                  const questionsLabel =
                    answered != null && totalQ != null
                      ? `${answered} / ${totalQ}`
                      : answered != null
                        ? String(answered)
                        : totalQ != null && (row.type === "quiz" || row.type === "exam")
                          ? `— / ${totalQ}`
                          : "—"
                  const correctWrong =
                    row.correctCount != null || row.wrongCount != null
                      ? `${row.correctCount ?? 0} / ${row.wrongCount ?? 0}`
                      : "—"
                  const rowKey = `${row.type}-${row.id}`
                  const expanded = expandedIds.has(rowKey)
                  const hasAnswerDetail = Array.isArray(row.answerDetail) && row.answerDetail.length > 0
                  const canExpand =
                    mathapex &&
                    (hasAnswerDetail ||
                      row.startedAt != null ||
                      row.endedAt != null ||
                      row.timeTaken != null ||
                      row.correctCount != null ||
                      row.wrongCount != null)
                  return (
                    <Fragment key={rowKey}>
                      <tr
                        className={`border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC] ${canExpand ? "cursor-pointer" : ""}`}
                        onClick={() => {
                          if (canExpand) toggleExpand(rowKey)
                        }}
                      >
                        {mathapex ? (
                          <td className="p-4 text-[#94A3B8]">
                            {canExpand ? (
                              expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                            ) : null}
                          </td>
                        ) : null}
                        <td className="p-4">
                          <button
                            type="button"
                            className={`text-start ${canExpand ? "hover:underline" : ""}`}
                            onClick={(e) => {
                              if (!canExpand) return
                              e.stopPropagation()
                              toggleExpand(rowKey)
                            }}
                          >
                            <p className="font-semibold text-[#0F172A]">{row.studentName}</p>
                            {row.studentEmail && (
                              <p className="text-xs text-[#94A3B8] mt-0.5">{row.studentEmail}</p>
                            )}
                          </button>
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1F5F9] px-2 py-1 text-[10px] font-bold text-[#475569]">
                            <Icon className="w-3 h-3" />
                            {typeLabel(row.type, isAr)}
                          </span>
                        </td>
                        <td className="p-4 max-w-[180px]">
                          <p className="font-medium text-[#0F172A] truncate">{row.title || "—"}</p>
                        </td>
                        <td className="p-4 hidden xl:table-cell text-[#64748B]">{row.context || "—"}</td>
                        <td className="p-4 font-semibold text-[#0F172A] whitespace-nowrap">{questionsLabel}</td>
                        <td className="p-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {row.correctCount != null || row.wrongCount != null ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                              <button
                                type="button"
                                className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700 hover:bg-emerald-100"
                                title={isAr ? "عرض الإجابات الصحيحة" : "Show correct answers"}
                                onClick={() => openDetailFilter(rowKey, "correct")}
                              >
                                {row.correctCount ?? 0}
                              </button>
                              <span className="text-[#94A3B8]">/</span>
                              <button
                                type="button"
                                className="rounded-md bg-red-50 px-1.5 py-0.5 text-red-600 hover:bg-red-100"
                                title={isAr ? "عرض الإجابات الخاطئة" : "Show wrong answers"}
                                onClick={() => openDetailFilter(rowKey, "wrong")}
                              >
                                {row.wrongCount ?? 0}
                              </button>
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">{correctWrong}</span>
                          )}
                        </td>
                        <td className="p-4 font-semibold text-[#0F172A] whitespace-nowrap">
                          {pct != null ? `${Math.round(pct * 100) / 100}%` : "—"}
                        </td>
                        <td className="p-4 font-semibold text-[#0F172A] whitespace-nowrap">
                          {row.score != null
                            ? row.maxScore != null
                              ? `${row.score} / ${row.maxScore}`
                              : `${row.score}%`
                            : "—"}
                        </td>
                        <td className="p-4">{statusBadge(row, isAr)}</td>
                        <td className="p-4 hidden lg:table-cell text-xs text-[#64748B] whitespace-nowrap">
                          {formatDateTime(row.startedAt, isAr)}
                        </td>
                        <td className="p-4 hidden lg:table-cell text-xs text-[#64748B] whitespace-nowrap">
                          {formatDateTime(row.endedAt || row.submittedAt, isAr)}
                        </td>
                        <td className="p-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-col items-end gap-1">
                            {row.referenceType && row.referenceId ? (
                              <button
                                type="button"
                                onClick={() => openAnalysisForRow(row)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                                {isAr ? "تحليل" : "Analyze"}
                              </button>
                            ) : null}
                          {href ? (
                            <Link
                              href={href}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              {isAr ? "التفاصيل" : "Details"}
                            </Link>
                          ) : null}
                          </div>
                        </td>
                      </tr>
                      {expanded && canExpand ? (
                        <tr className="bg-[#F8FAFC]/80">
                          <td colSpan={colSpan} className="px-6 py-4">
                            {(() => {
                              const filter = detailFilterByRow[rowKey] || "all"
                              const details = row.answerDetail || []
                              const filtered =
                                filter === "correct"
                                  ? details.filter((d) => d.correct === true)
                                  : filter === "wrong"
                                    ? details.filter((d) => d.correct === false)
                                    : details
                              return (
                                <>
                                  <div className="mb-3 flex flex-wrap gap-3 text-xs font-semibold">
                                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                                      {isAr ? "البداية" : "Start"}: {formatDateTime(row.startedAt, isAr)}
                                    </span>
                                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                                      {isAr ? "النهاية" : "End"}:{" "}
                                      {formatDateTime(row.endedAt || row.submittedAt, isAr)}
                                    </span>
                                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                                      {isAr ? "المدة" : "Duration"}: {formatDurationSec(row.timeTaken, isAr)}
                                    </span>
                                    <button
                                      type="button"
                                      className={`rounded-lg px-2.5 py-1 ${
                                        filter === "correct"
                                          ? "bg-emerald-600 text-white"
                                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                      }`}
                                      onClick={() =>
                                        setDetailFilterByRow((prev) => ({
                                          ...prev,
                                          [rowKey]: filter === "correct" ? "all" : "correct",
                                        }))
                                      }
                                    >
                                      {isAr ? "صحيح" : "Correct"}: {row.correctCount ?? 0}
                                    </button>
                                    <button
                                      type="button"
                                      className={`rounded-lg px-2.5 py-1 ${
                                        filter === "wrong"
                                          ? "bg-red-600 text-white"
                                          : "bg-red-50 text-red-600 hover:bg-red-100"
                                      }`}
                                      onClick={() =>
                                        setDetailFilterByRow((prev) => ({
                                          ...prev,
                                          [rowKey]: filter === "wrong" ? "all" : "wrong",
                                        }))
                                      }
                                    >
                                      {isAr ? "خطأ" : "Wrong"}: {row.wrongCount ?? 0}
                                    </button>
                                    {filter !== "all" ? (
                                      <button
                                        type="button"
                                        className="rounded-lg bg-slate-200 px-2.5 py-1 text-slate-700 hover:bg-slate-300"
                                        onClick={() =>
                                          setDetailFilterByRow((prev) => ({ ...prev, [rowKey]: "all" }))
                                        }
                                      >
                                        {isAr ? "عرض الكل" : "Show all"}
                                      </button>
                                    ) : null}
                                  </div>
                                  {hasAnswerDetail ? (
                                    filtered.length > 0 ? (
                                      <div className="space-y-2">
                                        {filtered.map((d, idx) => (
                                          <div
                                            key={`${d.questionId}-${idx}`}
                                            className={`rounded-xl border px-3 py-2.5 ${
                                              d.correct
                                                ? "border-emerald-200 bg-emerald-50/50"
                                                : d.correct === false
                                                  ? "border-red-200 bg-red-50/40"
                                                  : "border-[#E2E8F0] bg-white"
                                            }`}
                                          >
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                              <p className="text-xs font-semibold text-[#0F172A]">
                                                {isAr ? `سؤال ${idx + 1}` : `Question ${idx + 1}`}
                                                {d.questionText ? (
                                                  <span className="font-normal text-[#475569]">
                                                    {" "}
                                                    — {d.questionText}
                                                  </span>
                                                ) : null}
                                              </p>
                                              <span className="shrink-0 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold text-[#64748B]">
                                                  {isAr ? "الوقت" : "Time"}:{" "}
                                                  {formatDurationSec(d.timeSpentSec, isAr)}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 grid gap-1 text-xs sm:grid-cols-2">
                                              <p>
                                                <span className="text-[#94A3B8]">
                                                  {isAr ? "إجابة الطالب: " : "Student: "}
                                                </span>
                                                <span className="font-medium text-[#0F172A]">
                                                  {d.studentAnswer ?? "—"}
                                                </span>
                                              </p>
                                              <p>
                                                <span className="text-[#94A3B8]">
                                                  {isAr ? "الإجابة الصحيحة: " : "Correct: "}
                                                </span>
                                                <span className="font-medium text-[#0F172A]">
                                                  {d.correctAnswer ?? "—"}
                                                </span>
                                              </p>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-xs text-[#94A3B8]">
                                        {filter === "correct"
                                          ? isAr
                                            ? "لا توجد إجابات صحيحة في التفاصيل."
                                            : "No correct answers in the detail list."
                                          : isAr
                                            ? "لا توجد إجابات خاطئة في التفاصيل."
                                            : "No wrong answers in the detail list."}
                                      </p>
                                    )
                                  ) : (
                                    <p className="text-xs text-[#94A3B8]">
                                      {isAr
                                        ? "تفاصيل الأسئلة غير متاحة لهذه المحاولة. المحاولات الجديدة ستظهر الإجابات بعد التسليم."
                                        : "Per-question details are not available for this attempt. New attempts will include answers after submit."}
                                    </p>
                                  )}
                                </>
                              )
                            })()}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-[#E2E8F0]/60 px-4 py-3">
            <p className="text-xs text-[#94A3B8]">
              {isAr ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {isAr ? "السابق" : "Previous"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {isAr ? "التالي" : "Next"}
              </Button>
            </div>
          </div>
        )}
      </motion.div>
        </>
      )}
    </div>
  )
}
