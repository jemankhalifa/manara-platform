"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Search,
  Loader2,
  GraduationCap,
  BookOpen,
  ClipboardList,
  Award,
  FileText,
  BarChart3,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Video,
  LogIn,
  PlayCircle,
} from "lucide-react"
import { useApi, api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"

type StudentSummary = {
  id: string
  name: string
  email: string
  avatar?: string | null
  status?: string
  activeCourses?: number
  avgProgress?: number
  examsTaken?: number
  examsPassed?: number
  assignmentsSubmitted?: number
  certificatesCount?: number
}

type CourseLessonRow = {
  id: string
  title: string
  type: string
  duration: number
  chapterTitle: string
  completed: boolean
  watchTime: number
  completedAt?: string | null
  started: boolean
}

type StudentProgressDetail = {
  student: { id: string; name: string; email: string; status?: string; lastLoginAt?: string | null }
  summary: {
    activeCourses: number
    avgProgress: number
    examsTaken: number
    examsPassed: number
    assignmentsSubmitted: number
    assignmentsGraded: number
    certificatesCount: number
    quizzesTaken: number
    loginsToday?: number
    loginsLast7Days?: number
    loginsLast30Days?: number
  }
  courses: Array<{
    enrollmentId: string
    courseId: string
    title: string
    status: string
    progress: number
    completedLessons: number
    totalLessons: number
    videosWatched?: number
    videosTotal?: number
    enrolledAt: string
    completedAt?: string | null
    lessons?: CourseLessonRow[]
  }>
  exams: Array<{
    id: string
    subtype?: string
    title: string
    course: string
    score: number
    maxScore?: number
    percentage?: number
    passingScore: number
    passed: boolean
    attempts: number
    takenAt: string
  }>
  assignments: Array<{
    id: string
    type: "course" | "class"
    title: string
    context: string
    grade: number | null
    totalPoints: number
    submittedAt: string
    dueDate?: string | null
  }>
  quizzes: Array<{
    id: string
    lesson: string
    course: string
    score: number
    maxScore?: number
    percentage?: number
    isCorrect: boolean
    takenAt: string
  }>
  certificates: Array<{
    id: string
    course: string
    certNo: string
    issuedAt: string
  }>
  loginStats?: {
    lastLoginAt?: string | null
    todayCount: number
    last7Days: Array<{ date: string; count: number }>
    last30DaysTotal: number
    byDay: Array<{ date: string; count: number }>
  }
}

type TabKey = "courses" | "videos" | "exams" | "assignments" | "quizzes" | "logins" | "certificates"

const fadeUp = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } }

function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  const pct = Math.min(100, Math.max(0, value))
  return (
    <div className={`h-2 rounded-full bg-[#E2E8F0] overflow-hidden ${className}`}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

function formatWatchTime(sec: number, isAr: boolean) {
  const s = Math.max(0, Math.floor(Number(sec) || 0))
  if (s < 60) return isAr ? `${s} ث` : `${s}s`
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m < 60) return isAr ? `${m} د ${r} ث` : `${m}m ${r}s`
  const h = Math.floor(m / 60)
  const rm = m % 60
  return isAr ? `${h} س ${rm} د` : `${h}h ${rm}m`
}

function examSubtypeLabel(subtype: string | undefined, isAr: boolean) {
  switch (subtype) {
    case "course-exam":
      return isAr ? "واجب امتحان" : "Course exam"
    case "comprehensive":
      return isAr ? "امتحان شامل" : "Comprehensive"
    case "legacy-exam":
      return isAr ? "امتحان" : "Exam"
    case "assessment-attempt":
      return isAr ? "محاولة" : "Attempt"
    default:
      return isAr ? "امتحان" : "Exam"
  }
}

