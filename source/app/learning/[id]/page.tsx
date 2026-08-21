"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { sortQuizRowsByOrder } from "@/lib/quiz-question-order"
import { extractAttemptStatusFromQuizResponse } from "@/lib/quiz-attempt-client"
import { safeStr, courseThumbnailUrl } from "@/lib/utils"
import {
  ChevronLeft,
  ChevronRight,
  Play,
  CheckCircle,
  CheckCircle2,
  FileText,
  Download,
  StickyNote,
  Menu,
  X,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  Trophy,
  Sparkles,
  ChevronDown,
  BarChart3,
  MessageSquare,
  Bookmark,
  Share2,
  ThumbsUp,
  Zap,
  ClipboardCheck,
} from "lucide-react"
import { LearningAssignmentLesson } from "@/components/assignments/learning-assignment-lesson"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import PDFViewer from "@/components/ui/pdf-viewer"
import { Skeleton } from "@/components/ui/skeleton"
import VideoWatermark from "@/components/learning/video-watermark"
import { ExternalVideoPlayer } from "@/components/learning/external-video-player"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://e.anmka.com/api"
const UPLOADS_BASE = API_BASE.replace(/\/api\/?$/, "") || "https://e.anmka.com"

function formatDuration(seconds: number): string {
  const m = Math.floor((seconds ?? 0) / 60)
  const s = Math.floor((seconds ?? 0) % 60)
  return `${m}:${s.toString().padStart(2, "0")}`
}

function getFullUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  // Use same-origin for iframe/embed (PDF, video) so Next.js proxy works - avoids "localhost refused to connect"
  if (typeof window !== "undefined") {
    return window.location.origin + normalized
  }
  return `${UPLOADS_BASE}${normalized}`
}

/** True when lesson.content is serialized quiz payload ({ questions, settings }), not human-readable text. */
function isQuizContentJson(value: string | null | undefined): boolean {
  const raw = (value || "").trim()
  if (!raw.startsWith("{")) return false
  try {
    const parsed = JSON.parse(raw) as { questions?: unknown }
    return Array.isArray(parsed?.questions)
  } catch {
    return false
  }
}

function lessonAboutText(
  lesson: { type?: string; content?: string; description?: string },
  courseDescription: string,
  emptyFallback: string,
): string {
  const type = String(lesson.type || "").toUpperCase()
  const description = (lesson.description || "").trim()
  const content = (lesson.content || "").trim()
  if (type === "QUIZ" || isQuizContentJson(content)) {
    return description || courseDescription || emptyFallback
  }
  if (type === "TEXT") {
    return content || description || courseDescription || emptyFallback
  }
  return description || content || courseDescription || emptyFallback
}

type LessonKind = "VIDEO" | "PDF" | "TEXT" | "QUIZ" | "ASSIGNMENT" | "OTHER"

function looksLikePdfUrl(url: string | null | undefined): boolean {
  if (!url?.trim()) return false
  const path = url.split("?")[0].split("#")[0].toLowerCase()
  return path.endsWith(".pdf") || path.includes(".pdf")
}

function resolveLessonKind(lesson: {
  type?: string
  pdfUrl?: string | null
  videoUrl?: string | null
}): LessonKind {
  const raw = String(lesson.type || "").toUpperCase()
  if (raw === "QUIZ") return "QUIZ"
  if (raw === "ASSIGNMENT") return "ASSIGNMENT"
  if (raw === "TEXT") return "TEXT"
  if (raw === "PDF" || (lesson.pdfUrl && String(lesson.pdfUrl).trim()) || looksLikePdfUrl(lesson.videoUrl)) {
    return "PDF"
  }
  if (raw === "VIDEO" || (lesson.videoUrl && String(lesson.videoUrl).trim())) return "VIDEO"
  return "OTHER"
}

function getLessonPdfSrc(lesson: {
  pdfUrl?: string | null
  videoUrl?: string | null
}): string | null {
  if (lesson.pdfUrl?.trim()) return lesson.pdfUrl.trim()
  if (looksLikePdfUrl(lesson.videoUrl)) return lesson.videoUrl!.trim()
  return null
}

function LessonVideoPlayer({
  videoUrl,
  title,
  onEnded,
  studentPhone,
  watermarkEnabled,
}: {
  videoUrl: string | null | undefined
  title: string
  onEnded?: () => void
  studentPhone?: string | null
  watermarkEnabled?: boolean
}) {
  const { locale } = useI18n()
  const showWatermark = watermarkEnabled && !!studentPhone?.trim()

  if (!videoUrl?.trim()) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-[#1a1a2e]">
        <p className="text-white/60">{locale === "ar" ? "لا يوجد فيديو لهذا الدرس" : "No video for this lesson"}</p>
      </div>
    )
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden">
      <ExternalVideoPlayer
        videoUrl={videoUrl}
        title={title}
        onEnded={onEnded}
        resolveRelativeUrl={getFullUrl}
        className="aspect-video"
      />
      <VideoWatermark phone={studentPhone} enabled={showWatermark} />
    </div>
  )
}

