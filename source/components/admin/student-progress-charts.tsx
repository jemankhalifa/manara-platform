"use client"

import { useMemo } from "react"
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"
import { Loader2, TrendingUp } from "lucide-react"
import { useApi, api } from "@/hooks/use-api"

type ProgressDetail = {
  summary: {
    activeCourses: number
    avgProgress: number
    examsTaken: number
    examsPassed: number
    assignmentsSubmitted: number
    assignmentsGraded: number
    certificatesCount: number
    quizzesTaken: number
  }
  courses: Array<{ title: string; progress: number; completedLessons: number; totalLessons: number }>
  exams: Array<{ title: string; score: number; passed: boolean }>
  assignments: Array<{ title: string; grade: number | null; totalPoints: number }>
  quizzes: Array<{ lesson: string; score: number; isCorrect: boolean }>
}

type FallbackData = {
  enrollments?: Array<{ progress?: number; course?: { title?: string; titleAr?: string } }>
  examResults?: Array<{ passed?: boolean; score?: number; comprehensiveExam?: { title?: string; titleAr?: string } }>
  certificates?: unknown[]
}

const COLORS = {
  primary: "#E8364F",
  emerald: "#059669",
  amber: "#F59E0B",
  violet: "#8B5CF6",
  cyan: "#06B6D4",
  slate: "#94A3B8",
}

function truncateLabel(label: string, max = 18) {
  if (label.length <= max) return label
  return `${label.slice(0, max)}…`
}

