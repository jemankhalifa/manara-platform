"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import {
  Loader2,
  BookOpen,
  Video,
  FileText,
  ClipboardList,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Printer,
  GraduationCap,
  Percent,
  Plus,
} from "lucide-react"
import Image from "next/image"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { resolveImageUrl } from "@/lib/utils"
import { StudentErrorsView } from "@/components/students/student-errors-view"

type Lesson = {
  id: string
  title: string
  titleAr: string | null
  type: string
  duration: number
  chapterTitle: string
  chapterTitleAr: string | null
  watched: boolean
  watchTime: number
  completedAt: string | null
}

type Course = {
  courseId: string
  title: string
  titleAr: string | null
  status: string
  progress: number
  videosWatched: number
  videosTotal: number
  lessons: Lesson[]
}

type Homework = {
  id: string
  title: string
  titleAr: string | null
  course: string
  courseAr: string | null
  totalPoints: number | null
  dueDate: string | null
  submitted: boolean
  graded: boolean
  grade: number | null
  submittedAt: string | null
}

type ExamItem = {
  id: string
  title: string
  titleAr: string | null
  type: string
  course: string
  courseAr: string | null
  passingScore?: number
  entered: boolean
  score: number | null
  passed: boolean | null
  attempts: number
  takenAt: string | null
}

type Quiz = {
  id: string
  lesson: string
  course: string
  score: number
  isCorrect: boolean
  takenAt: string | null
}

type Attendance = {
  id: string
  courseId: string | null
  course: string | null
  courseAr: string | null
  lessonId: string | null
  lesson: string | null
  lessonAr: string | null
  date: string
  status: string
  notes: string | null
}

type Report = {
  student: {
    id: string
    name: string
    email: string
    avatar: string | null
    phone: string | null
    grade: string | null
    school: string | null
    joinedAt: string | null
  }
  summary: {
    coursesCount: number
    avgProgress: number
    videosWatched: number
    videosTotal: number
    assignmentsSubmitted: number
    assignmentsGraded: number
    assignmentsTotal: number
    examsEntered: number
    examsPassed: number
    examsTotal: number
    quizzesTaken: number
    attendancePresent: number
    attendanceAbsent: number
    attendanceLate: number
    attendanceExcused: number
    attendanceTotal: number
  }
  courses: Course[]
  homework: Homework[]
  exams: ExamItem[]
  quizzes: Quiz[]
  attendance: Attendance[]
}

const STATUS_META: Record<string, { ar: string; en: string; color: string; print: string }> = {
  present: { ar: "حاضر", en: "Present", color: "bg-emerald-100 text-emerald-700", print: "#059669" },
  absent: { ar: "غائب", en: "Absent", color: "bg-red-100 text-red-700", print: "#DC2626" },
  late: { ar: "متأخر", en: "Late", color: "bg-amber-100 text-amber-700", print: "#D97706" },
  excused: { ar: "بعذر", en: "Excused", color: "bg-sky-100 text-sky-700", print: "#0284C7" },
}

