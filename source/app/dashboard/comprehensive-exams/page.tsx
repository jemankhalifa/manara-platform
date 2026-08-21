"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import {
  FileQuestion,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock,
  CheckCircle,
  XCircle,
  BookOpen,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { safeStr } from "@/lib/utils"
import { canStartComprehensiveExamAttempt } from "@/lib/comprehensive-exam-attempt-policy"
import { canStartQuizAttempt, normalizeQuizAttemptSettings } from "@/lib/quiz-attempt-policy"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { MathapexStudentTestsLayout } from "@/components/mathapex/mathapex-student-tests-layout"
import { useEffect, useMemo, useState } from "react"

type StudentExamItem = {
  id: string
  kind?: "comprehensive_exam" | "mathapex_test" | "course_quiz"
  title: string
  titleAr?: string
  course?: { id?: string; title?: string; titleAr?: string } | null
  questionsCount?: number
  duration?: number
  passingScore?: number
  maxAttempts?: number
  retakeUntilPass?: boolean
  examMonth?: number | null
  examYear?: number | null
  coverUrl?: string | null
  myResult?: { score: number; passed: boolean; attempts: number } | null
  lessonId?: string
  courseId?: string
  sourceCourseId?: string
}

function examHref(exam: StudentExamItem): string {
  if (exam.kind === "mathapex_test") return `/tests/${exam.id}`
  if (exam.kind === "course_quiz" && exam.courseId && exam.lessonId) {
    return `/learning/${exam.courseId}/quiz/${exam.lessonId}`
  }
  return `/dashboard/comprehensive-exams/${exam.id}`
}

function courseKey(exam: StudentExamItem): string {
  return exam.course?.id || exam.courseId || exam.sourceCourseId || "__uncategorized__"
}

function resolveCourseTitle(exam: StudentExamItem, isAr: boolean): string {
  const title = isAr
    ? exam.course?.titleAr?.trim() || exam.course?.title?.trim() || ""
    : exam.course?.title?.trim() || exam.course?.titleAr?.trim() || ""
  return title
}

function canStartExam(exam: StudentExamItem): { allowed: boolean; reason?: string } {
  const result = exam.myResult
  const progress = result
    ? {
        attempts: result.attempts ?? 0,
        passed: Boolean(result.passed),
        bestScore: result.score,
        lastScore: result.score,
        history: [],
      }
    : null

  if (!exam.kind || exam.kind === "comprehensive_exam") {
    return canStartComprehensiveExamAttempt(
      {
        maxAttempts: exam.maxAttempts,
        retakeUntilPass: exam.retakeUntilPass,
      },
      result
        ? {
            attempts: result.attempts ?? 0,
            passed: Boolean(result.passed),
          }
        : null,
    )
  }

  const settings = normalizeQuizAttemptSettings({
    maxAttempts: exam.maxAttempts ?? 1,
    retakeUntilPass: Boolean(exam.retakeUntilPass),
    passingScore: exam.passingScore ?? 70,
  })
  return canStartQuizAttempt(settings, progress)
}

