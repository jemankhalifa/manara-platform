"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import {
  ChevronDown,
  FileText,
  Video,
  CalendarCheck,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Download,
  User,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

type ReportTab = "exams" | "videos" | "attendance" | "homework"

type ExamRow = {
  id: string
  type: string
  title: string
  titleEn?: string
  context: string
  score: number | null
  maxScore: number
  passed: boolean | null
  submittedAt: string
}

type VideoRow = {
  id: string
  title: string
  titleEn?: string
  course: string
  chapter: string
  watched: boolean
  completed: boolean
  watchTime: number
  completedAt: string | null
}

type AttendanceRecord = {
  id: string
  date: string
  status: string
  className: string
}

type HomeworkRow = {
  id: string
  type: string
  title: string
  titleEn?: string
  context: string
  dueDate: string | null
  totalPoints: number
  submitted: boolean
  submittedAt: string | null
  grade: number | null
}

type FullReport = {
  child?: { id: string; name?: string; email?: string }
  summary?: {
    examsCount: number
    examsPassed: number
    avgExamScore: number | null
    videosTotal: number
    videosWatched: number
    attendanceRate: number
    homeworkTotal: number
    homeworkDone: number
  }
  exams?: ExamRow[]
  videos?: VideoRow[]
  attendance?: {
    summary: { total: number; present: number; late: number; absent: number; rate: number }
    records: AttendanceRecord[]
  }
  homework?: HomeworkRow[]
}