function fmtDate(d: string | null, isAr: boolean) {
  if (!d) return "—"
  try {
    return new Date(d).toLocaleDateString(isAr ? "ar-EG" : "en-US", { year: "numeric", month: "short", day: "numeric" })
  } catch {
    return "—"
  }
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-5 ${className}`}>{children}</div>
  )
}

function SectionTitle({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-bold text-[#0F172A] mb-4 flex items-center gap-2">
      <Icon className="w-5 h-5 text-primary" />
      {children}
    </h2>
  )
}

export function StudentReportDetail({
  studentId,
  isAr,
  showHeader = false,
}: {
  studentId: string
  isAr: boolean
  showHeader?: boolean
}) {
  const { showToast } = useStore()
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // attendance form state
  const [attCourseId, setAttCourseId] = useState("")
  const [attLessonId, setAttLessonId] = useState("")
  const [attStatus, setAttStatus] = useState<"present" | "absent" | "late" | "excused">("present")
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [attNotes, setAttNotes] = useState("")
  const [savingAtt, setSavingAtt] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getStudentReport(studentId)
      const payload = (res as { data?: Report })?.data ?? (res as unknown as Report)
      if (payload && (payload as Report).student) {
        setReport(payload as Report)
      } else {
        setError((res as { message?: string })?.message || (isAr ? "تعذّر تحميل التقرير" : "Failed to load report"))
      }
    } catch {
      setError(isAr ? "تعذّر تحميل التقرير" : "Failed to load report")
    } finally {
      setLoading(false)
    }
  }, [studentId, isAr])

  useEffect(() => {
    load()
  }, [load])

  const courseName = (c: { title: string; titleAr: string | null }) => (isAr ? c.titleAr || c.title : c.title)
  const lessonName = (l: { title: string; titleAr: string | null }) => (isAr ? l.titleAr || l.title : l.title)

  const selectedCourse = useMemo(
    () => report?.courses.find((c) => c.courseId === attCourseId) || null,
    [report, attCourseId]
  )

  const handleSaveAttendance = async () => {
    if (!attLessonId) {
      showToast(isAr ? "اختر الدرس/الحصة" : "Select a lesson", "error")
      return
    }
    setSavingAtt(true)
    try {
      const res = await api.recordStudentAttendance(studentId, {
        lessonId: attLessonId,
        status: attStatus,
        date: attDate ? new Date(attDate).toISOString() : undefined,
        notes: attNotes.trim() || undefined,
      })
      if ((res as { success?: boolean }).success) {
        showToast(isAr ? "تم تسجيل الحضور" : "Attendance saved", "success")
        setAttNotes("")
        await load()
      } else {
        showToast((res as { message?: string }).message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSavingAtt(false)
    }
  }

  const handleDeleteAttendance = async (id: string) => {
    setDeletingId(id)
    try {
      const res = await api.deleteStudentAttendance(studentId, id)
      if ((res as { success?: boolean }).success) {
        showToast(isAr ? "تم الحذف" : "Deleted", "success")
        await load()
      } else {
        showToast((res as { message?: string }).message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const handlePrint = () => {
    if (!report) return
    const html = buildPrintHtml(report, isAr)
    const w = window.open("", "_blank", "width=900,height=650")
    if (!w) {
      showToast(isAr ? "فضلاً اسمح بالنوافذ المنبثقة للطباعة" : "Please allow popups to print", "error")
      return
    }
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => {
      w.print()
    }, 400)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
      </div>
    )
  }

  if (error || !report) {
    return (
      <Card>
        <p className="text-sm text-[#94A3B8] text-center py-6">{error || (isAr ? "لا توجد بيانات" : "No data")}</p>
      </Card>
    )
  }

  const s = report.summary
  const stats = [
    { label: isAr ? "الدورات" : "Courses", value: s.coursesCount, icon: BookOpen, color: "text-primary" },
    { label: isAr ? "متوسط التقدم" : "Avg progress", value: `${s.avgProgress}%`, icon: Percent, color: "text-[#0F172A]" },
    { label: isAr ? "الفيديوهات المشاهدة" : "Videos watched", value: `${s.videosWatched}/${s.videosTotal}`, icon: Video, color: "text-cyan-600" },
    { label: isAr ? "الواجبات المحلولة" : "Homework solved", value: `${s.assignmentsSubmitted}/${s.assignmentsTotal}`, icon: FileText, color: "text-violet-600" },
    { label: isAr ? "الامتحانات التي دخلها" : "Exams entered", value: `${s.examsEntered}/${s.examsTotal}`, icon: ClipboardList, color: "text-amber-600" },
    { label: isAr ? "الحضور / الغياب" : "Present / Absent", value: `${s.attendancePresent} / ${s.attendanceAbsent}`, icon: CalendarCheck, color: "text-emerald-600" },
  ]

  return (
    <div className="space-y-6">
      {/* Optional student header (used on teacher / instructor detail pages) */}
      {showHeader && (
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-[#F1F5F9] shrink-0">
              <Image
                src={resolveImageUrl(report.student.avatar || undefined, "/user-avatar.png")}
                alt={report.student.name}
                fill
                className="object-cover"
                sizes="64px"
                unoptimized
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-[#0F172A] truncate">{report.student.name}</h1>
              <p className="text-sm text-[#64748B] truncate">{report.student.email}</p>
              {report.student.grade ? (
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  {isAr ? "الصف" : "Grade"}: {report.student.grade}
                  {report.student.school ? ` · ${report.student.school}` : ""}
                </p>
              ) : null}
            </div>
          </div>
        </Card>
      )}

      {/* Export bar */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">
          {isAr ? "تقرير الطالب الكامل" : "Full student report"}
        </p>
        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-xl bg-primary text-white px-4 py-2.5 text-sm font-bold shadow-sm hover:bg-primary/90 transition-all"
        >
          <Printer className="w-4 h-4" />
          {isAr ? "تصدير PDF / طباعة" : "Export PDF / Print"}
        </button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((st) => (
          <Card key={st.label} className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <st.icon className={`w-4 h-4 ${st.color}`} />
            </div>
            <p className={`text-xl font-bold ${st.color}`}>{st.value}</p>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">{st.label}</p>
          </Card>
        ))}
      </div>

      {/* MathApex: View — failed exams / homework with scores */}
      <StudentErrorsView studentId={studentId} isAr={isAr} />

      {/* Videos per course */}
      <Card>
        <SectionTitle icon={Video}>{isAr ? "الفيديوهات والدروس" : "Videos & Lessons"}</SectionTitle>
        {report.courses.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{isAr ? "لا توجد دورات" : "No courses"}</p>
        ) : (
          <div className="space-y-4">
            {report.courses.map((c) => (
              <div key={c.courseId} className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] px-4 py-3">
                  <p className="font-semibold text-[#0F172A]">{courseName(c)}</p>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-cyan-700 font-semibold">
                      <Video className="w-3.5 h-3.5" />
                      {c.videosWatched}/{c.videosTotal} {isAr ? "فيديو" : "videos"}
                    </span>
                    <span className="text-[#64748B]">{Math.round(c.progress)}% {isAr ? "تقدم" : "progress"}</span>
                  </div>
                </div>
                {c.lessons.length === 0 ? (
                  <p className="text-xs text-[#94A3B8] px-4 py-3">{isAr ? "لا توجد دروس" : "No lessons"}</p>
                ) : (
                  <ul className="divide-y divide-[#F1F5F9]">
                    {c.lessons.map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {l.watched ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[#CBD5E1] shrink-0" />
                          )}
                          <span className="text-sm text-[#0F172A] truncate">{lessonName(l)}</span>
                          <span className="text-[10px] text-[#94A3B8] shrink-0">{l.chapterTitle}</span>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg shrink-0 ${
                            l.watched ? "bg-emerald-100 text-emerald-700" : "bg-[#F1F5F9] text-[#94A3B8]"
                          }`}
                        >
                          {l.watched
                            ? isAr
                              ? "شاهده"
                              : "Watched"
                            : isAr
                              ? "لم يشاهد"
                              : "Not watched"}
                          {l.watchTime > 0
                            ? ` · ${Math.floor(l.watchTime / 60)}:${String(l.watchTime % 60).padStart(2, "0")}`
                            : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Homework */}
      <Card>
        <SectionTitle icon={FileText}>{isAr ? "الواجبات" : "Homework"}</SectionTitle>
        {report.homework.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{isAr ? "لا توجد واجبات" : "No homework"}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/60">
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الواجب" : "Homework"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدرجة" : "Grade"}</th>
                </tr>
              </thead>
              <tbody>
                {report.homework.map((h) => (
                  <tr key={h.id} className="border-b border-[#F1F5F9]">
                    <td className="px-3 py-2.5 text-[#0F172A]">{isAr ? h.titleAr || h.title : h.title}</td>
                    <td className="px-3 py-2.5 text-[#64748B]">{isAr ? h.courseAr || h.course : h.course}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                          h.submitted ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                        }`}
                      >
                        {h.submitted ? (isAr ? "حلّ الواجب" : "Solved") : (isAr ? "لم يحل" : "Not solved")}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#0F172A] font-medium">
                      {h.grade != null ? `${h.grade}${h.totalPoints ? ` / ${h.totalPoints}` : ""}` : h.submitted ? (isAr ? "بانتظار التقييم" : "Pending") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Exams */}
      <Card>
        <SectionTitle icon={ClipboardList}>{isAr ? "الامتحانات" : "Exams"}</SectionTitle>
        {report.exams.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{isAr ? "لا توجد امتحانات" : "No exams"}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/60">
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الامتحان" : "Exam"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "دخل الامتحان؟" : "Entered?"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدرجة" : "Score"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "النتيجة" : "Result"}</th>
                </tr>
              </thead>
              <tbody>
                {report.exams.map((e) => (
                  <tr key={`${e.type}-${e.id}`} className="border-b border-[#F1F5F9]">
                    <td className="px-3 py-2.5 text-[#0F172A]">{isAr ? e.titleAr || e.title : e.title}</td>
                    <td className="px-3 py-2.5 text-[#64748B]">{isAr ? e.courseAr || e.course : e.course}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                          e.entered ? "bg-emerald-100 text-emerald-700" : "bg-[#F1F5F9] text-[#94A3B8]"
                        }`}
                      >
                        {e.entered ? (isAr ? "دخل" : "Entered") : (isAr ? "لم يدخل" : "Not entered")}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#0F172A] font-medium">{e.score != null ? e.score : "—"}</td>
                    <td className="px-3 py-2.5">
                      {e.passed == null ? (
                        "—"
                      ) : (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                            e.passed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {e.passed ? (isAr ? "ناجح" : "Passed") : (isAr ? "راسب" : "Failed")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Quizzes (grades) */}
      <Card>
        <SectionTitle icon={GraduationCap}>
          {isAr ? "درجات الاختبارات القصيرة" : "Quiz grades"}
          {report.quizzes.length > 0 ? ` (${report.quizzes.length})` : ""}
        </SectionTitle>
        {report.quizzes.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{isAr ? "لا توجد محاولات كويز" : "No quiz attempts yet"}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/60">
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدرس" : "Lesson"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدرجة" : "Score"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "النتيجة" : "Result"}</th>
                </tr>
              </thead>
              <tbody>
                {report.quizzes.slice(0, 50).map((q) => (
                  <tr key={q.id} className="border-b border-[#F1F5F9]">
                    <td className="px-3 py-2.5 text-[#0F172A]">{q.lesson || "—"}</td>
                    <td className="px-3 py-2.5 text-[#64748B]">{q.course || "—"}</td>
                    <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                      {typeof q.score === "number" ? `${q.score}%` : q.score}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                          q.isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {q.isCorrect ? (isAr ? "ناجح" : "Passed") : (isAr ? "راسب" : "Failed")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Attendance */}
      <Card>
        <SectionTitle icon={CalendarCheck}>{isAr ? "الحضور والغياب (تسجيل يدوي)" : "Attendance (manual)"}</SectionTitle>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          {[
            { l: isAr ? "حاضر" : "Present", v: s.attendancePresent, c: "text-emerald-600" },
            { l: isAr ? "غائب" : "Absent", v: s.attendanceAbsent, c: "text-red-600" },
            { l: isAr ? "متأخر" : "Late", v: s.attendanceLate, c: "text-amber-600" },
            { l: isAr ? "بعذر" : "Excused", v: s.attendanceExcused, c: "text-sky-600" },
          ].map((x) => (
            <div key={x.l} className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]/60 p-3 text-center">
              <p className={`text-xl font-bold ${x.c}`}>{x.v}</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">{x.l}</p>
            </div>
          ))}
        </div>

        {/* Manual entry form */}
        <div className="rounded-xl border border-dashed border-[#E2E8F0] p-4 mb-5">
          <p className="text-sm font-semibold text-[#0F172A] mb-3">{isAr ? "تسجيل حضور لحصة" : "Record attendance for a lesson"}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={attCourseId}
              onChange={(e) => {
                setAttCourseId(e.target.value)
                setAttLessonId("")
              }}
              className="border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm bg-white text-[#0F172A]"
            >
              <option value="">{isAr ? "اختر الدورة" : "Select course"}</option>
              {report.courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {courseName(c)}
                </option>
              ))}
            </select>
            <select
              value={attLessonId}
              onChange={(e) => setAttLessonId(e.target.value)}
              disabled={!selectedCourse}
              className="border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm bg-white text-[#0F172A] disabled:opacity-50"
            >
              <option value="">{isAr ? "اختر الحصة/الدرس" : "Select lesson"}</option>
              {(selectedCourse?.lessons || []).map((l) => (
                <option key={l.id} value={l.id}>
                  {lessonName(l)}
                </option>
              ))}
            </select>
            <select
              value={attStatus}
              onChange={(e) => setAttStatus(e.target.value as typeof attStatus)}
              className="border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm bg-white text-[#0F172A]"
            >
              <option value="present">{isAr ? "حاضر" : "Present"}</option>
              <option value="absent">{isAr ? "غائب" : "Absent"}</option>
              <option value="late">{isAr ? "متأخر" : "Late"}</option>
              <option value="excused">{isAr ? "بعذر" : "Excused"}</option>
            </select>
            <input
              type="date"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
              className="border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm bg-white text-[#0F172A]"
            />
            <button
              onClick={handleSaveAttendance}
              disabled={savingAtt || !attLessonId}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-2 text-sm font-bold hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingAtt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {isAr ? "تسجيل" : "Save"}
            </button>
          </div>
          <input
            type="text"
            value={attNotes}
            onChange={(e) => setAttNotes(e.target.value)}
            placeholder={isAr ? "ملاحظة (اختياري)" : "Note (optional)"}
            className="mt-3 w-full border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm bg-white text-[#0F172A]"
          />
        </div>

        {/* Attendance records */}
        {report.attendance.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">{isAr ? "لا توجد سجلات حضور بعد" : "No attendance records yet"}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-[11px] text-[#94A3B8] uppercase tracking-wider border-b border-[#E2E8F0]/60">
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الحصة" : "Lesson"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-start px-3 py-2 font-semibold">{isAr ? "ملاحظة" : "Note"}</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {report.attendance.map((a) => {
                  const meta = STATUS_META[a.status] || STATUS_META.present
                  return (
                    <tr key={a.id} className="border-b border-[#F1F5F9]">
                      <td className="px-3 py-2.5 text-[#0F172A]">{fmtDate(a.date, isAr)}</td>
                      <td className="px-3 py-2.5 text-[#64748B]">{(isAr ? a.lessonAr || a.lesson : a.lesson) || "—"}</td>
                      <td className="px-3 py-2.5 text-[#64748B]">{(isAr ? a.courseAr || a.course : a.course) || "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg ${meta.color}`}>
                          {isAr ? meta.ar : meta.en}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B]">{a.notes || "—"}</td>
                      <td className="px-3 py-2.5 text-end">
                        <button
                          onClick={() => handleDeleteAttendance(a.id)}
                          disabled={deletingId === a.id}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          title={isAr ? "حذف" : "Delete"}
                        >
                          {deletingId === a.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function buildPrintHtml(report: Report, isAr: boolean): string {
  const dir = isAr ? "rtl" : "ltr"
  const t = (ar: string, en: string) => (isAr ? ar : en)
  const cn = (c: { title: string; titleAr: string | null }) => esc(isAr ? c.titleAr || c.title : c.title)
  const dateStr = new Date().toLocaleDateString(isAr ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" })
  const s = report.summary

  const videoRows = report.courses
    .map((c) => {
      const lessons = c.lessons
        .map(
          (l) =>
            `<tr><td>${esc(isAr ? l.titleAr || l.title : l.title)}</td><td>${esc(l.chapterTitle)}</td><td style="color:${l.watched ? "#059669" : "#DC2626"}">${l.watched ? t("شاهده", "Watched") : t("لم يشاهد", "Not watched")}</td></tr>`
        )
        .join("")
      return `<tr class="grp"><td colspan="3"><b>${cn(c)}</b> — ${c.videosWatched}/${c.videosTotal} ${t("فيديو", "videos")} · ${Math.round(
        c.progress
      )}%</td></tr>${lessons}`
    })
    .join("")

  const hwRows = report.homework
    .map(
      (h) =>
        `<tr><td>${esc(isAr ? h.titleAr || h.title : h.title)}</td><td>${esc(isAr ? h.courseAr || h.course : h.course)}</td><td style="color:${h.submitted ? "#059669" : "#DC2626"}">${h.submitted ? t("حلّ الواجب", "Solved") : t("لم يحل", "Not solved")}</td><td>${h.grade != null ? esc(h.grade) + (h.totalPoints ? " / " + esc(h.totalPoints) : "") : "—"}</td></tr>`
    )
    .join("")

  const examRows = report.exams
    .map(
      (e) =>
        `<tr><td>${esc(isAr ? e.titleAr || e.title : e.title)}</td><td>${esc(isAr ? e.courseAr || e.course : e.course)}</td><td style="color:${e.entered ? "#059669" : "#94A3B8"}">${e.entered ? t("دخل", "Entered") : t("لم يدخل", "Not entered")}</td><td>${e.score != null ? esc(e.score) : "—"}</td><td>${e.passed == null ? "—" : e.passed ? t("ناجح", "Passed") : t("راسب", "Failed")}</td></tr>`
    )
    .join("")

  const attRows = report.attendance
    .map((a) => {
      const meta = STATUS_META[a.status] || STATUS_META.present
      return `<tr><td>${esc(fmtDate(a.date, isAr))}</td><td>${esc((isAr ? a.lessonAr || a.lesson : a.lesson) || "—")}</td><td>${esc((isAr ? a.courseAr || a.course : a.course) || "—")}</td><td style="color:${meta.print}">${isAr ? meta.ar : meta.en}</td><td>${esc(a.notes || "—")}</td></tr>`
    })
    .join("")

  const section = (title: string, headCells: string[], rows: string, empty: string) =>
    `<h2>${title}</h2>${
      rows
        ? `<table><thead><tr>${headCells.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`
        : `<p class="empty">${empty}</p>`
    }`

  return `<!DOCTYPE html>
<html lang="${isAr ? "ar" : "en"}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>${t("تقرير الطالب", "Student Report")} - ${esc(report.student.name)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", "Noto Naskh Arabic", "Amiri", Tahoma, Arial, sans-serif; color: #0F172A; margin: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 22px 0 8px; border-inline-start: 4px solid #E8364F; padding-inline-start: 8px; }
  .muted { color: #64748B; font-size: 13px; }
  .cards { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; }
  .card { border: 1px solid #E2E8F0; border-radius: 10px; padding: 8px 14px; min-width: 130px; }
  .card b { display: block; font-size: 18px; }
  .card span { font-size: 11px; color: #64748B; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 6px; }
  th, td { border: 1px solid #E2E8F0; padding: 6px 8px; text-align: ${isAr ? "right" : "left"}; }
  th { background: #F8FAFC; font-weight: 700; }
  tr.grp td { background: #F1F5F9; }
  .empty { color: #94A3B8; font-size: 13px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #E2E8F0; padding-bottom: 12px; }
  @media print { body { margin: 12px; } h2 { page-break-after: avoid; } tr { page-break-inside: avoid; } }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>${esc(report.student.name)}</h1>
      <div class="muted">${esc(report.student.email || "")}${report.student.phone ? " · " + esc(report.student.phone) : ""}</div>
      ${report.student.grade ? `<div class="muted">${t("الصف", "Grade")}: ${esc(report.student.grade)}${report.student.school ? " · " + esc(report.student.school) : ""}</div>` : ""}
    </div>
    <div class="muted">${t("تاريخ التقرير", "Report date")}: ${esc(dateStr)}</div>
  </div>

  <div class="cards">
    <div class="card"><b>${s.coursesCount}</b><span>${t("الدورات", "Courses")}</span></div>
    <div class="card"><b>${s.avgProgress}%</b><span>${t("متوسط التقدم", "Avg progress")}</span></div>
    <div class="card"><b>${s.videosWatched}/${s.videosTotal}</b><span>${t("الفيديوهات المشاهدة", "Videos watched")}</span></div>
    <div class="card"><b>${s.assignmentsSubmitted}/${s.assignmentsTotal}</b><span>${t("الواجبات المحلولة", "Homework solved")}</span></div>
    <div class="card"><b>${s.examsEntered}/${s.examsTotal}</b><span>${t("الامتحانات التي دخلها", "Exams entered")}</span></div>
    <div class="card"><b>${s.attendancePresent} / ${s.attendanceAbsent}</b><span>${t("حضور / غياب", "Present / Absent")}</span></div>
  </div>

  ${section(t("الفيديوهات والدروس", "Videos & Lessons"), [t("الدرس", "Lesson"), t("الفصل", "Chapter"), t("المشاهدة", "Watched")], videoRows, t("لا توجد دروس", "No lessons"))}
  ${section(t("الواجبات", "Homework"), [t("الواجب", "Homework"), t("الدورة", "Course"), t("الحالة", "Status"), t("الدرجة", "Grade")], hwRows, t("لا توجد واجبات", "No homework"))}
  ${section(t("الامتحانات", "Exams"), [t("الامتحان", "Exam"), t("الدورة", "Course"), t("دخل؟", "Entered?"), t("الدرجة", "Score"), t("النتيجة", "Result")], examRows, t("لا توجد امتحانات", "No exams"))}
  ${section(t("الحضور والغياب", "Attendance"), [t("التاريخ", "Date"), t("الحصة", "Lesson"), t("الدورة", "Course"), t("الحالة", "Status"), t("ملاحظة", "Note")], attRows, t("لا توجد سجلات حضور", "No attendance records"))}
</body>
</html>`
}