function ExamCard({
  exam,
  index,
  isAr,
  isRTL,
}: {
  exam: StudentExamItem
  index: number
  isAr: boolean
  isRTL: boolean
}) {
  const examTitle = isAr ? (exam.titleAr ?? exam.title) : (exam.title ?? exam.titleAr)
  const result = exam.myResult
  const gate = canStartExam(exam)
  const canRetake = gate.allowed
  const href = examHref(exam)
  const hasAttempt = Boolean(result && (result.attempts ?? 0) > 0)

  const blockedLabel =
    gate.reason === "passed"
      ? isAr
        ? "مكتمل"
        : "Completed"
      : isAr
        ? "انتهت المحاولات"
        : "No attempts left"

  const ctaLabel = canRetake
    ? hasAttempt
      ? isAr
        ? "إعادة الاختبار"
        : "Retake Test"
      : isAr
        ? "أداء الاختبار"
        : "Take Test"
    : blockedLabel

  return (
    <motion.div
      key={`${exam.kind ?? "comprehensive_exam"}-${exam.id}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
          <FileQuestion className="h-5 w-5 text-[#8B5CF6]" />
        </div>
        {hasAttempt ? (
          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              result!.passed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
            }`}
          >
            {result!.passed ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
            {isAr ? "تم الإنجاز" : "Completed"}
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
            {isAr ? "لم يُقدَّم بعد" : "Not taken"}
          </span>
        )}
      </div>
      <h3 className="font-bold text-[#0F172A] mb-1">{safeStr(examTitle)}</h3>
      <div className="flex flex-wrap gap-2 text-xs text-[#94A3B8] mb-3">
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {exam.duration ?? 60} {isAr ? "دقيقة" : "min"}
        </span>
        <span>•</span>
        <span>
          {exam.questionsCount ?? 0} {isAr ? "أسئلة" : "questions"}
        </span>
        {hasAttempt ? (
          <>
            <span>•</span>
            <span>
              {result!.attempts} {isAr ? "محاولة" : result!.attempts === 1 ? "attempt" : "attempts"}
            </span>
          </>
        ) : null}
      </div>

      {hasAttempt ? (
        <div className="mb-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
          <p className="text-[11px] font-medium text-[#64748B]">
            {isAr ? "نتيجتك" : "Your result"}
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <p className="text-lg font-extrabold text-primary">
              {Number(result!.score ?? 0).toFixed(0)}%
            </p>
            <span
              className={`text-xs font-semibold ${
                result!.passed ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {result!.passed ? (isAr ? "ناجح" : "Passed") : isAr ? "راسب" : "Failed"}
            </span>
          </div>
        </div>
      ) : null}

      {canRetake ? (
        <Link href={href}>
          <button
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all bg-primary text-white hover:bg-primary-hover"
          >
            {ctaLabel}
            {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </Link>
      ) : (
        <button
          disabled
          className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed"
        >
          {ctaLabel}
        </button>
      )}
    </motion.div>
  )
}

export default function ComprehensiveExamsPage() {
  const { locale, dir, t } = useI18n()
  const isRTL = dir === "rtl"
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const mathapexSuiteEnabled =
    themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false
  const [mathapexHost, setMathapexHost] = useState(false)
  const [expandedCourseKey, setExpandedCourseKey] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  const showTestsLabel = mathapexHost || mathapexSuiteEnabled
  const groupByCourse = mathapexHost || mathapexSuiteEnabled

  const { data, loading } = useApi(() => api.getComprehensiveExams())
  const { data: coursesData } = useApi(() => api.getEnrolledCourses())
  const exams = Array.isArray(data) ? data : (data as { data?: unknown[] })?.data ?? []
  const list = exams as StudentExamItem[]

  const enrolledCourseTitles = useMemo(() => {
    const raw = coursesData as
      | Array<{
          id?: string
          courseId?: string
          title?: string
          titleAr?: string
          course?: { id?: string; title?: string; titleAr?: string }
        }>
      | { data?: unknown[] }
      | null
    const listRaw = Array.isArray(raw) ? raw : (raw as { data?: unknown[] })?.data ?? []
    const map = new Map<string, string>()
    for (const row of listRaw as Array<{
      id?: string
      courseId?: string
      title?: string
      titleAr?: string
      course?: { id?: string; title?: string; titleAr?: string }
    }>) {
      const course = row.course
      const id = course?.id || row.courseId || row.id
      if (!id) continue
      const title = isAr
        ? course?.titleAr?.trim() ||
          course?.title?.trim() ||
          row.titleAr?.trim() ||
          row.title?.trim() ||
          ""
        : course?.title?.trim() ||
          course?.titleAr?.trim() ||
          row.title?.trim() ||
          row.titleAr?.trim() ||
          ""
      if (title) map.set(id, title)
    }
    return map
  }, [coursesData, isAr])

  const grouped = useMemo(() => {
    if (!groupByCourse) {
      return [{ key: "all", title: "", exams: list }]
    }

    // Build a course-id → title map from any exam that already has course info
    const titlesByCourseId = new Map<string, string>(enrolledCourseTitles)
    for (const exam of list) {
      const id = exam.course?.id || exam.courseId || exam.sourceCourseId
      if (!id || id === "__uncategorized__") continue
      const title = resolveCourseTitle(exam, isAr)
      if (title && !titlesByCourseId.has(id)) {
        titlesByCourseId.set(id, title)
      }
    }

    const map = new Map<
      string,
      { key: string; title: string; titleAr?: string; exams: StudentExamItem[] }
    >()
    for (const exam of list) {
      const key = courseKey(exam)
      const courseTitle =
        resolveCourseTitle(exam, isAr) ||
        (key !== "__uncategorized__" ? titlesByCourseId.get(key) ?? "" : "")
      if (!map.has(key)) {
        map.set(key, {
          key,
          title:
            key === "__uncategorized__"
              ? isAr
                ? "تجارب سابقة"
                : "Past Trials"
              : courseTitle || (isAr ? "دورة بدون عنوان" : "Untitled course"),
          titleAr: exam.course?.titleAr || undefined,
          exams: [],
        })
      } else if (
        map.get(key)!.title === (isAr ? "دورة بدون عنوان" : "Untitled course") &&
        courseTitle
      ) {
        map.get(key)!.title = courseTitle
      }
      map.get(key)!.exams.push(exam)
    }
    return [...map.values()].sort((a, b) => {
      if (a.key === "__uncategorized__") return 1
      if (b.key === "__uncategorized__") return -1
      return a.title.localeCompare(b.title)
    })
  }, [list, groupByCourse, isAr, enrolledCourseTitles])

  useEffect(() => {
    if (grouped.length === 1) {
      setExpandedCourseKey(grouped[0].key)
    }
  }, [grouped])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (mathapexHost) {
    return (
      <div dir={dir} className="space-y-4">
        <div className="flex justify-end">
          <Link href="/dashboard/exam-results">
            <span className="text-sm font-semibold text-primary hover:underline">
              {t("dashboard.examResults")} →
            </span>
          </Link>
        </div>
        <MathapexStudentTestsLayout
          exams={list}
          enrolledCourseTitles={enrolledCourseTitles}
          isAr={isAr}
          isRTL={isRTL}
          loading={false}
        />
      </div>
    )
  }

  return (
    <div dir={dir} className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F172A]">
            {showTestsLabel
              ? isAr
                ? "الاختبارات"
                : "Tests"
              : t("dashboard.comprehensiveExams")}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            {showTestsLabel
              ? isAr
                ? `لديك ${list.length} اختبار متاح`
                : `${list.length} test(s) available`
              : isAr
                ? `لديك ${list.length} امتحان شامل متاح`
                : `${list.length} comprehensive exam(s) available`}
          </p>
        </div>
        <Link href="/dashboard/exam-results">
          <span className="text-sm font-semibold text-primary hover:underline">
            {t("dashboard.examResults")} →
          </span>
        </Link>
      </motion.div>

      {list.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center"
        >
          <FileQuestion className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-sm font-medium text-[#64748B]">
            {showTestsLabel
              ? isAr
                ? "لا توجد اختبارات متاحة حالياً. سجّل في دورة لرؤية اختباراتها."
                : "No tests available yet. Enroll in a course to see its tests."
              : isAr
                ? "لا توجد امتحانات شاملة متاحة حالياً. سجّل في دورة لرؤية الامتحانات."
                : "No comprehensive exams available. Enroll in a course to see exams."}
          </p>
        </motion.div>
      ) : groupByCourse ? (
        <div className="space-y-4">
          {grouped.map((group) => {
            const expanded = expandedCourseKey === group.key
            return (
              <section
                key={group.key}
                className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCourseKey(expanded ? null : group.key)
                  }
                  className="flex w-full items-center gap-3 px-4 py-4 text-start hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-[#0F172A] truncate">
                      {group.title}
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      {group.exams.length}{" "}
                      {isAr ? "اختبار" : group.exams.length === 1 ? "test" : "tests"}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#94A3B8] transition-transform ${
                      expanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {expanded ? (
                  <div className="border-t border-[#E2E8F0] p-4">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {group.exams.map((exam, i) => (
                        <ExamCard
                          key={`${exam.kind}-${exam.id}`}
                          exam={exam}
                          index={i}
                          isAr={isAr}
                          isRTL={isRTL}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((exam, i) => (
            <ExamCard key={`${exam.kind}-${exam.id}`} exam={exam} index={i} isAr={isAr} isRTL={isRTL} />
          ))}
        </div>
      )}
    </div>
  )
}
