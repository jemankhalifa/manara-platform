"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  FileText,
  Calendar,
  CheckCircle,
  XCircle,
  Lock,
  BookOpen,
} from "lucide-react"
import { resolveImageUrl, safeStr, toSameOriginUploadSrc } from "@/lib/utils"
import { canStartQuizAttempt, normalizeQuizAttemptSettings } from "@/lib/quiz-attempt-policy"

export type PastTrialModule = {
  id: string
  title?: string
  titleAr?: string | null
  moduleSlot?: number | null
  questionsCount?: number
  duration?: number
  passingScore?: number
  maxAttempts?: number
  retakeUntilPass?: boolean
  myResult?: { score: number; passed: boolean; attempts: number } | null
}

export type MathapexStudentExamItem = {
  id: string
  kind?: "comprehensive_exam" | "mathapex_test" | "course_quiz"
  isPastTrial?: boolean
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
  region?: string | null
  coverUrl?: string | null
  myResult?: { score: number; passed: boolean; attempts: number } | null
  module1?: PastTrialModule | null
  module2?: PastTrialModule | null
  modules?: PastTrialModule[]
  lessonId?: string
  courseId?: string
  sourceCourseId?: string
}

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
]

function monthLabel(month: number, year: number, isAr: boolean) {
  const name = isAr ? MONTHS_AR[month - 1] : MONTHS_EN[month - 1]
  return `${name} ${year}`
}

function coverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

function periodKey(exam: MathapexStudentExamItem): string | null {
  const m = Number(exam.examMonth)
  const y = Number(exam.examYear)
  if (!m || !y || m < 1 || m > 12) return null
  return `${y}-${m}`
}

function courseIdOf(exam: MathapexStudentExamItem): string {
  return exam.course?.id || exam.courseId || exam.sourceCourseId || "__general__"
}

function courseTitleOf(exam: MathapexStudentExamItem, isAr: boolean, fallbackMap: Map<string, string>) {
  const id = courseIdOf(exam)
  const fromExam = isAr
    ? exam.course?.titleAr?.trim() || exam.course?.title?.trim() || ""
    : exam.course?.title?.trim() || exam.course?.titleAr?.trim() || ""
  if (fromExam) return fromExam
  if (id !== "__general__" && fallbackMap.get(id)) return fallbackMap.get(id)!
  return isAr ? "تجارب سابقة" : "Past Trials"
}

/** Past Trial parents only — never homework / course quizzes. */
function isPastTrialExam(exam: MathapexStudentExamItem): boolean {
  if (exam.kind === "course_quiz" || exam.kind === "comprehensive_exam") return false
  if (exam.isPastTrial === true) return true
  if (exam.kind !== "mathapex_test") return false
  return Boolean(exam.module1 || exam.module2 || (exam.modules && exam.modules.length > 0))
}

function moduleCanStart(mod: PastTrialModule | null | undefined): boolean {
  if (!mod) return false
  if ((mod.questionsCount ?? 0) <= 0) return false
  const settings = normalizeQuizAttemptSettings({
    maxAttempts: mod.maxAttempts ?? 1,
    retakeUntilPass: Boolean(mod.retakeUntilPass),
    passingScore: mod.passingScore ?? 70,
  })
  const progress = mod.myResult
    ? {
        attempts: mod.myResult.attempts ?? 0,
        passed: Boolean(mod.myResult.passed),
        bestScore: mod.myResult.score,
        lastScore: mod.myResult.score,
        history: [],
      }
    : null
  return canStartQuizAttempt(settings, progress).allowed
}

type Props = {
  exams: MathapexStudentExamItem[]
  enrolledCourseTitles: Map<string, string>
  isAr: boolean
  isRTL: boolean
  loading?: boolean
}