function ProgressRing({ value, size = 40, strokeWidth = 3.5 }: { value: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(37,99,235,0.15)" strokeWidth={strokeWidth} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#progressGrad)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      <defs>
        <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--color-primary)" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function LearningPage() {
  const params = useParams()
  const id = (params?.id ?? "") as string
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isPurchased, isLoggedIn, user } = useStore()
  const { locale, dir, t } = useI18n()
  const isRTL = dir === "rtl"

  const { data: apiCourse, loading: courseLoading, error: courseError } = useApi(() => api.getCourse(id as string), { deps: [id], immediate: !!id })
  const purchased = id ? isPurchased(id as string) : false
  const { data: apiCurriculum, loading: curriculumLoading, error: curriculumError, refetch: refetchCurriculum } = useApi(() => api.getCourseCurriculum(id as string), { deps: [id, isLoggedIn, purchased], immediate: !!id })
  const { data: progressData } = useApi(() => api.getCourseProgress(id as string), { deps: [id], immediate: !!id })
  const { data: watermarkStatus } = useApi(() => api.getVideoWatermarkStatus(), { immediate: isLoggedIn })

  const course = useMemo(() => {
    if (!apiCourse || typeof apiCourse !== "object") return null
    const c = apiCourse as Record<string, unknown>
    const inst = c.instructor
    const name = typeof inst === "string" ? inst : (inst && typeof inst === "object" && "name" in inst && typeof (inst as { name?: string }).name === "string" ? (inst as { name: string }).name : "")
    return {
      id: String(c.id ?? id),
      titleAr: (c.titleAr as string) ?? (c.title as string) ?? "",
      titleEn: (c.titleEn as string) ?? (c.title as string) ?? "",
      descriptionAr: (c.descriptionAr as string) ?? (c.description as string) ?? "",
      descriptionEn: (c.descriptionEn as string) ?? (c.description as string) ?? "",
      instructorAr: name,
      instructorEn: name,
      thumbnail: courseThumbnailUrl(c.thumbnail),
      rating: Number(c.averageRating ?? c.rating ?? 4.5),
      students: Number(c.totalStudents ?? c.students ?? 0),
    }
  }, [apiCourse, id])

  const curriculum = useMemo(() => {
    const raw = apiCurriculum as {
      chapters?: Array<{
        title?: string
        titleAr?: string
        titleEn?: string
        lessons?: Array<{
          id?: string
          title?: string
          titleAr?: string
          titleEn?: string
          type?: string
          duration?: number
          isFree?: boolean
          isPreview?: boolean
          isLocked?: boolean
          hasAccess?: boolean
          videoUrl?: string
          content?: string
          pdfUrl?: string
          description?: string
          myResult?: { score: number; passed: boolean; attempts: number } | null
          attachments?: Array<{ id?: string; name?: string; url?: string; type?: string; size?: number }>
        }>
      }>
    } | null
    if (!raw?.chapters || !Array.isArray(raw.chapters)) return []
    return raw.chapters.map((s) => ({
      titleAr: s.titleAr || s.title || "",
      titleEn: s.titleEn || s.title || "",
      lessons: (s.lessons || []).map((l) => {
        const pdfUrl = l.pdfUrl ?? null
        const videoUrl = l.videoUrl ?? null
        const kind = resolveLessonKind({ type: l.type, pdfUrl, videoUrl })
        const myResult =
          l.myResult && (l.myResult.attempts ?? 0) > 0
            ? {
                score: Number(l.myResult.score) || 0,
                passed: Boolean(l.myResult.passed),
                attempts: Number(l.myResult.attempts) || 0,
              }
            : null
        return {
        id: (l.id as string) || "",
        titleAr: (l.titleAr as string) || (l.title as string) || "",
        titleEn: (l.titleEn as string) || (l.title as string) || "",
        kind,
        type: kind === "OTHER" ? String(l.type || "VIDEO").toUpperCase() : kind,
        duration: formatDuration(Number(l.duration ?? 0)),
        durationSeconds: Number(l.duration ?? 0),
        free: (l.isFree ?? false) || (l.isPreview ?? false),
        isLocked: l.isLocked === true,
        hasAccess: l.hasAccess !== false,
        videoUrl,
        content: isQuizContentJson(l.content) ? "" : (l.content ?? ""),
        description: l.description ?? "",
        pdfUrl,
        myResult,
        attachments: (l.attachments || []).map((a) => ({
          id: a.id ?? "",
          name: a.name ?? "",
          url: getFullUrl(a.url),
          type: a.type ?? "file",
          size: a.size ?? 0,
        })),
      }}),
    }))
  }, [apiCurriculum])

  const allLessons = useMemo(() => curriculum.flatMap((section) => section.lessons), [curriculum])

  useEffect(() => {
    if (!isLoggedIn) { router.push("/login"); return }
    if (id && !isPurchased(id as string)) { router.push(`/courses/${id}`); return }
  }, [isLoggedIn, isPurchased, id, router])

  const [currentLessonId, setCurrentLessonId] = useState("")
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())

  useEffect(() => {
    const prog = progressData as { progress?: Array<{ lessonId?: string; completed?: boolean }> } | null
    if (prog?.progress && Array.isArray(prog.progress)) {
      setCompletedLessons(new Set(prog.progress.filter((p) => p.completed && p.lessonId).map((p) => p.lessonId!)))
    }
  }, [progressData])

  useEffect(() => {
    if (allLessons.length === 0) return
    const fromUrl = searchParams.get("lesson")
    if (fromUrl && allLessons.some((l) => l.id === fromUrl)) {
      if (currentLessonId !== fromUrl) setCurrentLessonId(fromUrl)
      return
    }
    if (!currentLessonId) setCurrentLessonId(allLessons[0].id)
  }, [allLessons, currentLessonId, searchParams])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [noteSaveStatus, setNoteSaveStatus] = useState<"idle" | "saving" | "saved">("idle")

  const { data: notesData } = useApi(
    () =>
      currentLessonId
        ? api.getLessonNotes(currentLessonId)
        : Promise.resolve({ success: true, data: null } as { success: boolean; data: null }),
    { deps: [currentLessonId], immediate: !!currentLessonId }
  )
  useEffect(() => {
    if (currentLessonId && notesData && typeof notesData === "object" && "content" in notesData) {
      setNotes((prev) => ({ ...prev, [currentLessonId]: (notesData as { content?: string }).content || "" }))
    }
  }, [notesData, currentLessonId])

  const { data: quizData } = useApi(
    () =>
      currentLessonId
        ? api.getLessonQuiz(currentLessonId)
        : Promise.resolve({ success: true, data: null } as { success: boolean; data: null }),
    { deps: [currentLessonId], immediate: !!currentLessonId }
  )
  const quizQuestions = useMemo(() => {
    const parseOptions = (
      optionsRaw: unknown,
      idx: number
    ): Array<{ id: string; textAr: string; textEn: string; image?: string; isCorrect: boolean }> => {
      let rows: Array<Record<string, unknown>> = []
      if (Array.isArray(optionsRaw)) {
        rows = optionsRaw as Array<Record<string, unknown>>
      } else if (typeof optionsRaw === "string" && optionsRaw.trim()) {
        try {
          const parsed = JSON.parse(optionsRaw)
          if (Array.isArray(parsed)) rows = parsed as Array<Record<string, unknown>>
        } catch {
          rows = []
        }
      }
      return rows.map((o, i) => ({
        id: String(o.id ?? `opt-${idx}-${i}`),
        textAr: String(o.textAr ?? o.text ?? ""),
        textEn: String(o.textEn ?? o.text ?? ""),
        image: typeof o.image === "string" ? o.image : undefined,
        isCorrect: Boolean(o.isCorrect),
      }))
    }

    const mapRow = (qq: Record<string, unknown>, idx: number) => ({
      id: String(qq.id ?? `q-${idx}`),
      type: (String(qq.type || "mcq") === "short_answer" || String(qq.type || "mcq") === "multiple_short_answer"
        ? String(qq.type)
        : String(qq.type || "mcq").replace("multiple_choice", "mcq")) as
        | "mcq"
        | "true_false"
        | "mcq_image"
        | "image_select"
        | "short_answer"
        | "multiple_short_answer",
      questionAr: String(qq.questionAr ?? ""),
      questionEn: String(qq.questionEn ?? qq.question ?? ""),
      image: (qq.questionImageUrl || qq.image || undefined) as string | undefined,
      options: parseOptions(qq.options, idx),
      answerExplanation: typeof qq.answerExplanation === "string" ? qq.answerExplanation : undefined,
      correctAnswerText: typeof qq.correctAnswerText === "string" ? qq.correctAnswerText : undefined,
    })

    if (quizData && typeof quizData === "object" && "questions" in quizData) {
      const q = (quizData as { questions?: unknown }).questions
      if (Array.isArray(q)) {
        return sortQuizRowsByOrder(q as Array<Record<string, unknown>>).map((qq, idx) =>
          mapRow(qq, idx),
        )
      }
    }
    // flat quiz rows from API
    if (Array.isArray(quizData)) {
      return sortQuizRowsByOrder(quizData as Array<Record<string, unknown>>).map((qq, idx) =>
        mapRow(qq, idx),
      )
    }
    return []
  }, [quizData, currentLessonId])

  const quizAttemptStatus = useMemo(
    () => extractAttemptStatusFromQuizResponse(quizData),
    [quizData],
  )
  const currentLessonQuizResult = useMemo(() => {
    const lesson = allLessons.find((l) => l.id === currentLessonId) as
      | { myResult?: { score: number; passed: boolean; attempts: number } | null }
      | undefined
    return lesson?.myResult ?? null
  }, [allLessons, currentLessonId])
  const quizHasAttempt = Boolean(
    (quizAttemptStatus && (quizAttemptStatus.progress.attempts ?? 0) > 0) ||
      (currentLessonQuizResult && (currentLessonQuizResult.attempts ?? 0) > 0),
  )
  const quizLatestScore = quizHasAttempt
    ? Number(
        quizAttemptStatus && (quizAttemptStatus.progress.attempts ?? 0) > 0
          ? (quizAttemptStatus.progress.lastScore ??
              quizAttemptStatus.progress.bestScore ??
              0)
          : (currentLessonQuizResult?.score ?? 0),
      )
    : null
  const quizPassed =
    Boolean(quizAttemptStatus?.progress.passed) || Boolean(currentLessonQuizResult?.passed)
  const quizCanStart = !quizAttemptStatus || quizAttemptStatus.canAttempt
  const quizCtaLabel = !quizCanStart
    ? quizAttemptStatus?.reason === "passed"
      ? locale === "ar"
        ? "مكتمل"
        : "Completed"
      : locale === "ar"
        ? "انتهت المحاولات"
        : "No attempts left"
    : quizHasAttempt
      ? locale === "ar"
        ? "إعادة"
        : "Retake"
      : locale === "ar"
        ? "ابدأ"
        : "Start"

  const [activeTab, setActiveTab] = useState("description")
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set())
  useEffect(() => {
    if (curriculum.length > 0) setExpandedSections(new Set(curriculum.map((_, i) => i)))
  }, [curriculum])

  const progressValue = useMemo(
    () => (allLessons.length > 0 ? Math.round((completedLessons.size / allLessons.length) * 100) : 0),
    [completedLessons, allLessons.length]
  )

  const sectionProgress = useMemo(() => {
    return curriculum.map((section) => {
      const completed = section.lessons.filter((l) => completedLessons.has(l.id)).length
      return { completed, total: section.lessons.length, pct: Math.round((completed / section.lessons.length) * 100) }
    })
  }, [completedLessons, curriculum])

  const goToLesson = useCallback((lessonId: string) => {
    setCurrentLessonId(lessonId)
    setNoteSaveStatus("idle")
  }, [])

  const goNext = () => {
    if (currentIndex < allLessons.length - 1) goToLesson(allLessons[currentIndex + 1].id)
  }
  const goPrev = () => {
    if (currentIndex > 0) goToLesson(allLessons[currentIndex - 1].id)
  }

  const toggleComplete = useCallback((lessonId: string) => {
    setCompletedLessons((prev) => {
      const next = new Set(prev)
      if (next.has(lessonId)) {
        next.delete(lessonId)
      } else {
        next.add(lessonId)
        api.completeLesson(lessonId)
          .then(() => {
            void refetchCurriculum()
          })
          .catch(() => {})
      }
      return next
    })
  }, [refetchCurriculum])

  const toggleSection = (idx: number) => {
    setExpandedSections((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const handleSaveNote = useCallback(async () => {
    setNoteSaveStatus("saving")
    try {
      const content = notes[currentLessonId] ?? ""
      const res = await api.saveLessonNotes(currentLessonId, content)
      if (res.success) {
        setNoteSaveStatus("saved")
      } else {
        setNoteSaveStatus("idle")
      }
    } catch {
      setNoteSaveStatus("idle")
    }
  }, [notes, currentLessonId])

  const PrevIcon = isRTL ? ChevronRight : ChevronLeft
  const NextIcon = isRTL ? ChevronLeft : ChevronRight
  const BackIcon = isRTL ? ArrowRight : ArrowLeft

  const courseTitle = course
    ? locale === "ar"
      ? course.titleAr
      : course.titleEn
    : ""

  if (!course) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col bg-[#F8FAFC]" dir={dir}>
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:h-16 sm:px-5">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ms-auto h-2 w-40 rounded-full" />
        </header>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <aside className="hidden w-[340px] shrink-0 flex-col border-e border-[#E2E8F0] bg-white md:flex">
            <div className="space-y-3 border-b border-[#E2E8F0] p-4">
              <div className="flex gap-3">
                <Skeleton className="h-12 w-16 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-7 w-7 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-2 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </aside>
          <main className="min-w-0 flex-1 overflow-y-auto">
            <Skeleton className="aspect-video w-full rounded-none" />
            <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          </main>
        </div>
      </div>
    )
  }

  const currentIndex = allLessons.findIndex((l) => l.id === currentLessonId)
  const currentLesson = allLessons[currentIndex] ?? allLessons[0]
  const currentPdfSrc = currentLesson ? getLessonPdfSrc(currentLesson) : null
  const contentPending = courseLoading || curriculumLoading || !apiCurriculum
  const contentLoadFailed = !contentPending && (!!courseError || !!curriculumError || (!apiCurriculum && !curriculumLoading))

  if (!currentLesson) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col bg-[#F8FAFC]" dir={dir}>
        <header className="relative z-50 flex h-14 shrink-0 items-center gap-2 border-b border-[#E2E8F0] bg-white px-3 shadow-sm sm:h-16 sm:gap-3 sm:px-5">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-xl text-[#64748B] hover:bg-primary/5 hover:text-primary"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Close course content" : "Open course content"}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link
            href={`/courses/${id}`}
            className="flex min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-primary/5 hover:text-primary"
          >
            <BackIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">{courseTitle}</span>
          </Link>
        </header>

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {sidebarOpen && (
            <aside
              className={cn(
                "z-40 flex h-full w-[min(340px,90vw)] shrink-0 flex-col border-e border-[#E2E8F0] bg-white",
                "max-md:absolute max-md:inset-y-0 max-md:start-0 max-md:shadow-2xl",
                "md:relative md:w-[340px]"
              )}
            >
              <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-[#E2E8F0] px-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/90">
                  <Layers className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-[#0F172A]">{t("learning.courseContent")}</h2>
                  <p className="text-[10px] text-[#94A3B8]">
                    {contentPending
                      ? locale === "ar"
                        ? "جاري التحميل…"
                        : "Loading…"
                      : contentLoadFailed
                        ? locale === "ar"
                          ? "تعذّر تحميل محتوى الدورة"
                          : "Could not load course content"
                        : locale === "ar"
                          ? "لا توجد دروس بعد"
                          : "No lessons yet"}
                  </p>
                </div>
              </div>

              <div className="border-b border-[#E2E8F0] p-4">
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-[#E2E8F0]">
                    {course.thumbnail ? (
                      <Image src={course.thumbnail} alt="" fill className="object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0F172A]">{courseTitle}</p>
                    <p className="mt-0.5 truncate text-[10px] text-[#94A3B8]">
                      {safeStr(locale === "ar" ? course.instructorAr : course.instructorEn)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-2 w-14" />
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}

          {sidebarOpen && (
            <button
              type="button"
              aria-label="Close course content"
              className="absolute inset-0 z-30 bg-black/40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#F8FAFC]">
            <div className="relative w-full bg-[#0a0a0a]">
              <div className="mx-auto max-w-6xl">
                <div className="relative aspect-video w-full overflow-hidden bg-[#111827]">
                  <Skeleton className="absolute inset-0 rounded-none bg-white/10" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                      <Play className="h-6 w-6 text-white/70" fill="currentColor" />
                    </div>
                    <p className="text-sm font-medium text-white/80">
                      {contentPending
                        ? locale === "ar"
                          ? "جاري تحميل محتوى الدورة…"
                          : "Loading course content…"
                        : contentLoadFailed
                          ? locale === "ar"
                            ? "تعذّر تحميل محتوى الدورة. حدّث الصفحة أو تواصل مع الدعم."
                            : "Could not load course content. Refresh or contact support."
                          : locale === "ar"
                            ? "لا يوجد محتوى في هذه الدورة بعد"
                            : "This course has no content yet"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-b border-[#E2E8F0] bg-white">
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-start sm:px-6">
                <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl bg-[#E2E8F0] sm:h-28 sm:w-44">
                  {course.thumbnail ? (
                    <Image src={course.thumbnail} alt="" fill className="object-cover" />
                  ) : (
                    <Skeleton className="h-full w-full rounded-xl" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
                    {locale === "ar" ? "معلومات الدورة" : "Course info"}
                  </p>
                  <h1 className="text-lg font-bold text-[#0F172A] sm:text-xl">{courseTitle}</h1>
                  {(locale === "ar" ? course.instructorAr : course.instructorEn) ? (
                    <p className="text-sm text-[#64748B]">
                      {safeStr(locale === "ar" ? course.instructorAr : course.instructorEn)}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3 text-[11px] text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {course.rating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {course.students} {locale === "ar" ? "طالب" : "students"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-6 sm:px-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
                <h2 className="mb-2 text-sm font-bold text-[#0F172A]">
                  {locale === "ar" ? "عن هذه الدورة" : "About this course"}
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {(locale === "ar" ? course.descriptionAr : course.descriptionEn)?.trim() ||
                    (contentPending
                      ? locale === "ar"
                        ? "جاري تحميل التفاصيل…"
                        : "Loading details…"
                      : locale === "ar"
                        ? "لم تتم إضافة دروس لهذه الدورة بعد. عد لاحقاً أو تواصل مع الإدارة."
                        : "No lessons have been added to this course yet. Check back later or contact the admin.")}
                </p>
              </div>

              <div className="space-y-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  const currentSectionName = (() => {
    const sec = curriculum.find((s) => s.lessons.some((l) => l.id === currentLessonId))
    return sec ? (locale === "ar" ? sec.titleAr : sec.titleEn) : ""
  })()

  const lessonTitle = locale === "ar" ? currentLesson.titleAr : currentLesson.titleEn

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#F8FAFC]" dir={dir}>
      {/* Top Bar */}
      <header className="relative z-50 flex h-14 shrink-0 items-center gap-2 border-b border-[#E2E8F0] bg-white px-3 shadow-sm sm:h-16 sm:gap-3 sm:px-5">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-xl text-[#64748B] hover:bg-primary/5 hover:text-primary"
          onClick={() => setSidebarOpen((open) => !open)}
          aria-label={sidebarOpen ? "Close course content" : "Open course content"}
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        <Link
          href={`/courses/${id}`}
          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-primary/5 hover:text-primary"
        >
          <BackIcon className="h-4 w-4" />
          <span className="hidden max-w-[150px] truncate sm:inline lg:max-w-[220px]">{courseTitle}</span>
        </Link>

        <div className="mx-2 hidden h-5 w-px bg-[#E2E8F0] sm:block" />

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/90"
                initial={{ width: 0 }}
                animate={{ width: `${progressValue}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
          </div>
          <div className="relative flex shrink-0 items-center justify-center">
            <ProgressRing value={progressValue} size={36} strokeWidth={3} />
            <span className="absolute text-[9px] font-bold text-primary">{progressValue}%</span>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-lg px-2 text-xs text-[#64748B] hover:bg-primary/5 hover:text-primary"
            disabled={currentIndex === 0}
            onClick={goPrev}
          >
            <PrevIcon className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t("learning.prevLesson")}</span>
          </Button>
          <span className="mx-1 text-[10px] font-semibold text-[#94A3B8]">
            {currentIndex + 1}/{allLessons.length}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-lg px-2 text-xs text-[#64748B] hover:bg-primary/5 hover:text-primary"
            disabled={currentIndex === allLessons.length - 1}
            onClick={goNext}
          >
            <span className="hidden md:inline">{t("learning.nextLesson")}</span>
            <NextIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      {/* Udemy-style body: sidebar in normal flow on desktop, overlay on small screens */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <aside
            className={cn(
              "z-40 flex h-full w-[min(340px,90vw)] shrink-0 flex-col border-e border-[#E2E8F0] bg-white",
              "max-md:absolute max-md:inset-y-0 max-md:start-0 max-md:shadow-2xl",
              "md:relative md:w-[340px]"
            )}
          >
              {/* Sidebar Header */}
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/90">
                    <Layers className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold text-[#0F172A]">{t("learning.courseContent")}</h2>
                    <p className="text-[10px] text-[#94A3B8]">{completedLessons.size}/{allLessons.length} {locale === "ar" ? "مكتمل" : "completed"}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-[#94A3B8] hover:bg-primary/5 hover:text-primary md:hidden"
                  onClick={() => setSidebarOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Course Mini Card */}
              <div className="border-b border-[#E2E8F0] p-4">
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                    <Image src={course.thumbnail} alt="" fill className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0F172A]">{courseTitle}</p>
                    <p className="mt-0.5 text-[10px] text-[#94A3B8]">{safeStr(locale === "ar" ? course.instructorAr : course.instructorEn)}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-primary/90"
                      animate={{ width: `${progressValue}%` }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-primary">{progressValue}%</span>
                </div>
              </div>

              {/* Sections List */}
              <ScrollArea className="min-h-0 flex-1">
                <div className="py-1">
                  {curriculum.map((section, sIdx) => {
                    const isExpanded = expandedSections.has(sIdx)
                    const sp = sectionProgress[sIdx]
                    const sectionHasActive = section.lessons.some((l) => l.id === currentLessonId)

                    return (
                      <div key={sIdx}>
                        <button
                          onClick={() => toggleSection(sIdx)}
                          className={cn(
                            "flex w-full items-center gap-3 px-4 py-3 text-start transition-colors",
                            sectionHasActive ? "bg-primary/[0.04]" : "hover:bg-[#F1F5F9]"
                          )}
                        >
                          <div className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold",
                            sp.pct === 100
                              ? "bg-emerald-100 text-emerald-600"
                              : sectionHasActive
                                ? "bg-primary/10 text-primary"
                                : "bg-[#F1F5F9] text-[#94A3B8]"
                          )}>
                            {sp.pct === 100 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>{sIdx + 1}</span>}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={cn("text-xs font-semibold truncate", sectionHasActive ? "text-[#0F172A]" : "text-[#64748B]")}>
                              {locale === "ar" ? section.titleAr : section.titleEn}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1 w-14 overflow-hidden rounded-full bg-[#E2E8F0]">
                                <div
                                  className={cn("h-full rounded-full transition-all", sp.pct === 100 ? "bg-emerald-500" : "bg-primary")}
                                  style={{ width: `${sp.pct}%` }}
                                />
                              </div>
                              <span className="text-[9px] text-[#94A3B8]">{sp.completed}/{sp.total}</span>
                            </div>
                          </div>
                          <ChevronDown className={cn(
                            "h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-transform duration-200",
                            isExpanded && "rotate-180"
                          )} />
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <ul className="pb-1">
                                {section.lessons.map((lesson) => {
                                  const isActive = lesson.id === currentLessonId
                                  const isComplete = completedLessons.has(lesson.id)
                                  return (
                                    <li key={lesson.id}>
                                      <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => goToLesson(lesson.id)}
                                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goToLesson(lesson.id) } }}
                                        className={cn(
                                          "group flex w-full cursor-pointer items-center gap-3 py-2.5 text-start transition-all",
                                          isRTL ? "pe-4 ps-10" : "ps-10 pe-4",
                                          isActive
                                            ? "bg-primary/[0.06] border-e-2 border-primary"
                                            : "hover:bg-[#F8FAFC]"
                                        )}
                                      >
                                        <span
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => { e.stopPropagation(); toggleComplete(lesson.id) }}
                                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); e.preventDefault(); toggleComplete(lesson.id) } }}
                                          className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                                            isComplete
                                              ? "border-emerald-500 bg-emerald-500 text-white"
                                              : isActive
                                                ? "border-primary bg-primary/10"
                                                : "border-[#D1D5DB] group-hover:border-[#94A3B8]"
                                          )}
                                        >
                                          {isComplete && <CheckCircle className="h-3 w-3" />}
                                          {isActive && !isComplete && <Play className="h-2.5 w-2.5 text-primary" fill="currentColor" />}
                                        </span>

                                        <div className="min-w-0 flex-1">
                                          <p className={cn(
                                            "truncate text-xs transition-colors",
                                            isActive ? "font-bold text-primary" : isComplete ? "text-[#94A3B8] line-through" : "text-[#475569] group-hover:text-[#0F172A]"
                                          )}>
                                            {locale === "ar" ? lesson.titleAr : lesson.titleEn}
                                            {lesson.myResult && (lesson.myResult.attempts ?? 0) > 0 ? (
                                              <span
                                                className={cn(
                                                  "ms-1.5 text-[10px] font-bold tabular-nums",
                                                  lesson.myResult.passed ? "text-emerald-600" : "text-amber-600",
                                                )}
                                              >
                                                {Number(lesson.myResult.score).toFixed(0)}%
                                              </span>
                                            ) : null}
                                          </p>
                                          <div className="mt-0.5 flex items-center gap-1.5">
                                            <Clock className="h-2.5 w-2.5 text-[#CBD5E1]" />
                                            <span className="text-[10px] text-[#CBD5E1]">{lesson.duration}</span>
                                          </div>
                                        </div>

                                        {lesson.free && !isActive && (
                                          <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[8px] font-bold text-emerald-600">
                                            {locale === "ar" ? "مجاني" : "FREE"}
                                          </span>
                                        )}
                                      </div>
                                    </li>
                                  )
                                })}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>

              {progressValue >= 50 && (
                <div className="border-t border-[#E2E8F0] p-4">
                  <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60 px-3 py-2.5">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="text-[10px] font-bold text-amber-700">{locale === "ar" ? "أنت في منتصف الطريق!" : "Halfway there!"}</p>
                      <p className="text-[9px] text-amber-600/60">{locale === "ar" ? "استمر بالتعلم" : "Keep going!"}</p>
                    </div>
                  </div>
                </div>
              )}
          </aside>
        )}

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close course content"
            className="absolute inset-0 z-30 bg-black/40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#F8FAFC]">
          {String(currentLesson.type || "").toUpperCase() === "QUIZ" ? (
            /* Quiz Card - no video, show start button */
            <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500">
                    <ClipboardCheck className="h-10 w-10 text-white" />
                  </div>
                  <h2 className="mb-2 text-xl font-bold text-[#0F172A]">
                    {lessonTitle}
                    {quizLatestScore != null ? (
                      <span
                        className={`ms-2 text-lg font-extrabold tabular-nums ${
                          quizPassed ? "text-emerald-600" : "text-amber-600"
                        }`}
                      >
                        {quizLatestScore.toFixed(0)}%
                      </span>
                    ) : null}
                  </h2>
                  <p className="mb-6 text-sm text-[#64748B]">
                    {locale === "ar"
                      ? "هذا الدرس يحتوي على اختبار. اضغط ابدأ للإجابة على الأسئلة."
                      : "This lesson contains a quiz. Click Start to answer the questions."}
                  </p>
                  <p className="mb-6 text-xs text-[#94A3B8]">
                    {quizQuestions.length} {locale === "ar" ? "أسئلة" : "questions"}
                    {quizHasAttempt
                      ? ` · ${
                          quizAttemptStatus && (quizAttemptStatus.progress.attempts ?? 0) > 0
                            ? quizAttemptStatus.progress.attempts
                            : currentLessonQuizResult?.attempts ?? 0
                        } ${locale === "ar" ? "محاولة" : "attempt(s)"}`
                      : ""}
                  </p>
                  {quizCanStart ? (
                    <Button
                      size="lg"
                      className="gap-2 rounded-xl bg-primary px-8 font-bold hover:bg-primary-hover"
                      onClick={() => router.push(`/learning/${id}/quiz/${currentLessonId}`)}
                    >
                      {quizCtaLabel}
                    </Button>
                  ) : (
                    <Button size="lg" disabled className="gap-2 rounded-xl px-8 font-bold cursor-not-allowed">
                      {quizCtaLabel}
                    </Button>
                  )}
                </div>
              </motion.div>
            </div>
          ) : String(currentLesson.type || "").toUpperCase() === "ASSIGNMENT" ? (
            <LearningAssignmentLesson
              courseId={String(id)}
              lessonContent={currentLesson.content}
              lessonTitle={lessonTitle}
              isAr={locale === "ar"}
              onCompleted={() => {
                void toggleComplete(currentLessonId)
              }}
            />
          ) : resolveLessonKind(currentLesson) === "PDF" ? (
            /* PDF Lesson - show PDF preview */
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
              {currentPdfSrc ? (
                <PDFViewer
                  src={getFullUrl(currentPdfSrc)}
                  title={lessonTitle}
                  allowDownload={Boolean((currentLesson as { isDownloadable?: boolean }).isDownloadable)}
                  lessonId={currentLessonId}
                />
              ) : currentLesson.isLocked ? (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-6 text-center">
                  <p className="font-medium text-[#0F172A]">
                    {locale === "ar" ? "هذا الدرس مقفل" : "This lesson is locked"}
                  </p>
                  <p className="text-sm text-[#64748B]">
                    {locale === "ar"
                      ? "أكمل الدرس السابق أولاً ثم أعد فتح هذا الدرس لعرض ملف PDF"
                      : "Complete the previous lesson first, then reopen this lesson to view the PDF"}
                  </p>
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white">
                  <p className="text-[#64748B]">
                    {locale === "ar" ? "لا يوجد ملف PDF لهذا الدرس" : "No PDF file for this lesson"}
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Video Player */
            <div className="relative w-full bg-[#0a0a0a]">
              <div className="mx-auto max-w-6xl">
                <LessonVideoPlayer
                  videoUrl={currentLesson.videoUrl}
                  title={lessonTitle}
                  onEnded={() => {
                    toggleComplete(currentLessonId)
                    goNext()
                  }}
                  studentPhone={user?.phone || user?.email || (user?.id ? `#${user.id.slice(-6)}` : "")}
                  watermarkEnabled={watermarkStatus?.enabled === true}
                />
              </div>
            </div>
          )}

          {/* Lesson Info Strip */}
          <div className="border-b border-[#E2E8F0] bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                    {currentSectionName}
                  </span>
                  <span className="text-[10px] text-[#CBD5E1]">•</span>
                  <span className="text-[10px] font-medium text-[#94A3B8]">
                    {locale === "ar" ? `الدرس ${currentIndex + 1} من ${allLessons.length}` : `Lesson ${currentIndex + 1} of ${allLessons.length}`}
                  </span>
                </div>
                <h1 className="text-lg font-bold text-[#0F172A] sm:text-xl">{lessonTitle}</h1>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsLiked(!isLiked)}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl border-2 transition-all",
                    isLiked ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0] text-[#94A3B8] hover:border-primary/30 hover:text-primary"
                  )}
                >
                  <ThumbsUp className="h-4 w-4" />
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsBookmarked(!isBookmarked)}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl border-2 transition-all",
                    isBookmarked ? "border-amber-400 bg-amber-50 text-amber-500" : "border-[#E2E8F0] text-[#94A3B8] hover:border-amber-300 hover:text-amber-500"
                  )}
                >
                  <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
                </motion.button>
                <Button
                  size="sm"
                  onClick={() => toggleComplete(currentLessonId)}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-5 text-xs font-bold transition-all",
                    completedLessons.has(currentLessonId)
                      ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/25"
                      : "bg-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/25"
                  )}
                >
                  {completedLessons.has(currentLessonId) ? (
                    <><CheckCircle2 className="h-4 w-4" />{t("learning.completed")}</>
                  ) : (
                    <><Zap className="h-4 w-4" />{t("learning.complete")}</>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} dir={dir}>
              <TabsList className="mb-6 w-full justify-start gap-1 overflow-x-auto rounded-2xl bg-[#F1F5F9] p-1.5">
                <TabsTrigger
                  value="description"
                  className="gap-2 rounded-xl text-xs font-semibold text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t("learning.description")}</span>
                  <span className="sm:hidden">{locale === "ar" ? "الوصف" : "Info"}</span>
                </TabsTrigger>
                <TabsTrigger
                  value="materials"
                  className="gap-2 rounded-xl text-xs font-semibold text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{locale === "ar" ? "المواد التعليمية" : "Materials"}</span>
                  <span className="sm:hidden">PDF</span>
                </TabsTrigger>
                <TabsTrigger
                  value="attachments"
                  className="gap-2 rounded-xl text-xs font-semibold text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t("learning.attachments")}</span>
                  <span className="sm:hidden">{locale === "ar" ? "ملفات" : "Files"}</span>
                </TabsTrigger>
                <TabsTrigger
                  value="notes"
                  className="gap-2 rounded-xl text-xs font-semibold text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t("learning.notes")}</span>
                  <span className="sm:hidden">{locale === "ar" ? "ملاحظات" : "Notes"}</span>
                </TabsTrigger>
                <TabsTrigger
                  value="quiz"
                  className="gap-2 rounded-xl text-xs font-semibold text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t("learning.quiz")}</span>
                  <span className="sm:hidden">{locale === "ar" ? "اختبار" : "Quiz"}</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="description" className="mt-0">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      {locale === "ar" ? "عن هذا الدرس" : "About This Lesson"}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#64748B] whitespace-pre-wrap">
                      {lessonAboutText(
                        currentLesson,
                        (locale === "ar" ? course.descriptionAr : course.descriptionEn) || "",
                        locale === "ar" ? "لا يوجد وصف" : "No description available",
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { icon: Clock, label: locale === "ar" ? "المدة" : "Duration", value: currentLesson.duration, color: "from-primary to-primary/90" },
                      { icon: Layers, label: locale === "ar" ? "القسم" : "Section", value: currentSectionName, color: "from-[#8B5CF6] to-[#A78BFA]" },
                      { icon: BarChart3, label: t("learning.progress"), value: `${progressValue}%`, color: "from-[#06B6D4] to-[#22D3EE]" },
                      { icon: Trophy, label: locale === "ar" ? "مكتمل" : "Done", value: `${completedLessons.size}/${allLessons.length}`, color: "from-[#F59E0B] to-[#FBBF24]" },
                    ].map((stat, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-2xl border border-[#E2E8F0] bg-white p-4 transition-shadow hover:shadow-md"
                      >
                        <div className={cn("mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br shadow-sm", stat.color)}>
                          <stat.icon className="h-4 w-4 text-white" />
                        </div>
                        <p className="text-[10px] font-medium text-[#94A3B8]">{stat.label}</p>
                        <p className="mt-0.5 truncate text-sm font-bold text-[#0F172A]">{stat.value}</p>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setIsBookmarked(!isBookmarked)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-semibold transition-all",
                        isBookmarked
                          ? "border-amber-300 bg-amber-50 text-amber-600"
                          : "border-[#E2E8F0] text-[#64748B] hover:border-primary/20 hover:bg-primary/5 hover:text-primary"
                      )}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? "currentColor" : "none"} />
                      {locale === "ar" ? "حفظ الدرس" : "Bookmark"}
                    </button>
                    <button className="flex items-center gap-2 rounded-xl border-2 border-[#E2E8F0] px-4 py-2.5 text-xs font-semibold text-[#64748B] transition-all hover:border-primary/20 hover:bg-primary/5 hover:text-primary">
                      <Share2 className="h-3.5 w-3.5" />
                      {locale === "ar" ? "مشاركة" : "Share"}
                    </button>
                  </div>
                </motion.div>
              </TabsContent>

              <TabsContent value="materials" className="mt-0">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  {currentPdfSrc ? (
                    <PDFViewer
                      src={getFullUrl(currentPdfSrc)}
                      title={locale === "ar" ? "المادة التعليمية للدورة" : "Course Study Material"}
                      allowDownload={Boolean((currentLesson as { isDownloadable?: boolean }).isDownloadable)}
                      lessonId={currentLessonId}
                    />
                  ) : (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                      <p className="text-[#94A3B8]">{locale === "ar" ? "لا توجد مواد PDF لهذا الدرس" : "No PDF materials for this lesson"}</p>
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              <TabsContent value="attachments" className="mt-0">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  {currentLesson.attachments && currentLesson.attachments.length > 0 ? (
                    currentLesson.attachments.map((file, idx) => {
                      const ext = (file.name?.split(".").pop() || "FILE").toUpperCase().slice(0, 4)
                      const sizeStr = file.size ? (file.size >= 1024 ? `${(file.size / 1024).toFixed(1)} MB` : `${file.size.toFixed(0)} KB`) : ""
                      const colorMap: Record<string, string> = {
                        PDF: "from-[#EF4444] to-[#F87171]",
                        ZIP: "from-[#F59E0B] to-[#FBBF24]",
                        DOC: "from-primary to-primary/90",
                        DOCX: "from-primary to-primary/90",
                      }
                      const color = colorMap[ext] || "from-[#06B6D4] to-[#22D3EE]"
                      const canDownload = Boolean((currentLesson as { isDownloadable?: boolean }).isDownloadable)
                      const onAttachmentClick = (e: { preventDefault: () => void }) => {
                        if (!canDownload) {
                          e.preventDefault()
                          return
                        }
                        if (file.id && currentLessonId) {
                          e.preventDefault()
                          void api
                            .downloadLessonWatermarkedAttachment(currentLessonId, file.id, file.name)
                            .catch(() => {
                              window.open(file.url, "_blank", "noopener,noreferrer")
                            })
                        }
                      }
                      return (
                        <motion.a
                          key={file.id || idx}
                          href={canDownload ? file.url : undefined}
                          onClick={onAttachmentClick}
                          target={canDownload ? "_blank" : undefined}
                          rel={canDownload ? "noopener noreferrer" : undefined}
                          initial={{ opacity: 0, x: isRTL ? 10 : -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className={cn(
                            "group flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 transition-all",
                            canDownload
                              ? "hover:border-primary/20 hover:shadow-md cursor-pointer"
                              : "opacity-80 cursor-default"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br shadow-sm", color)}>
                              <span className="text-[9px] font-black text-white">{ext}</span>
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#0F172A]">{file.name}</p>
                              {sizeStr && <p className="text-[11px] text-[#94A3B8]">{sizeStr}</p>}
                              {!canDownload && (
                                <p className="text-[11px] text-amber-600">
                                  {locale === "ar" ? "التنزيل غير مسموح" : "Download disabled"}
                                </p>
                              )}
                            </div>
                          </div>
                          {canDownload ? (
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#E2E8F0] text-[#94A3B8] transition-all group-hover:border-primary group-hover:bg-primary/10 group-hover:text-primary">
                              <Download className="h-4 w-4" />
                            </div>
                          ) : null}
                        </motion.a>
                      )
                    })
                  ) : (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                      <p className="text-[#94A3B8]">{locale === "ar" ? "لا توجد مرفقات لهذا الدرس" : "No attachments for this lesson"}</p>
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              <TabsContent value="quiz" className="mt-0">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  {quizQuestions.length === 0 ? (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                      <p className="text-[#94A3B8]">
                        {locale === "ar" ? "لا يوجد اختبار لهذا الدرس" : "No quiz for this lesson"}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
                      <div className="flex flex-col items-center text-center">
                        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500">
                          <ClipboardCheck className="h-10 w-10 text-white" />
                        </div>
                        <h2 className="mb-2 text-xl font-bold text-[#0F172A]">
                          {locale === "ar" ? "اختبار الدرس" : "Lesson Quiz"}
                          {quizLatestScore != null ? (
                            <span
                              className={`ms-2 text-lg font-extrabold tabular-nums ${
                                quizPassed ? "text-emerald-600" : "text-amber-600"
                              }`}
                            >
                              {quizLatestScore.toFixed(0)}%
                            </span>
                          ) : null}
                        </h2>
                        <p className="mb-4 text-sm text-[#64748B]">
                          {locale === "ar"
                            ? "يتضمن آلة Desmos ولوحة رموز الرياضيات — اضغط ابدأ للبدء."
                            : "Includes Desmos calculator and math symbol keyboard — click Start to begin."}
                        </p>
                        <p className="mb-6 text-xs text-[#94A3B8]">
                          {quizQuestions.length} {locale === "ar" ? "أسئلة" : "questions"}
                        </p>
                        {quizCanStart ? (
                          <Button
                            size="lg"
                            className="gap-2 rounded-xl bg-primary px-8 font-bold hover:bg-primary-hover"
                            onClick={() => router.push(`/learning/${id}/quiz/${currentLessonId}`)}
                          >
                            {quizCtaLabel}
                          </Button>
                        ) : (
                          <Button size="lg" disabled className="gap-2 rounded-xl px-8 font-bold cursor-not-allowed">
                            {quizCtaLabel}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              <TabsContent value="notes" className="mt-0">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <StickyNote className="h-4 w-4 text-primary" />
                      <h3 className="text-sm font-bold text-[#0F172A]">{locale === "ar" ? "ملاحظاتك على هذا الدرس" : "Your Notes for This Lesson"}</h3>
                    </div>
                    <Textarea
                      placeholder={t("learning.addNote")}
                      value={notes[currentLessonId] ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [currentLessonId]: e.target.value }))
                      }
                      className="min-h-[200px] resize-none rounded-xl border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#CBD5E1]"
                      dir={dir}
                    />
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-xs">
                        {noteSaveStatus === "saving" && <span className="text-primary font-medium">{t("learning.savingNote")}</span>}
                        {noteSaveStatus === "saved" && <span className="text-emerald-500 font-medium">{t("learning.noteSaved")}</span>}
                      </p>
                      <Button
                        onClick={handleSaveNote}
                        size="sm"
                        disabled={noteSaveStatus === "saving"}
                        className="h-10 gap-2 rounded-xl bg-primary px-5 text-xs font-bold hover:bg-primary-hover shadow-sm"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {noteSaveStatus === "saving" ? t("learning.savingNote") : noteSaveStatus === "saved" ? t("learning.noteSaved") : t("learning.saveNote")}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              </TabsContent>
            </Tabs>

            {/* Bottom Navigation */}
            <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#E2E8F0] pb-8 pt-6">
              <Button
                variant="outline"
                className="gap-2 rounded-xl border-2 border-[#E2E8F0] text-[#64748B] hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
                disabled={currentIndex === 0}
                onClick={goPrev}
              >
                <PrevIcon className="h-4 w-4" />
                <span className="hidden sm:inline">{t("learning.prevLesson")}</span>
              </Button>

              {currentIndex < allLessons.length - 1 && (
                <div className="hidden text-center sm:block">
                  <p className="text-[10px] font-medium text-[#94A3B8]">{locale === "ar" ? "الدرس التالي" : "Up Next"}</p>
                  <p className="mt-0.5 max-w-[200px] truncate text-xs font-semibold text-[#64748B]">
                    {locale === "ar" ? allLessons[currentIndex + 1].titleAr : allLessons[currentIndex + 1].titleEn}
                  </p>
                </div>
              )}

              <Button
                className="gap-2 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/20"
                disabled={currentIndex === allLessons.length - 1}
                onClick={goNext}
              >
                <span className="hidden sm:inline">{t("learning.nextLesson")}</span>
                <NextIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