function formatDate(value: string | null | undefined, isAr: boolean) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString(isAr ? "ar-SA" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function attendanceLabel(status: string, isAr: boolean) {
  if (status === "present") return isAr ? "حاضر" : "Present"
  if (status === "absent") return isAr ? "غائب" : "Absent"
  if (status === "late") return isAr ? "متأخر" : "Late"
  return status
}

function attendanceBadgeClass(status: string) {
  if (status === "present") return "bg-emerald-50 text-emerald-700"
  if (status === "late") return "bg-amber-50 text-amber-700"
  return "bg-red-50 text-red-600"
}

export default function ParentReportsPage() {
  useParentFeatureGuard("parent_reports")
  const { locale } = useI18n()
  const { showToast } = useStore()
  const isAr = locale === "ar"
  const [selectedChild, setSelectedChild] = useState(0)
  const [tab, setTab] = useState<ReportTab>("exams")
  const [exporting, setExporting] = useState(false)

  const { data: childrenData } = useApi(() => api.getParentChildren())
  const children = useMemo(() => {
    if (!Array.isArray(childrenData)) return []
    return childrenData.map((c: { id: string; name?: unknown }) => ({
      id: c.id,
      name: typeof c.name === "string" ? c.name : "Child",
    }))
  }, [childrenData])

  const childId = children[Math.min(selectedChild, Math.max(children.length - 1, 0))]?.id

  const { data: reportRaw, loading } = useApi(
    () => (childId ? api.getChildFullReport(childId) : Promise.resolve({ success: false })),
    { deps: [childId], immediate: !!childId }
  )

  const report = (reportRaw && typeof reportRaw === "object" ? reportRaw : null) as FullReport | null
  const summary = report?.summary
  const exams = report?.exams ?? []
  const videos = report?.videos ?? []
  const attendanceRecords = report?.attendance?.records ?? []
  const attendanceSummary = report?.attendance?.summary
  const homework = report?.homework ?? []

  const tabs: { key: ReportTab; label: string; icon: typeof FileText; count: number }[] = [
    {
      key: "exams",
      label: isAr ? "الامتحانات" : "Exams",
      icon: FileText,
      count: exams.length,
    },
    {
      key: "videos",
      label: isAr ? "الفيديوهات" : "Videos",
      icon: Video,
      count: videos.length,
    },
    {
      key: "attendance",
      label: isAr ? "الحضور" : "Attendance",
      icon: CalendarCheck,
      count: attendanceRecords.length,
    },
    {
      key: "homework",
      label: isAr ? "الواجبات" : "Homework",
      icon: ClipboardList,
      count: homework.length,
    },
  ]

  const handleExport = async () => {
    if (!childId) return
    setExporting(true)
    try {
      const res = await api.exportParentChildReport(childId, "summary")
      if (res.success) showToast(isAr ? "تم تحميل التقرير" : "Report downloaded", "success")
      else showToast(res.message || (isAr ? "فشل التصدير" : "Export failed"), "error")
    } catch {
      showToast(isAr ? "فشل التصدير" : "Export failed", "error")
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "تقارير الأبناء" : "Children Reports"}</h2>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr
              ? "نتائج الامتحانات، مشاهدة الفيديوهات، الحضور، والواجبات"
              : "Exam results, video watching, attendance, and homework"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {children.length > 0 && (
            <div className="relative min-w-[180px]">
              <select
                value={selectedChild}
                onChange={(e) => setSelectedChild(Number(e.target.value))}
                className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-xl px-4 pe-10 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#EC4899]/20"
              >
                {children.map((c, i) => (
                  <option key={c.id} value={i}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] pointer-events-none" />
            </div>
          )}
          <Button
            variant="outline"
            className="rounded-xl gap-2"
            disabled={!childId || exporting}
            onClick={handleExport}
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isAr ? "تصدير CSV" : "Export CSV"}
          </Button>
        </div>
      </motion.div>

      {!childId ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <User className="w-10 h-10 text-[#CBD5E1] mx-auto mb-3" />
          <p className="text-sm text-[#64748B]">
            {isAr ? "لا يوجد أبناء مرتبطون بعد" : "No linked children yet"}
          </p>
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#EC4899]" />
          <p className="text-sm text-[#64748B]">{isAr ? "جاري التحميل..." : "Loading..."}</p>
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-4">
              <p className="text-xs text-[#94A3B8] mb-1">{isAr ? "متوسط الامتحانات" : "Avg exam score"}</p>
              <p className="text-2xl font-bold text-[#0F172A]">
                {summary?.avgExamScore != null ? `${summary.avgExamScore}%` : "—"}
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">
                {summary?.examsPassed ?? 0}/{summary?.examsCount ?? 0} {isAr ? "ناجح" : "passed"}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-4">
              <p className="text-xs text-[#94A3B8] mb-1">{isAr ? "الفيديوهات" : "Videos watched"}</p>
              <p className="text-2xl font-bold text-[#0F172A]">
                {summary?.videosWatched ?? 0}/{summary?.videosTotal ?? 0}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-4">
              <p className="text-xs text-[#94A3B8] mb-1">{isAr ? "نسبة الحضور" : "Attendance"}</p>
              <p className="text-2xl font-bold text-[#0F172A]">{summary?.attendanceRate ?? 0}%</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-4">
              <p className="text-xs text-[#94A3B8] mb-1">{isAr ? "الواجبات المسلّمة" : "Homework done"}</p>
              <p className="text-2xl font-bold text-[#0F172A]">
                {summary?.homeworkDone ?? 0}/{summary?.homeworkTotal ?? 0}
              </p>
            </div>
          </motion.div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const Icon = t.icon
              const active = tab === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#EC4899] text-white shadow-md"
                      : "bg-white text-[#64748B] border border-[#E2E8F0]/60 hover:border-[#EC4899]/30"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20" : "bg-[#F1F5F9]"}`}>
                    {t.count}
                  </span>
                </button>
              )
            })}
          </div>

          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden"
          >
            {tab === "exams" && (
              exams.length === 0 ? (
                <EmptyState isAr={isAr} messageAr="لا توجد نتائج امتحانات" messageEn="No exam results yet" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                      <tr>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الامتحان" : "Exam"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden md:table-cell">{isAr ? "السياق" : "Context"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الدرجة" : "Score"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden lg:table-cell">{isAr ? "التاريخ" : "Date"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exams.map((row) => (
                        <tr key={row.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                          <td className="p-4 font-medium text-[#0F172A]">{isAr ? row.title : row.titleEn || row.title}</td>
                          <td className="p-4 hidden md:table-cell text-[#64748B]">{row.context || "—"}</td>
                          <td className="p-4 font-semibold text-[#0F172A]">
                            {row.score != null ? `${row.score}${row.maxScore === 100 ? "%" : ` / ${row.maxScore}`}` : "—"}
                          </td>
                          <td className="p-4">
                            {row.passed == null ? (
                              <span className="text-xs text-[#94A3B8]">—</span>
                            ) : row.passed ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" />
                                {isAr ? "ناجح" : "Passed"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                                <XCircle className="w-3 h-3" />
                                {isAr ? "راسب" : "Failed"}
                              </span>
                            )}
                          </td>
                          <td className="p-4 hidden lg:table-cell text-xs text-[#94A3B8]">{formatDate(row.submittedAt, isAr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === "videos" && (
              videos.length === 0 ? (
                <EmptyState isAr={isAr} messageAr="لا توجد فيديوهات في الدورات المسجّلة" messageEn="No videos in enrolled courses" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                      <tr>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الفيديو" : "Video"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden md:table-cell">{isAr ? "الدورة" : "Course"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden lg:table-cell">{isAr ? "تاريخ الإكمال" : "Completed"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {videos.map((row) => (
                        <tr key={row.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                          <td className="p-4">
                            <p className="font-medium text-[#0F172A]">{isAr ? row.title : row.titleEn || row.title}</p>
                            {row.chapter && <p className="text-xs text-[#94A3B8] mt-0.5">{row.chapter}</p>}
                          </td>
                          <td className="p-4 hidden md:table-cell text-[#64748B]">{row.course || "—"}</td>
                          <td className="p-4">
                            {row.completed ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" />
                                {isAr ? "أُكمل" : "Completed"}
                              </span>
                            ) : row.watched ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">
                                <Clock className="w-3 h-3" />
                                {isAr ? "شاهَد جزئياً" : "Partially watched"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                                <XCircle className="w-3 h-3" />
                                {isAr ? "لم يشاهد" : "Not watched"}
                              </span>
                            )}
                          </td>
                          <td className="p-4 hidden lg:table-cell text-xs text-[#94A3B8]">{formatDate(row.completedAt, isAr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {tab === "attendance" && (
              <>
                {attendanceSummary && attendanceSummary.total > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-b border-[#E2E8F0]/60 bg-[#F8FAFC]">
                    <MiniStat label={isAr ? "الحضور" : "Present"} value={attendanceSummary.present} />
                    <MiniStat label={isAr ? "التأخر" : "Late"} value={attendanceSummary.late} />
                    <MiniStat label={isAr ? "الغياب" : "Absent"} value={attendanceSummary.absent} />
                    <MiniStat label={isAr ? "النسبة" : "Rate"} value={`${attendanceSummary.rate}%`} />
                  </div>
                )}
                {attendanceRecords.length === 0 ? (
                  <EmptyState isAr={isAr} messageAr="لا توجد سجلات حضور" messageEn="No attendance records yet" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                        <tr>
                          <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "التاريخ" : "Date"}</th>
                          <th className="text-start p-4 font-semibold text-[#64748B] hidden md:table-cell">{isAr ? "الفصل" : "Class"}</th>
                          <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceRecords.map((row) => (
                          <tr key={row.id} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                            <td className="p-4 font-medium text-[#0F172A]">{formatDate(row.date, isAr)}</td>
                            <td className="p-4 hidden md:table-cell text-[#64748B]">{row.className || "—"}</td>
                            <td className="p-4">
                              <Badge variant="secondary" className={`text-[10px] border-0 ${attendanceBadgeClass(row.status)}`}>
                                {attendanceLabel(row.status, isAr)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {tab === "homework" && (
              homework.length === 0 ? (
                <EmptyState isAr={isAr} messageAr="لا توجد واجبات" messageEn="No homework assigned yet" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                      <tr>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الواجب" : "Homework"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden md:table-cell">{isAr ? "السياق" : "Context"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B]">{isAr ? "الدرجة" : "Grade"}</th>
                        <th className="text-start p-4 font-semibold text-[#64748B] hidden lg:table-cell">{isAr ? "التسليم" : "Due / Submitted"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {homework.map((row) => (
                        <tr key={`${row.type}-${row.id}`} className="border-t border-[#E2E8F0]/40 hover:bg-[#F8FAFC]">
                          <td className="p-4 font-medium text-[#0F172A]">{isAr ? row.title : row.titleEn || row.title}</td>
                          <td className="p-4 hidden md:table-cell text-[#64748B]">{row.context || "—"}</td>
                          <td className="p-4">
                            {row.submitted ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" />
                                {isAr ? "سلّم" : "Submitted"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                                <XCircle className="w-3 h-3" />
                                {isAr ? "لم يسلّم" : "Not submitted"}
                              </span>
                            )}
                          </td>
                          <td className="p-4 font-semibold text-[#0F172A]">
                            {row.grade != null ? `${row.grade}/${row.totalPoints}` : "—"}
                          </td>
                          <td className="p-4 hidden lg:table-cell text-xs text-[#94A3B8]">
                            {row.submitted
                              ? formatDate(row.submittedAt, isAr)
                              : row.dueDate
                                ? `${isAr ? "موعد: " : "Due: "}${formatDate(row.dueDate, isAr)}`
                                : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </motion.div>
        </>
      )}
    </div>
  )
}

function EmptyState({
  isAr,
  messageAr,
  messageEn,
}: {
  isAr: boolean
  messageAr: string
  messageEn: string
}) {
  return (
    <div className="py-14 text-center">
      <p className="text-sm text-[#64748B]">{isAr ? messageAr : messageEn}</p>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-[11px] text-[#94A3B8]">{label}</p>
      <p className="text-lg font-bold text-[#0F172A]">{value}</p>
    </div>
  )
}