export function MathapexStudentTestsLayout({
  exams,
  enrolledCourseTitles,
  isAr,
  isRTL: _isRTL,
  loading,
}: Props) {
  const [courseFilter, setCourseFilter] = useState("all")

  /** Past Trials page never lists homework / course quizzes / plain comprehensive exams. */
  const pastTrialExams = useMemo(() => exams.filter(isPastTrialExam), [exams])

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const exam of pastTrialExams) {
      const id = courseIdOf(exam)
      if (!map.has(id)) map.set(id, courseTitleOf(exam, isAr, enrolledCourseTitles))
    }
    return [...map.entries()]
      .map(([key, title]) => ({ key, title }))
      .sort((a, b) => {
        if (a.key === "__general__") return 1
        if (b.key === "__general__") return -1
        return a.title.localeCompare(b.title)
      })
  }, [pastTrialExams, isAr, enrolledCourseTitles])

  const filtered = useMemo(() => {
    return pastTrialExams.filter((exam) => {
      if (courseFilter !== "all" && courseIdOf(exam) !== courseFilter) return false
      return true
    })
  }, [pastTrialExams, courseFilter])

  const stats = useMemo(() => {
    const years = pastTrialExams
      .map((e) => Number(e.examYear))
      .filter((y) => y > 0)
    const months = new Set(
      pastTrialExams.map((e) => periodKey(e)).filter(Boolean) as string[],
    )
    const minYear = years.length ? Math.min(...years) : null
    const maxYear = years.length ? Math.max(...years) : null
    return {
      total: pastTrialExams.length,
      pastTrials: pastTrialExams.length,
      months: months.size,
      range:
        minYear && maxYear
          ? minYear === maxYear
            ? String(minYear)
            : `${minYear}-${maxYear}`
          : "—",
    }
  }, [pastTrialExams])

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9] px-4 py-10 sm:px-8 text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/35 bg-[color-mix(in_srgb,var(--color-primary)_12%,transparent)] px-4 py-1.5 text-sm font-semibold text-[var(--color-primary)]">
          <FileText className="h-4 w-4" />
          {isAr ? "تجارب سابقة" : "Past Trials"}
        </span>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
          {isAr ? "تدرب على " : "Practice on "}
          <span className="text-[var(--color-primary)]">
            {isAr ? "اختبارات حقيقية" : "Real Tests"}
          </span>
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-sm text-[#64748B] sm:text-base">
          {isAr
            ? "التجارب السابقة تحتوي على Module 1 و Module 2. يمكن للطالب البدء بأي وحدة دون إكمال الأخرى."
            : "Past Trials include Module 1 and Module 2. Students can start either module independently."}
        </p>

        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-sm">
            <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.total}</p>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {isAr ? "امتحان متاح" : "Tests Available"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-sm">
            <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.pastTrials}</p>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {isAr ? "تجارب سابقة" : "Past Trials"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-sm">
            <p className="text-2xl font-bold text-[var(--color-primary)]">{stats.range}</p>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {isAr ? "نطاق السنوات" : "Time Coverage"}
            </p>
          </div>
        </div>
      </section>

      {courseOptions.length > 0 ? (
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
            {isAr ? "حسب الكورس" : "By course"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCourseFilter("all")}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                courseFilter === "all"
                  ? "bg-[#0F172A] text-white"
                  : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#0F172A]/30"
              }`}
            >
              {isAr ? "كل الكورسات" : "All courses"}
            </button>
            {courseOptions.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCourseFilter(c.key)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  courseFilter === c.key
                    ? "bg-[#0F172A] text-white"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-[#CBD5E1]" />
          <p className="text-sm font-medium text-[#64748B]">
            {isAr ? "لا توجد تجارب سابقة بهذا الفلتر" : "No Past Trials match this filter"}
          </p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((exam) => {
            const title = isAr ? exam.titleAr || exam.title : exam.title
            const cover = coverSrc(exam.coverUrl)
            const result = exam.myResult
            const hasResult = Boolean(result && (result.attempts ?? 0) > 0)
            const month = periodKey(exam)
            const period = month
              ? monthLabel(Number(exam.examMonth), Number(exam.examYear), isAr)
              : null
            const region = String(exam.region || "").trim()
            const m1 = exam.module1
            const m2 = exam.module2

            const renderModuleBtn = (slot: 1 | 2, mod: PastTrialModule | null | undefined) => {
              const hasQuestions = (mod?.questionsCount ?? 0) > 0
              const canStartMod = hasQuestions && moduleCanStart(mod)
              const done = Boolean(mod?.myResult && (mod.myResult.attempts ?? 0) > 0)
              const modHref = mod?.id ? `/tests/${mod.id}` : `/tests/${exam.id}`
              const label = slot === 1 ? "Module 1" : "Module 2"
              const sub = done
                ? `${Number(mod!.myResult!.score).toFixed(0)}%`
                : !hasQuestions
                  ? isAr ? "قريباً" : "Coming soon"
                  : isAr ? "ابدأ" : "Start"

              if (!canStartMod && !done) {
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-3 text-xs font-semibold text-[#94A3B8] cursor-not-allowed"
                  >
                    {!hasQuestions ? <Lock className="h-3.5 w-3.5" /> : null}
                    <span>{label}</span>
                    <span className="font-normal">{sub}</span>
                  </button>
                )
              }

              return (
                <Link
                  key={slot}
                  href={modHref}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    done
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-[var(--color-primary)]/35 bg-[color-mix(in_srgb,var(--color-primary)_8%,white)] text-[var(--color-primary)] hover:bg-[color-mix(in_srgb,var(--color-primary)_14%,white)]"
                  }`}
                >
                  {done ? <CheckCircle className="h-3.5 w-3.5" /> : null}
                  <span>{label}</span>
                  <span className="font-normal">{sub}</span>
                </Link>
              )
            }

            return (
              <article
                key={`${exam.kind ?? "exam"}-${exam.id}`}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition hover:border-[var(--color-primary)]/30 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] bg-[#F1F5F9]">
                  {cover ? (
                    <Image
                      src={cover}
                      alt={safeStr(title)}
                      fill
                      className="object-cover"
                      sizes="320px"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FileText className="h-12 w-12 text-[#CBD5E1]" />
                    </div>
                  )}
                  {hasResult ? (
                    <span
                      className={`absolute end-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow ${
                        result!.passed ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
                      }`}
                    >
                      {result!.passed ? (
                        <CheckCircle className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {isAr ? "النتيجة" : "Score"} {Number(result!.score ?? 0).toFixed(0)}%
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                    {period ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {period}
                      </span>
                    ) : null}
                    {region ? (
                      <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 font-medium text-[#475569]">
                        {region}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mb-1 text-base font-bold leading-snug text-[#0F172A]">
                    {safeStr(title)}
                  </h3>
                  <p className="mb-3 inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
                    <BookOpen className="h-3.5 w-3.5" />
                    {courseTitleOf(exam, isAr, enrolledCourseTitles)}
                  </p>

                  <div className="mt-auto grid grid-cols-2 gap-2">
                    {renderModuleBtn(1, m1)}
                    {renderModuleBtn(2, m2)}
                  </div>
                  {hasResult ? (
                    <p className="mt-3 text-center text-xs text-[#64748B]">
                      {isAr
                        ? `النتيجة المجمّعة من Module 1 + Module 2: ${Number(result!.score).toFixed(0)}%`
                        : `Combined Module 1 + Module 2 score: ${Number(result!.score).toFixed(0)}%`}
                    </p>
                  ) : null}
                </div>
              </article>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
