"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  BookOpen,
  Clock,
  Copy,
  FileQuestion,
  Loader2,
  Pencil,
  PlayCircle,
  UserPlus,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { CourseStudentPicker } from "@/components/admin/course-student-picker"
import QuizBuilder, {
  type QuizQuestion,
  createEmptyQuizQuestion,
  ensureQuizQuestions,
  ensureQuizSettings,
  DEFAULT_QUIZ_SETTINGS,
  sanitizeQuizQuestionsForStorage,
} from "@/components/admin/courses/quiz-builder"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { canStartQuizAttempt, normalizeQuizAttemptSettings } from "@/lib/quiz-attempt-policy"

export type HomeworkQuizRow = {
  id: string
  title: string
  titleAr?: string | null
  type: "QUIZ" | "ATTACHED"
  questionCount: number
  duration?: number
  isPublished: boolean
  assignedOnly: boolean
  assigneeCount: number
  courseId: string
  course: { id: string; title?: string; titleAr?: string; thumbnail?: string | null; slug?: string | null }
  chapter: { id: string; title?: string; titleAr?: string; order?: number }
  order?: number
  settings?: {
    duration?: number | null
    passingScore?: number | null
    maxAttempts?: number | null
    retakeUntilPass?: boolean
    randomizeQuestions?: boolean
    randomizeOptions?: boolean
    instructions?: string | null
  }
  myResult?: { score: number; passed: boolean; attempts: number } | null
}

type QuizGroup = {
  course: HomeworkQuizRow["course"]
  chapters: Array<{ chapter: HomeworkQuizRow["chapter"]; quizzes: HomeworkQuizRow[] }>
}

type PageMode = "student" | "educator"

type Props = {
  mode: PageMode
  apiScope?: "admin" | "instructor"
  editBasePath?: string
  courseContentPath?: (courseId: string) => string
}

function parseGroups(data: unknown): QuizGroup[] {
  const payload = data as { groups?: QuizGroup[] } | QuizGroup[] | null
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  return Array.isArray(payload.groups) ? payload.groups : []
}

function isStudentQuizPending(quiz: HomeworkQuizRow): boolean {
  const result = quiz.myResult
  const hasAttempt = Boolean(result && (result.attempts ?? 0) > 0)
  if (hasAttempt) return false
  const settings = normalizeQuizAttemptSettings({
    maxAttempts: quiz.settings?.maxAttempts ?? undefined,
    retakeUntilPass: Boolean(quiz.settings?.retakeUntilPass),
    passingScore: quiz.settings?.passingScore ?? 70,
  })
  return canStartQuizAttempt(settings, null).allowed
}