export function AdminStudentProgressHub({ isAr }: { isAr: boolean }) {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>("courses")
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null)
  const [detail, setDetail] = useState<StudentProgressDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const { data: listRes, loading: listLoading } = useApi(
    () => api.getAdminStudentsProgress({ search: debouncedSearch || undefined, limit: 50 }),
    { deps: [debouncedSearch] }
  )

  const students = useMemo(
    () => normalizeApiList<StudentSummary>(listRes),
    [listRes]
  )

  useEffect(() => {
    if (!selectedId && students.length > 0) setSelectedId(students[0].id)
  }, [students, selectedId])

  useEffect(() => {
    if (!selectedId) {
      setDetail(null)
      return
    }
    let cancelled = false
    setDetailLoading(true)
    setActiveTab("courses")
    setExpandedCourseId(null)
    api
      .getAdminStudentProgressDetail(selectedId)
      .then((res) => {
        if (cancelled) return
        const payload = (res as { data?: StudentProgressDetail })?.data ?? (res as StudentProgressDetail)
        setDetail(payload && "student" in payload ? payload : null)
      })
      .catch(() => {
        if (!cancelled) setDetail(null)
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedId])

  const videoLessonCount = useMemo(() => {
    if (!detail?.courses) return 0
    return detail.courses.reduce(
      (n, c) => n + (c.lessons?.filter((l) => l.type === "VIDEO").length ?? c.videosTotal ?? 0),
      0
    )
  }, [detail])

  const tabs: { key: TabKey; label: string; icon: typeof BookOpen; count: number }[] = [
    { key: "courses", label: isAr ? "الدورات" : "Courses", icon: BookOpen, count: detail?.courses.length ?? 0 },
    { key: "videos", label: isAr ? "الفيديوهات" : "Videos", icon: Video, count: videoLessonCount },
    { key: "exams", label: isAr ? "الامتحانات" : "Exams", icon: FileText, count: detail?.exams.length ?? 0 },
    { key: "assignments", label: isAr ? "الواجبات" : "Assignments", icon: ClipboardList, count: detail?.assignments.length ?? 0 },
    { key: "quizzes", label: isAr ? "الكويزات" : "Quizzes", icon: BarChart3, count: detail?.quizzes.length ?? 0 },
    {
      key: "logins",
      label: isAr ? "تسجيل الدخول" : "Logins",
      icon: LogIn,
      count: detail?.loginStats?.last7Days.reduce((s, d) => s + d.count, 0) ?? detail?.summary.loginsLast7Days ?? 0,
    },
    { key: "certificates", label: isAr ? "الشهادات" : "Certificates", icon: Award, count: detail?.certificates.length ?? 0 },
  ]

  const formatDate = (d?: string | null) =>
    d
      ? new Date(d).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "—"

  return (
    <motion.div
      variants={fadeUp}
      initial="initial"
      animate="animate"
      className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden"
    >
      <div className="p-5 border-b border-[#E2E8F0]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
            <GraduationCap className="w-5 h-5 text-[#8B5CF6]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              {isAr ? "متابعة تقدم الطلاب" : "Student Progress Tracking"}
            </h3>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "الدورات، الفيديوهات، الامتحانات، الواجبات، وتسجيل الدخول"
                : "Courses, videos, exams, assignments & logins"}
            </p>
          </div>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-[#94A3B8]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "بحث عن طالب..." : "Search student..."}
            className="w-full border border-[#E2E8F0] rounded-xl ps-9 pe-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-[#E2E8F0]/60 max-h-[280px] lg:max-h-none overflow-y-auto">
          {listLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : students.length === 0 ? (
            <p className="text-sm text-[#64748B] p-6 text-center">
              {isAr ? "لا يوجد طلاب" : "No students found"}
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]/60">
              {students.map((student) => {
                const active = student.id === selectedId
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setSelectedId(student.id)}
                    className={`w-full text-start p-4 transition-colors ${
                      active ? "bg-primary/5 border-s-4 border-s-primary" : "hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{student.name}</p>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">{student.email}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#64748B]">
                        {student.activeCourses ?? 0} {isAr ? "دورة" : "courses"}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                        {Math.round(student.avgProgress ?? 0)}%
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                        {student.examsPassed ?? 0}/{student.examsTaken ?? 0} {isAr ? "امتحان" : "exams"}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 p-5">
          {!selectedId ? (
            <div className="h-full flex items-center justify-center text-sm text-[#94A3B8]">
              {isAr ? "اختر طالباً لعرض التفاصيل" : "Select a student to view details"}
            </div>
          ) : detailLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : !detail ? (
            <div className="h-full flex items-center justify-center text-sm text-[#94A3B8]">
              {isAr ? "تعذر تحميل بيانات الطالب" : "Failed to load student data"}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h4 className="text-lg font-bold text-[#0F172A]">{detail.student.name}</h4>
                  <p className="text-sm text-[#64748B]">{detail.student.email}</p>
                  {detail.loginStats?.lastLoginAt ? (
                    <p className="text-xs text-[#94A3B8] mt-1">
                      {isAr ? "آخر دخول:" : "Last login:"} {formatDate(detail.loginStats.lastLoginAt)}
                    </p>
                  ) : null}
                </div>
                <Link
                  href={`/admin/users/${detail.student.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline shrink-0"
                >
                  {isAr ? "الملف الكامل" : "Full profile"}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  {
                    label: isAr ? "متوسط التقدم" : "Avg progress",
                    value: `${detail.summary.avgProgress}%`,
                    color: "text-primary",
                  },
                  {
                    label: isAr ? "امتحانات ناجحة" : "Exams passed",
                    value: `${detail.summary.examsPassed}/${detail.summary.examsTaken}`,
                    color: "text-amber-600",
                  },
                  {
                    label: isAr ? "واجبات مسلّمة" : "Assignments",
                    value: String(detail.summary.assignmentsSubmitted),
                    color: "text-[#059669]",
                  },
                  {
                    label: isAr ? "دخول اليوم" : "Logins today",
                    value: String(detail.summary.loginsToday ?? detail.loginStats?.todayCount ?? 0),
                    color: "text-sky-600",
                  },
                  {
                    label: isAr ? "دخول 7 أيام" : "Logins 7d",
                    value: String(detail.summary.loginsLast7Days ?? 0),
                    color: "text-[#8B5CF6]",
                  },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-[#E2E8F0] p-3">
                    <p className={`text-lg font-bold ${item.color}`}>{item.value}</p>
                    <p className="text-[10px] text-[#94A3B8] mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-1 overflow-x-auto pb-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeTab === tab.key
                        ? "bg-primary text-white"
                        : "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                    <span className="opacity-80">({tab.count})</span>
                  </button>
                ))}
              </div>

              <div className="max-h-[340px] overflow-y-auto space-y-2">
                {activeTab === "courses" &&
                  (detail.courses.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد دورات مسجلة" : "No enrolled courses"} />
                  ) : (
                    detail.courses.map((course) => (
                      <div key={course.enrollmentId} className="rounded-xl border border-[#E2E8F0] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">{course.title}</p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {course.completedLessons}/{course.totalLessons} {isAr ? "درس" : "lessons"}
                              {course.videosTotal != null
                                ? ` · ${course.videosWatched ?? 0}/${course.videosTotal} ${isAr ? "فيديو" : "videos"}`
                                : ""}{" "}
                              · {formatDate(course.enrolledAt)}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 ${
                              course.status === "ACTIVE" ? "text-[#059669]" : "text-[#64748B]"
                            }`}
                          >
                            {course.progress}%
                          </span>
                        </div>
                        <ProgressBar value={course.progress} className="mt-2" />
                      </div>
                    ))
                  ))}

                {activeTab === "videos" &&
                  (detail.courses.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد دورات" : "No courses"} />
                  ) : (
                    detail.courses.map((course) => {
                      const videos = (course.lessons || []).filter((l) => l.type === "VIDEO")
                      const open = expandedCourseId === course.courseId
                      return (
                        <div key={course.courseId} className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCourseId(open ? null : course.courseId)
                            }
                            className="w-full flex items-center justify-between gap-2 bg-[#F8FAFC] px-3 py-2.5 text-start"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0F172A] truncate">{course.title}</p>
                              <p className="text-xs text-[#64748B]">
                                {course.videosWatched ?? 0}/{course.videosTotal ?? videos.length}{" "}
                                {isAr ? "فيديو مكتمل" : "videos completed"}
                              </p>
                            </div>
                            <PlayCircle className="w-4 h-4 text-primary shrink-0" />
                          </button>
                          {open ? (
                            videos.length === 0 ? (
                              <p className="text-xs text-[#94A3B8] px-3 py-3">
                                {isAr ? "لا توجد فيديوهات في هذه الدورة" : "No videos in this course"}
                              </p>
                            ) : (
                              <ul className="divide-y divide-[#F1F5F9]">
                                {videos.map((l) => (
                                  <li
                                    key={l.id}
                                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {l.completed ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                      ) : l.started ? (
                                        <PlayCircle className="w-4 h-4 text-amber-500 shrink-0" />
                                      ) : (
                                        <XCircle className="w-4 h-4 text-[#CBD5E1] shrink-0" />
                                      )}
                                      <div className="min-w-0">
                                        <p className="text-sm text-[#0F172A] truncate">{l.title}</p>
                                        <p className="text-[10px] text-[#94A3B8] truncate">
                                          {l.chapterTitle}
                                          {l.watchTime > 0
                                            ? ` · ${formatWatchTime(l.watchTime, isAr)}`
                                            : ""}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg shrink-0 ${
                                        l.completed
                                          ? "bg-emerald-100 text-emerald-700"
                                          : l.started
                                            ? "bg-amber-50 text-amber-700"
                                            : "bg-[#F1F5F9] text-[#94A3B8]"
                                      }`}
                                    >
                                      {l.completed
                                        ? isAr
                                          ? "مكتمل"
                                          : "Done"
                                        : l.started
                                          ? isAr
                                            ? "بدأ"
                                            : "Started"
                                          : isAr
                                            ? "لم يبدأ"
                                            : "Not started"}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )
                          ) : null}
                        </div>
                      )
                    })
                  ))}

                {activeTab === "exams" &&
                  (detail.exams.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد نتائج امتحانات" : "No exam results"} />
                  ) : (
                    detail.exams.map((exam) => (
                      <div
                        key={exam.id}
                        className="rounded-xl border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">{exam.title}</p>
                          <p className="text-xs text-[#64748B]">
                            {examSubtypeLabel(exam.subtype, isAr)}
                            {exam.course ? ` · ${exam.course}` : ""} · {formatDate(exam.takenAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold">
                            {Math.round(exam.percentage ?? exam.score)}%
                          </span>
                          {exam.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </div>
                    ))
                  ))}

                {activeTab === "assignments" &&
                  (detail.assignments.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد واجبات مسلّمة" : "No assignment submissions"} />
                  ) : (
                    detail.assignments.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">{item.title}</p>
                          <p className="text-xs text-[#64748B]">
                            {item.context} · {formatDate(item.submittedAt)}
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-[#0F172A] shrink-0">
                          {item.grade != null
                            ? `${item.grade}/${item.totalPoints}`
                            : isAr
                              ? "بانتظار التقييم"
                              : "Pending"}
                        </span>
                      </div>
                    ))
                  ))}

                {activeTab === "quizzes" &&
                  (detail.quizzes.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد كويزات" : "No quiz attempts"} />
                  ) : (
                    detail.quizzes.map((quiz) => (
                      <div
                        key={quiz.id}
                        className="rounded-xl border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">{quiz.lesson}</p>
                          <p className="text-xs text-[#64748B]">
                            {quiz.course} · {formatDate(quiz.takenAt)}
                            {quiz.maxScore != null
                              ? ` · ${quiz.score}/${quiz.maxScore}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold">
                            {Math.round(quiz.percentage ?? quiz.score)}%
                          </span>
                          {(quiz.percentage ?? quiz.score) >= 50 ? (
                            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </div>
                    ))
                  ))}

                {activeTab === "logins" && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-[#E2E8F0] p-3 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-lg font-bold text-sky-600">
                          {detail.loginStats?.todayCount ?? 0}
                        </p>
                        <p className="text-[10px] text-[#94A3B8]">{isAr ? "اليوم" : "Today"}</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-[#8B5CF6]">
                          {detail.loginStats?.last7Days.reduce((s, d) => s + d.count, 0) ?? 0}
                        </p>
                        <p className="text-[10px] text-[#94A3B8]">{isAr ? "7 أيام" : "7 days"}</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-primary">
                          {detail.loginStats?.last30DaysTotal ?? 0}
                        </p>
                        <p className="text-[10px] text-[#94A3B8]">{isAr ? "30 يوم" : "30 days"}</p>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-[#64748B]">
                      {isAr ? "عدد مرات الدخول يومياً (آخر 7 أيام)" : "Daily login counts (last 7 days)"}
                    </p>
                    {(detail.loginStats?.last7Days || []).map((day) => (
                      <div
                        key={day.date}
                        className="rounded-xl border border-[#E2E8F0] px-3 py-2.5 flex items-center justify-between"
                      >
                        <span className="text-sm text-[#0F172A]">{day.date}</span>
                        <span className="text-sm font-bold text-sky-700">
                          {day.count} {isAr ? "مرة" : day.count === 1 ? "time" : "times"}
                        </span>
                      </div>
                    ))}
                    {(detail.loginStats?.last30DaysTotal ?? 0) === 0 ? (
                      <p className="text-xs text-[#94A3B8] text-center py-4">
                        {isAr
                          ? "لا توجد سجلات دخول بعد — ستظهر بعد تسجيل دخول الطلاب من الآن"
                          : "No login records yet — they appear after students log in going forward"}
                      </p>
                    ) : null}
                  </div>
                )}

                {activeTab === "certificates" &&
                  (detail.certificates.length === 0 ? (
                    <EmptyState text={isAr ? "لا توجد شهادات" : "No certificates"} />
                  ) : (
                    detail.certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="rounded-xl border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">{cert.course}</p>
                          <p className="text-xs text-[#64748B]">{cert.certNo}</p>
                        </div>
                        <span className="text-xs text-[#64748B] shrink-0">{formatDate(cert.issuedAt)}</span>
                      </div>
                    ))
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function EmptyState({ text }: { text: string }) {
  return <p className="text-sm text-[#94A3B8] text-center py-10">{text}</p>
}