function ChartCard({
  title,
  children,
  className = "",
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-xl bg-white/90 border border-[#E2E8F0]/60 p-4 ${className}`}>
      <p className="text-xs font-semibold text-[#64748B] mb-3">{title}</p>
      {children}
    </div>
  )
}

function buildFromFallback(fallback: FallbackData, isAr: boolean): ProgressDetail | null {
  const enrollments = fallback.enrollments ?? []
  const exams = fallback.examResults ?? []
  if (enrollments.length === 0 && exams.length === 0) return null

  const courses = enrollments.map((e) => ({
    title: (isAr ? e.course?.titleAr : e.course?.title) || e.course?.title || "—",
    progress: Number(e.progress ?? 0),
    completedLessons: 0,
    totalLessons: 0,
  }))
  const avgProgress =
    courses.length > 0 ? Math.round((courses.reduce((s, c) => s + c.progress, 0) / courses.length) * 10) / 10 : 0

  return {
    summary: {
      activeCourses: courses.length,
      avgProgress,
      examsTaken: exams.length,
      examsPassed: exams.filter((e) => e.passed).length,
      assignmentsSubmitted: 0,
      assignmentsGraded: 0,
      certificatesCount: fallback.certificates?.length ?? 0,
      quizzesTaken: 0,
    },
    courses,
    exams: exams.map((e) => ({
      title: (isAr ? e.comprehensiveExam?.titleAr : e.comprehensiveExam?.title) || "—",
      score: Number(e.score ?? 0),
      passed: !!e.passed,
    })),
    assignments: [],
    quizzes: [],
  }
}

export function StudentProgressCharts({
  studentId,
  isAr,
  fallback,
}: {
  studentId: string
  isAr: boolean
  fallback?: FallbackData
}) {
  const { data: res, loading } = useApi(() => api.getAdminStudentProgressDetail(studentId), {
    deps: [studentId],
  })

  const detail = useMemo(() => {
    const payload = (res as { data?: ProgressDetail })?.data ?? res
    if (payload && typeof payload === "object" && "summary" in (payload as object)) {
      return payload as ProgressDetail
    }
    return fallback ? buildFromFallback(fallback, isAr) : null
  }, [res, fallback, isAr])

  const examPie = useMemo(() => {
    if (!detail) return []
    const passed = detail.summary.examsPassed
    const failed = Math.max(0, detail.summary.examsTaken - passed)
    if (passed === 0 && failed === 0) return []
    return [
      { name: isAr ? "ناجح" : "Passed", value: passed, fill: COLORS.emerald },
      { name: isAr ? "راسب" : "Failed", value: failed, fill: COLORS.amber },
    ]
  }, [detail, isAr])

  const activityPie = useMemo(() => {
    if (!detail) return []
    const items = [
      { name: isAr ? "دورات" : "Courses", value: detail.summary.activeCourses, fill: COLORS.primary },
      { name: isAr ? "امتحانات" : "Exams", value: detail.summary.examsTaken, fill: COLORS.amber },
      { name: isAr ? "واجبات" : "Assignments", value: detail.summary.assignmentsSubmitted, fill: COLORS.cyan },
      { name: isAr ? "اختبارات" : "Quizzes", value: detail.summary.quizzesTaken, fill: "#EC4899" },
      { name: isAr ? "شهادات" : "Certs", value: detail.summary.certificatesCount, fill: COLORS.violet },
    ].filter((i) => i.value > 0)
    return items
  }, [detail, isAr])

  const courseBars = useMemo(
    () =>
      (detail?.courses ?? []).map((c) => ({
        name: truncateLabel(c.title),
        progress: Math.round(c.progress),
        lessons: c.totalLessons > 0 ? `${c.completedLessons}/${c.totalLessons}` : "",
      })),
    [detail]
  )

  const examBars = useMemo(
    () =>
      (detail?.exams ?? []).map((e) => ({
        name: truncateLabel(e.title),
        score: Math.round(e.score),
        fill: e.passed ? COLORS.emerald : COLORS.amber,
      })),
    [detail]
  )

  const assignmentBars = useMemo(() => {
    const pending = isAr ? "بانتظار التقييم" : "Pending"
    const graded = isAr ? "مقيّم" : "Graded"
    if (!detail) return []
    const gradedCount = detail.summary.assignmentsGraded
    const pendingCount = Math.max(0, detail.summary.assignmentsSubmitted - gradedCount)
    return [
      { name: graded, count: gradedCount, fill: COLORS.emerald },
      { name: pending, count: pendingCount, fill: COLORS.slate },
    ].filter((x) => x.count > 0)
  }, [detail, isAr])

  const radialData = useMemo(
    () => [{ name: isAr ? "التقدم" : "Progress", value: detail?.summary.avgProgress ?? 0, fill: COLORS.primary }],
    [detail, isAr]
  )

  if (loading && !detail) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!detail) {
    return (
      <p className="text-sm text-[#94A3B8] text-center py-8">
        {isAr ? "لا توجد بيانات تقدم بعد" : "No progress data yet"}
      </p>
    )
  }

  const s = detail.summary

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: isAr ? "الدورات" : "Courses", value: s.activeCourses, color: "text-[#0F172A]" },
          { label: isAr ? "متوسط التقدم" : "Avg progress", value: `${s.avgProgress}%`, color: "text-primary" },
          { label: isAr ? "امتحانات" : "Exams", value: s.examsTaken, color: "text-[#0F172A]" },
          { label: isAr ? "ناجح" : "Passed", value: s.examsPassed, color: "text-emerald-600" },
          { label: isAr ? "واجبات" : "Assignments", value: s.assignmentsSubmitted, color: "text-cyan-600" },
          { label: isAr ? "شهادات" : "Certificates", value: s.certificatesCount, color: "text-[#8B5CF6]" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl bg-white/80 border border-[#E2E8F0]/60 p-3 text-center">
            <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-[10px] text-[#94A3B8] mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <ChartCard title={isAr ? "متوسط التقدم في الدورات" : "Average course progress"}>
          <div className="h-[200px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="68%"
                outerRadius="100%"
                barSize={14}
                data={radialData}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar background={{ fill: "#E2E8F0" }} dataKey="value" cornerRadius={8} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <TrendingUp className="w-5 h-5 text-primary mb-1" />
              <span className="text-2xl font-bold text-[#0F172A]">{s.avgProgress}%</span>
            </div>
          </div>
        </ChartCard>

        <ChartCard title={isAr ? "نتائج الامتحانات" : "Exam results"}>
          {examPie.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center text-xs text-[#94A3B8]">
              {isAr ? "لا توجد امتحانات" : "No exams yet"}
            </div>
          ) : (
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={examPie} cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={4} dataKey="value">
                    {examPie.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [v, ""]} />
                  <Legend verticalAlign="bottom" height={28} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title={isAr ? "نشاط الطالب" : "Student activity"} className="md:col-span-2 xl:col-span-1">
          {activityPie.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center text-xs text-[#94A3B8]">
              {isAr ? "لا يوجد نشاط" : "No activity"}
            </div>
          ) : (
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={activityPie} cx="50%" cy="50%" outerRadius={78} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {activityPie.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartCard title={isAr ? "التقدم في كل دورة" : "Progress per course"}>
          {courseBars.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-[#94A3B8]">
              {isAr ? "لا توجد دورات" : "No courses"}
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseBars} layout="vertical" margin={{ left: 4, right: 16, top: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                  <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(v: number) => [`${v}%`, isAr ? "التقدم" : "Progress"]}
                    contentStyle={{ borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="progress" fill={COLORS.primary} radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title={isAr ? "درجات الامتحانات" : "Exam scores"}>
          {examBars.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-[#94A3B8]">
              {isAr ? "لا توجد درجات" : "No scores"}
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={examBars} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={examBars.length > 2 ? -20 : 0} textAnchor={examBars.length > 2 ? "end" : "middle"} height={50} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                  <Tooltip formatter={(v: number) => [`${v}%`, isAr ? "الدرجة" : "Score"]} />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {examBars.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {assignmentBars.length > 0 && (
        <ChartCard title={isAr ? "حالة الواجبات" : "Assignment status"}>
          <div className="h-[180px] max-w-md mx-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assignmentBars}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {assignmentBars.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}
    </div>
  )
}