export function HomeworkQuizzesPage({
  mode,
  apiScope = "instructor",
  editBasePath,
  courseContentPath,
}: Props) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const searchParams = useSearchParams()
  const highlightQuizId = searchParams.get("highlight")
  const showPendingHighlights = searchParams.get("pending") === "1"
  const [mathapexHost, setMathapexHost] = useState(false)
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(new Set())
  const [editingQuiz, setEditingQuiz] = useState<HomeworkQuizRow | null>(null)
  const [assignQuiz, setAssignQuiz] = useState<HomeworkQuizRow | null>(null)
  const [cloningId, setCloningId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") setMathapexHost(isMathapexTenantHost(window.location.hostname))
  }, [])

  const fetcher = useCallback(() => {
    if (mode === "student") return api.getStudentHomeworkQuizzes()
    return api.getEducatorHomeworkQuizzes(apiScope)
  }, [mode, apiScope])

  const { data, loading, refetch } = useApi(fetcher, { deps: [mode, apiScope] })
  const groups = useMemo(() => parseGroups(data), [data])

  useEffect(() => {
    if (groups.length > 0 && expandedCourses.size === 0) {
      setExpandedCourses(new Set(groups.map((g) => g.course.id)))
    }
  }, [groups, expandedCourses.size])

  useEffect(() => {
    if (!groups.length || loading || mode !== "student") return
    if (!highlightQuizId && !showPendingHighlights) return
    setExpandedCourses((prev) => {
      const next = new Set(prev)
      let changed = false
      for (const group of groups) {
        const shouldExpand = highlightQuizId
          ? group.chapters.some((ch) => ch.quizzes.some((q) => q.id === highlightQuizId))
          : group.chapters.some((ch) => ch.quizzes.some((q) => isStudentQuizPending(q)))
        if (shouldExpand && !next.has(group.course.id)) {
          next.add(group.course.id)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [groups, loading, mode, highlightQuizId, showPendingHighlights])

  useEffect(() => {
    if (loading || !groups.length || mode !== "student") return
    if (!highlightQuizId && !showPendingHighlights) return
    let targetId: string | null = null
    if (highlightQuizId) {
      targetId = `homework-quiz-${highlightQuizId}`
    } else {
      for (const group of groups) {
        for (const chapter of group.chapters) {
          for (const quiz of chapter.quizzes) {
            if (isStudentQuizPending(quiz)) {
              targetId = `homework-quiz-${quiz.id}`
              break
            }
          }
          if (targetId) break
        }
        if (targetId) break
      }
    }
    if (!targetId) return
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [loading, groups, mode, highlightQuizId, showPendingHighlights])

  const toggleCourse = (courseId: string) => {
    setExpandedCourses((prev) => {
      const next = new Set(prev)
      if (next.has(courseId)) next.delete(courseId)
      else next.add(courseId)
      return next
    })
  }

  const handleClone = async (quiz: HomeworkQuizRow) => {
    setCloningId(quiz.id)
    try {
      const res = await api.cloneHomeworkQuiz(
        quiz.id,
        { title: `${quiz.title} (Copy)`, titleAr: quiz.titleAr ? `${quiz.titleAr} (نسخة)` : undefined },
        apiScope,
      )
      if (res.success) {
        showToast(isAr ? "تم نسخ الاختبار بنجاح" : "Quiz duplicated successfully", "success")
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل النسخ" : "Clone failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل النسخ" : "Clone failed", "error")
    } finally {
      setCloningId(null)
    }
  }

  const totalQuizzes = groups.reduce((sum, g) => sum + g.chapters.reduce((s, c) => s + c.quizzes.length, 0), 0)

  if (!mathapexHost && mode !== "student") {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
        <p className="text-[#64748B]">{isAr ? "متاح لـ MathApex Academy فقط" : "Available for MathApex Academy only"}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الواجبات / الاختبارات القصيرة" : "Quizzes / Homework"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr
            ? "واجبات موضوعية مرتبطة مباشرة بدروس الدورة أو مواضيع الجلسات اليومية"
            : "Topic-specific homework linked directly to course lessons or daily session topics"}
        </p>
        <p className="text-sm text-[#64748B] mt-1">
          {mode === "student"
            ? isAr
              ? "جميع اختبارات الواجبات المنشورة في دوراتك، مجمّعة حسب الموضوع"
              : "All published homework quizzes across your enrolled courses, grouped by topic"
            : isAr
              ? "إدارة ونسخ واختبارات الواجبات عبر جميع مواضيع الدورة"
              : "Manage, clone, and assign homework quizzes across all course topics"}
        </p>
        {totalQuizzes > 0 && (
          <p className="text-xs text-primary font-medium mt-2">
            {totalQuizzes} {isAr ? "اختبار" : totalQuizzes === 1 ? "quiz" : "quizzes"}
          </p>
        )}
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <FileQuestion className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد اختبارات بعد" : "No quizzes yet"}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group, gi) => {
            const expanded = expandedCourses.has(group.course.id)
            const courseTitle = isAr && group.course.titleAr ? group.course.titleAr : group.course.title
            return (
              <motion.div
                key={group.course.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: gi * 0.04 }}
                className="bg-white rounded-2xl border border-[#E2E8F0]/60 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCourse(group.course.id)}
                  className="w-full flex items-center gap-3 p-4 hover:bg-[#F8FAFC] transition-colors text-start"
                >
                  {expanded ? (
                    <ChevronDown className="w-5 h-5 text-[#94A3B8] shrink-0" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-[#94A3B8] shrink-0" />
                  )}
                  <BookOpen className="w-5 h-5 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[#0F172A] truncate">{courseTitle}</h3>
                    <p className="text-xs text-[#94A3B8]">
                      {group.chapters.reduce((s, c) => s + c.quizzes.length, 0)}{" "}
                      {isAr ? "اختبار" : "quizzes"}
                    </p>
                  </div>
                </button>

                <AnimatePresence>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-[#E2E8F0]/60"
                    >
                      {group.chapters.map((ch) => {
                        const chapterTitle = isAr && ch.chapter.titleAr ? ch.chapter.titleAr : ch.chapter.title
                        return (
                          <div key={ch.chapter.id} className="px-4 pb-4">
                            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide py-3 px-1">
                              {chapterTitle}
                            </p>
                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                              {ch.quizzes.map((quiz) => {
                                const isPending =
                                  mode === "student" &&
                                  (showPendingHighlights
                                    ? isStudentQuizPending(quiz)
                                    : highlightQuizId === quiz.id)
                                const isHighlighted =
                                  highlightQuizId === quiz.id || isPending
                                return (
                                  <QuizCard
                                    key={quiz.id}
                                    quiz={quiz}
                                    isAr={isAr}
                                    mode={mode}
                                    cloning={cloningId === quiz.id}
                                    highlighted={isHighlighted}
                                    pending={isPending}
                                    onClone={() => handleClone(quiz)}
                                    onEdit={() => setEditingQuiz(quiz)}
                                    onAssign={() => setAssignQuiz(quiz)}
                                    courseContentPath={courseContentPath}
                                  />
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>
      )}

      {editingQuiz && (
        <QuizEditModal
          quiz={editingQuiz}
          apiScope={apiScope}
          isAr={isAr}
          onClose={() => setEditingQuiz(null)}
          onSaved={() => {
            setEditingQuiz(null)
            refetch()
          }}
        />
      )}

      {assignQuiz && (
        <QuizAssignModal
          quiz={assignQuiz}
          apiScope={apiScope}
          isAr={isAr}
          onClose={() => setAssignQuiz(null)}
          onSaved={() => {
            setAssignQuiz(null)
            refetch()
          }}
        />
      )}
    </div>
  )
}

function QuizCard({
  quiz,
  isAr,
  mode,
  cloning,
  highlighted = false,
  pending = false,
  onClone,
  onEdit,
  onAssign,
  courseContentPath,
}: {
  quiz: HomeworkQuizRow
  isAr: boolean
  mode: PageMode
  cloning: boolean
  highlighted?: boolean
  pending?: boolean
  onClone: () => void
  onEdit: () => void
  onAssign: () => void
  courseContentPath?: (courseId: string) => string
}) {
  const title = isAr && quiz.titleAr ? quiz.titleAr : quiz.title
  const quizHref =
    mode === "student"
      ? `/learning/${quiz.courseId}/quiz/${quiz.id}`
      : courseContentPath
        ? courseContentPath(quiz.courseId)
        : `/learning/${quiz.courseId}`

  const result = quiz.myResult
  const hasAttempt = Boolean(result && (result.attempts ?? 0) > 0)
  const latestScore = hasAttempt ? Number(result!.score ?? 0) : null
  const settings = normalizeQuizAttemptSettings({
    maxAttempts: quiz.settings?.maxAttempts ?? undefined,
    retakeUntilPass: Boolean(quiz.settings?.retakeUntilPass),
    passingScore: quiz.settings?.passingScore ?? 70,
  })
  const progress = hasAttempt
    ? {
        attempts: result!.attempts ?? 0,
        passed: Boolean(result!.passed),
        bestScore: result!.score,
        lastScore: result!.score,
        history: [],
      }
    : null
  const gate = canStartQuizAttempt(settings, progress)
  const canStart = mode !== "student" || gate.allowed

  const ctaLabel =
    mode === "student"
      ? !canStart
        ? gate.reason === "passed"
          ? isAr
            ? "مكتمل"
            : "Completed"
          : isAr
            ? "انتهت المحاولات"
            : "No attempts left"
        : hasAttempt
          ? isAr
            ? "إعادة"
            : "Retake"
          : isAr
            ? "ابدأ"
            : "Start"
      : null

  return (
    <div
      id={`homework-quiz-${quiz.id}`}
      className={`rounded-xl border p-4 transition-colors ${
        highlighted
          ? "border-amber-300 bg-amber-50/90 ring-2 ring-amber-400/70 ring-offset-2 shadow-sm"
          : "border-[#E2E8F0]/80 bg-[#F8FAFC]/50 hover:border-primary/30"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-[#0F172A] text-sm leading-snug">
          {title}
          {latestScore != null ? (
            <span
              className={`ms-2 inline-flex align-middle text-xs font-bold tabular-nums ${
                result!.passed ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {latestScore.toFixed(0)}%
            </span>
          ) : null}
        </h4>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {pending && mode === "student" ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-white font-semibold">
              {isAr ? "بانتظارك" : "Pending"}
            </span>
          ) : null}
          {!quiz.isPublished && mode === "educator" && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
              {isAr ? "مسودة" : "Draft"}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#94A3B8]">
        <span>{quiz.questionCount} {isAr ? "سؤال" : "questions"}</span>
        {quiz.duration ? (
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {quiz.duration} {isAr ? "د" : "min"}
          </span>
        ) : null}
        {quiz.assignedOnly && (
          <span className="text-primary">{isAr ? "مخصص" : "Targeted"}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {mode === "student" ? (
          canStart ? (
            <Button asChild size="sm" className="rounded-lg bg-primary hover:bg-primary-hover text-white flex-1">
              <Link href={quizHref}>
                <PlayCircle className="w-3.5 h-3.5 me-1.5" />
                {ctaLabel}
              </Link>
            </Button>
          ) : (
            <Button size="sm" disabled className="rounded-lg flex-1 cursor-not-allowed">
              {ctaLabel}
            </Button>
          )
        ) : (
          <>
            <Button size="sm" variant="outline" className="rounded-lg flex-1" onClick={onEdit}>
              <Pencil className="w-3.5 h-3.5 me-1.5" />
              {isAr ? "تعديل" : "Edit"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg"
              onClick={onClone}
              disabled={cloning}
            >
              {cloning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
            <Button size="sm" variant="outline" className="rounded-lg" onClick={onAssign}>
              <UserPlus className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

function QuizEditModal({
  quiz,
  apiScope,
  isAr,
  onClose,
  onSaved,
}: {
  quiz: HomeworkQuizRow
  apiScope: "admin" | "instructor"
  isAr: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { showToast } = useStore()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState(quiz.title)
  const [titleAr, setTitleAr] = useState(quiz.titleAr ?? "")
  const [instructions, setInstructions] = useState("")
  const [isPublished, setIsPublished] = useState(quiz.isPublished)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [settings, setSettings] = useState(DEFAULT_QUIZ_SETTINGS)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api.getHomeworkQuizDetail(quiz.id, apiScope).then((res) => {
      if (cancelled) return
      const d = (res.success ? res.data : res) as {
        title?: string
        titleAr?: string
        instructions?: string
        isPublished?: boolean
        questions?: unknown
        settings?: Record<string, unknown>
      }
      setTitle(d.title ?? quiz.title)
      setTitleAr(d.titleAr ?? quiz.titleAr ?? "")
      setInstructions(d.instructions ?? "")
      setIsPublished(d.isPublished !== false)
      setQuestions(ensureQuizQuestions(d.questions))
      const raw = d.settings ?? {}
      setSettings(
        ensureQuizSettings({
          passingScore: raw.passingScore ?? 60,
          timeLimit: raw.duration ?? 0,
          timeLimitEnabled: !!(raw.duration && Number(raw.duration) > 0),
          maxAttempts: raw.maxAttempts ?? 0,
          randomizeQuestions: raw.randomizeQuestions ?? false,
          randomizeOptions: raw.randomizeOptions ?? false,
        }),
      )
      setLoading(false)
    }).catch(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [quiz.id, apiScope, quiz.title, quiz.titleAr])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api.updateHomeworkQuiz(
        quiz.id,
        {
          title,
          titleAr: titleAr || title,
          instructions,
          isPublished,
          duration: settings.timeLimitEnabled ? settings.timeLimit : 0,
          questions: sanitizeQuizQuestionsForStorage(questions),
          settings: {
            passingScore: settings.passingScore,
            duration: settings.timeLimitEnabled ? settings.timeLimit : null,
            maxAttempts: settings.maxAttempts,
            randomizeQuestions: settings.randomizeQuestions,
            randomizeOptions: settings.randomizeOptions,
          },
        },
        apiScope,
      )
      if (res.success) {
        showToast(isAr ? "تم الحفظ" : "Saved", "success")
        onSaved()
      } else {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-[#E2E8F0]">
          <h3 className="font-bold text-lg text-[#0F172A]">{isAr ? "تعديل الاختبار" : "Edit Quiz"}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#F1F5F9]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-[#64748B]">{isAr ? "العنوان (EN)" : "Title (EN)"}</label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#64748B]">{isAr ? "العنوان (AR)" : "Title (AR)"}</label>
                  <Input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} className="mt-1" dir="rtl" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-[#64748B]">{isAr ? "التعليمات" : "Instructions"}</label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-input px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                <span className="text-sm text-[#64748B]">{isAr ? "منشور للطلاب" : "Published to students"}</span>
              </div>
              <QuizBuilder
                questions={questions}
                settings={settings}
                onQuestionsChange={setQuestions}
                onSettingsChange={setSettings}
                isAr={isAr}
                embedded
                questionReorderEnabled
                uploadScope="instructor"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((q) => [...q, createEmptyQuizQuestion()])}
              >
                {isAr ? "إضافة سؤال" : "Add question"}
              </Button>
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-[#E2E8F0]">
          <Button variant="outline" onClick={onClose}>{isAr ? "إلغاء" : "Cancel"}</Button>
          <Button onClick={handleSave} disabled={saving || loading} className="bg-primary hover:bg-primary-hover text-white">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function QuizAssignModal({
  quiz,
  apiScope,
  isAr,
  onClose,
  onSaved,
}: {
  quiz: HomeworkQuizRow
  apiScope: "admin" | "instructor"
  isAr: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { showToast } = useStore()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [assignedOnly, setAssignedOnly] = useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    api.getHomeworkQuizAssignees(quiz.id, apiScope).then((res) => {
      if (cancelled) return
      const d = (res.success ? res.data : res) as { assignedOnly?: boolean; assignees?: Array<{ studentId: string }> }
      setAssignedOnly(d.assignedOnly ?? false)
      setSelectedStudentIds((d.assignees ?? []).map((a) => a.studentId))
      setLoading(false)
    }).catch(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [quiz.id, apiScope])

  const handleSave = async () => {
    if (assignedOnly && selectedStudentIds.length === 0) {
      showToast(isAr ? "اختر طالباً واحداً على الأقل" : "Select at least one student", "error")
      return
    }
    setSaving(true)
    try {
      const res = await api.setHomeworkQuizAssignees(
        quiz.id,
        { studentIds: selectedStudentIds, assignedOnly },
        apiScope,
      )
      if (res.success) {
        showToast(isAr ? "تم تحديث التعيين" : "Assignment updated", "success")
        onSaved()
      } else {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b border-[#E2E8F0]">
          <h3 className="font-bold text-lg text-[#0F172A]">{isAr ? "تعيين للطلاب" : "Assign to Students"}</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#F1F5F9]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <p className="text-sm text-[#64748B]">
                {isAr
                  ? "عيّن هذا الاختبار لطلاب محددين بدلاً من الفصل بأكمله"
                  : "Assign this quiz to specific students instead of the entire class"}
              </p>
              <div className="flex items-center gap-3">
                <Switch checked={assignedOnly} onCheckedChange={setAssignedOnly} />
                <span className="text-sm">{isAr ? "تعيين مخصص فقط" : "Targeted assignment only"}</span>
              </div>
              {assignedOnly && (
                <CourseStudentPicker
                  courseId={quiz.courseId}
                  selectedStudentIds={selectedStudentIds}
                  onChange={setSelectedStudentIds}
                  isAr={isAr}
                />
              )}
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-[#E2E8F0]">
          <Button variant="outline" onClick={onClose}>{isAr ? "إلغاء" : "Cancel"}</Button>
          <Button onClick={handleSave} disabled={saving || loading} className="bg-primary hover:bg-primary-hover text-white">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  )
}
