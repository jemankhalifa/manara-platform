"use client"

import React, { useState, useCallback, useEffect, useRef } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { motion, AnimatePresence, Reorder } from "framer-motion"
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Plus,
  GripVertical,
  PlayCircle,
  FileText,
  ClipboardList,
  ClipboardCheck,
  Trash2,
  Edit,
  Video,
  Upload,
  Link2,
  Youtube,
  Paperclip,
  Loader2,
  FolderPlus,
  MoreHorizontal,
  Eye,
  EyeOff,
  X,
  Save,
  Check,
  BookOpen,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import QuizBuilder, {
  createEmptyQuizQuestion,
  DEFAULT_QUIZ_SETTINGS,
  ensureQuizQuestions,
  ensureQuizSettings,
  sanitizeQuizQuestionsForStorage,
} from "@/components/admin/courses/quiz-builder"
import { QuestionBankPickerModal } from "@/components/admin/question-bank-picker-modal"
import { MathapexTestPickerModal } from "@/components/admin/mathapex-test-picker-modal"
import { mapQuestionBankItemsToCourseQuiz } from "@/lib/map-question-bank-to-quiz"
import { mapMathApexTestToCourseQuiz } from "@/lib/map-mathapex-test-to-quiz"
import { uploadAdminLessonFileIfBoosted } from "@/lib/drmohamed-admin-upload"
import { buildCourseContentChapters, remapEditingLessonAfterSync } from "@/lib/course-content-payload"
import { useCourseContentAutosave } from "@/hooks/use-course-content-autosave"
import { useCourseContentDnD, reorderList } from "@/hooks/use-course-content-dnd"
import { finalizeQuizQuestionsOrder } from "@/lib/quiz-question-order"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { extractUploadUrl } from "@/lib/upload-platform-file"
import { EXTERNAL_VIDEO_LINK_PLACEHOLDER } from "@/lib/external-video-url"
import { AssignmentLessonEditor } from "@/components/assignments/assignment-lesson-editor"
import { AssignmentLessonScheduleButton } from "@/components/assignments/assignment-lesson-schedule-button"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

interface Attachment {
  id?: string
  name: string
  type: string
  url: string
}

interface Lesson {
  id: string
  title: string
  description: string
  type: "video" | "text" | "quiz" | "pdf" | "live" | "assignment"
  videoSource: string
  videoType: "upload" | "youtube" | "url"
  content: string
  duration: number
  attachments: Attachment[]
  isPublished: boolean
  isFree: boolean
  isDownloadable: boolean
  price: number
  meetingProvider?: string
  meetingUrl?: string
  scheduledAt?: string
}

interface Section {
  id: string
  title: string
  isExpanded: boolean
  isPublished: boolean
  lessons: Lesson[]
}

const emptyLesson = (): Lesson => ({
  id: generateId(),
  title: "",
  description: "",
  type: "video",
  videoSource: "",
  videoType: "youtube",
  content: "",
  duration: 0,
  attachments: [],
  isPublished: true,
  isFree: false,
  isDownloadable: false,
  price: 0,
})

export default function ContentBuilderPage() {
  const params = useParams()
  const courseId = params.id as string
  const { showToast, hydrated } = useStore()
  const themeCtx = useThemeConfigOptional()
  const teamsIntegrationEnabled = themeCtx?.isFeatureEnabled("teams_integration") === true
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const tr = (ar: string, en: string) => (isAr ? ar : en)

  const { data: courseRes, loading: courseLoading } = useApi(() => api.getCourse(courseId))
  const course = courseRes as any
  const { data: questionBankData, refetch: refetchQuestionBank } = useApi(() => api.getAdminQuestionBank(), { immediate: false })
  const { data: testsListData, loading: testsListLoading, refetch: refetchTestsList } = useApi(
    () => api.getAdminTests({ limit: 200, status: "active" }),
    { immediate: false },
  )

  const [sections, setSections] = useState<Section[]>([
    {
      id: generateId(),
        title: tr("المقدمة", "Introduction"),
      isExpanded: true,
      isPublished: true,
      lessons: [
        {
          ...emptyLesson(),
            title: tr("ترحيب بالدورة", "Course Welcome"),
          type: "video",
          videoType: "youtube",
          isPublished: true,
        },
      ],
    },
  ])
  const [contentLoaded, setContentLoaded] = useState(false)
  const [mathapexHost, setMathapexHost] = useState(false)
  const questionReorderEnabled = mathapexHost

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!courseId || courseLoading || !hydrated) return
    const loadContent = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("lms_token") : null
      if (!token) {
        showToast(tr("يجب تسجيل الدخول أولاً", "Please sign in again"), "error")
        return
      }
      const res = await api.getAdminCourseChapters(courseId)
      if (res.success && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: Section[] = res.data.map((ch: any) => ({
          id: ch.id,
          title: ch.titleAr ?? ch.title ?? "",
          isExpanded: true,
          isPublished: ch.isPublished !== false,
          lessons: (ch.lessons ?? []).map((l: any) => {
            const typeMap: Record<string, Lesson["type"]> = {
              VIDEO: "video",
              TEXT: "text",
              QUIZ: "quiz",
              PDF: "pdf",
              LIVE_SESSION: "live",
              ASSIGNMENT: "assignment",
            }
            return {
              id: l.id,
              title: l.titleAr ?? l.title ?? "",
              description: l.description ?? "",
              type: typeMap[l.type] ?? "video",
              videoSource: l.type === "PDF" ? (l.pdfUrl ?? "") : (l.videoUrl ?? ""),
              videoType: "youtube" as const,
              content: l.content ?? "",
              duration: l.duration ?? 0,
              meetingProvider: l.meetingProvider,
              meetingUrl: l.meetingUrl,
              scheduledAt: l.scheduledAt ? new Date(l.scheduledAt).toISOString().slice(0, 16) : undefined,
              attachments: (l.attachments ?? []).map((a: any) => ({
                id: a.id,
                name: a.name,
                url: a.url,
                type: a.type || "OTHER",
              })),
              isPublished: l.isPublished !== false,
              isFree: l.isFree ?? false,
              isDownloadable: l.isDownloadable ?? false,
              price: typeof l.price === "number" && Number.isFinite(l.price) ? l.price : 0,
            }
          }),
        }))
        setSections(mapped)
        setContentLoaded(true)
      } else if (res.success && Array.isArray(res.data)) {
        // Confirmed empty course — allow editing from scratch.
        setSections([])
        setContentLoaded(true)
      } else {
        // Auth / network failure: keep placeholder sections and do NOT arm autosave.
        showToast(res.message || tr("فشل تحميل المحتوى", "Failed to load content"), "error")
      }
    }
    loadContent()
  }, [courseId, courseLoading, hydrated])

  const [editingLesson, setEditingLesson] = useState<{
    sectionId: string
    lesson: Lesson
  } | null>(null)

  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadingAttachment, setUploadingAttachment] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)
  const [quizQuestions, setQuizQuestions] = useState<any[]>([createEmptyQuizQuestion()])
  const [quizSettings, setQuizSettings] = useState({ ...DEFAULT_QUIZ_SETTINGS })

  const [editingSectionTitle, setEditingSectionTitle] = useState<string | null>(null)
  const [newSectionTitle, setNewSectionTitle] = useState("")
  const [saving, setSaving] = useState(false)
  const [showQuestionBank, setShowQuestionBank] = useState(false)
  const [showTestPicker, setShowTestPicker] = useState(false)
  const [bankTargetSectionId, setBankTargetSectionId] = useState<string | null>(null)
  const [addingTestFromLibrary, setAddingTestFromLibrary] = useState(false)

  const dnd = useCourseContentDnD()

  const mapSectionsFromApi = useCallback(
    (data: unknown): Section[] => {
      if (!Array.isArray(data)) return []
      return data.map((ch: any) => ({
        id: ch.id,
        title: ch.titleAr ?? ch.title ?? "",
        isExpanded: true,
        isPublished: ch.isPublished !== false,
        lessons: (ch.lessons ?? []).map((l: any) => {
          const typeMap: Record<string, Lesson["type"]> = {
            VIDEO: "video",
            TEXT: "text",
            QUIZ: "quiz",
            PDF: "pdf",
            LIVE_SESSION: "live",
            ASSIGNMENT: "assignment",
          }
          return {
            id: l.id,
            title: l.titleAr ?? l.title ?? "",
            description: l.description ?? "",
            type: typeMap[l.type] ?? "video",
            videoSource: l.type === "PDF" ? (l.pdfUrl ?? "") : (l.videoUrl ?? ""),
            videoType: "youtube" as const,
            content: l.content ?? "",
            duration: l.duration ?? 0,
            meetingProvider: l.meetingProvider,
            meetingUrl: l.meetingUrl,
            scheduledAt: l.scheduledAt ? new Date(l.scheduledAt).toISOString().slice(0, 16) : undefined,
            attachments: (l.attachments ?? []).map((a: any) => ({
              id: a.id,
              name: a.name,
              url: a.url,
              type: a.type || "OTHER",
            })),
            isPublished: l.isPublished !== false,
            isFree: l.isFree ?? false,
            isDownloadable: l.isDownloadable ?? false,
            price: typeof l.price === "number" && Number.isFinite(l.price) ? l.price : 0,
          }
        }),
      }))
    },
    [],
  )

  const flushEditingLessonToSections = useCallback((): Section[] => {
    if (!editingLesson) return sections
    let lesson: Lesson = { ...editingLesson.lesson }
    if (lesson.type === "quiz") {
      lesson = {
        ...lesson,
        content: JSON.stringify({
          questions: finalizeQuizQuestionsOrder(
            sanitizeQuizQuestionsForStorage(quizQuestions),
            questionReorderEnabled,
          ),
          settings: quizSettings,
        }),
      }
    }
    return sections.map((s) =>
      s.id !== editingLesson.sectionId
        ? s
        : {
            ...s,
            lessons: s.lessons.map((l) => (l.id !== editingLesson.lesson.id ? l : lesson)),
          }
    )
  }, [editingLesson, quizQuestions, quizSettings, sections, questionReorderEnabled])

  const draftFingerprint = editingLesson ? JSON.stringify(editingLesson.lesson) : ""

  const { status: autosaveStatus, saveNow } = useCourseContentAutosave({
    courseId,
    sections,
    contentLoaded,
    editingQuiz:
      editingLesson?.lesson.type === "quiz"
        ? {
            sectionId: editingLesson.sectionId,
            lessonId: editingLesson.lesson.id,
            type: "quiz",
            questions: quizQuestions,
            settings: quizSettings,
          }
        : null,
    sync: (id, chapters) => api.syncCourseContent(id, chapters),
    onSectionsSynced: (data, syncedSections) => {
      const mapped = mapSectionsFromApi(data)
      setEditingLesson((editing) => remapEditingLessonAfterSync(syncedSections, mapped, editing))
      setSections(mapped)
    },
    buildOptions: { includeLiveFields: true, includeAttachments: true },
    questionReorderEnabled,
    getSectionsSnapshot: flushEditingLessonToSections,
    draftFingerprint,
  })

  const reorderSections = useCallback(
    (fromId: string, toId: string) => {
      const base = flushEditingLessonToSections()
      const fromIdx = base.findIndex((s) => s.id === fromId)
      const toIdx = base.findIndex((s) => s.id === toId)
      const nextSections = reorderList(base, fromIdx, toIdx)
      setSections(nextSections)
      if (mathapexHost) {
        void saveNow(nextSections, { force: true })
      }
    },
    [flushEditingLessonToSections, mathapexHost, saveNow],
  )

  const reorderLessons = useCallback(
    (sectionId: string, fromId: string, toId: string) => {
      const base = flushEditingLessonToSections()
      const nextSections = base.map((s) => {
        if (s.id !== sectionId) return s
        const fromIdx = s.lessons.findIndex((l) => l.id === fromId)
        const toIdx = s.lessons.findIndex((l) => l.id === toId)
        return { ...s, lessons: reorderList(s.lessons, fromIdx, toIdx) }
      })
      setSections(nextSections)
      if (mathapexHost) {
        void saveNow(nextSections, { force: true })
      }
    },
    [flushEditingLessonToSections, mathapexHost, saveNow],
  )

  const autosaveLabel =
    autosaveStatus === "saving"
      ? tr("جاري الحفظ التلقائي...", "Auto-saving...")
      : autosaveStatus === "pending"
        ? tr("سيتم الحفظ تلقائياً...", "Will auto-save...")
        : autosaveStatus === "saved"
          ? tr("تم الحفظ تلقائياً", "Auto-saved")
          : autosaveStatus === "error"
            ? tr("فشل الحفظ التلقائي", "Auto-save failed")
            : ""

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: generateId(),
        title: `${tr("القسم", "Section")} ${prev.length + 1}`,
        isExpanded: true,
        isPublished: true,
        lessons: [],
      },
    ])
  }

  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, ...updates } : s))
    )
  }

  const updateSectionTitle = (sectionId: string, title: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, title } : s))
    )
    setEditingSectionTitle(null)
  }

  const removeSection = (sectionId: string) => {
    setSections((prev) => prev.filter((s) => s.id !== sectionId))
  }

  const toggleSection = (sectionId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, isExpanded: !s.isExpanded } : s
      )
    )
  }

  const addLesson = (sectionId: string, type: Lesson["type"] = "video") => {
    const lesson = { ...emptyLesson(), type }
    if (type === "quiz") {
      setQuizQuestions([createEmptyQuizQuestion()])
      setQuizSettings({ ...DEFAULT_QUIZ_SETTINGS })
    }
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, lessons: [...s.lessons, lesson] } : s
      )
    )
    setEditingLesson({ sectionId, lesson })
  }

  useEffect(() => {
    if (editingLesson?.lesson.type !== "quiz") return

    if (editingLesson.lesson.content) {
      try {
        const parsed = JSON.parse(editingLesson.lesson.content) as {
          questions?: unknown[]
          settings?: Record<string, unknown>
        }
        if (parsed.questions && Array.isArray(parsed.questions)) {
          setQuizQuestions(ensureQuizQuestions(parsed.questions))
        } else {
          setQuizQuestions([createEmptyQuizQuestion()])
        }
        if (parsed.settings && typeof parsed.settings === "object") {
          setQuizSettings(ensureQuizSettings(parsed.settings))
        }
      } catch {
        setQuizQuestions([createEmptyQuizQuestion()])
      }
    } else {
      setQuizQuestions([createEmptyQuizQuestion()])
      setQuizSettings({ ...DEFAULT_QUIZ_SETTINGS })
    }
  }, [editingLesson?.lesson.id, editingLesson?.lesson.type, editingLesson?.lesson.content])

  const updateLesson = (sectionId: string, lessonId: string, updates: Partial<Lesson>) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              lessons: s.lessons.map((l) =>
                l.id === lessonId ? { ...l, ...updates } : l
              ),
            }
          : s
      )
    )
  }

  const toggleLessonVisibility = async (sectionId: string, lessonId: string) => {
    const nextSections = sections.map((s) =>
      s.id !== sectionId
        ? s
        : {
            ...s,
            lessons: s.lessons.map((l) =>
              l.id !== lessonId ? l : { ...l, isPublished: !l.isPublished },
            ),
          },
    )
    setSections(nextSections)
    if (editingLesson?.lesson.id === lessonId) {
      setEditingLesson({
        ...editingLesson,
        lesson: {
          ...editingLesson.lesson,
          isPublished: !editingLesson.lesson.isPublished,
        },
      })
    }
    const result = await saveNow(nextSections, { force: true })
    if (!result.ok) {
      showToast(
        result.message || tr("فشل حفظ إخفاء الدرس", "Failed to save lesson visibility"),
        "error",
      )
    }
  }

  const toggleSectionVisibility = async (sectionId: string) => {
    const nextSections = sections.map((s) =>
      s.id !== sectionId ? s : { ...s, isPublished: !s.isPublished },
    )
    setSections(nextSections)
    const result = await saveNow(nextSections, { force: true })
    if (!result.ok) {
      showToast(
        result.message || tr("فشل حفظ إخفاء القسم", "Failed to save section visibility"),
        "error",
      )
    }
  }

  const closeLessonEditor = async () => {
    if (!editingLesson) return
    const nextSections = flushEditingLessonToSections()
    setSections(nextSections)
    setEditingLesson(null)
    await saveNow(nextSections, { force: true })
  }

  const removeLesson = (sectionId: string, lessonId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? { ...s, lessons: s.lessons.filter((l) => l.id !== lessonId) }
          : s
      )
    )
    if (editingLesson?.lesson.id === lessonId) {
      setEditingLesson(null)
    }
  }

  const handleSaveLesson = async () => {
    if (!editingLesson) return
    const nextSections = flushEditingLessonToSections()
    setSections(nextSections)
    setEditingLesson(null)
    const result = await saveNow(nextSections, { force: true })
    showToast(
      result.ok
        ? tr("تم حفظ الدرس بنجاح", "Lesson saved successfully")
        : result.message || tr("فشل في حفظ الدرس", "Failed to save lesson"),
      result.ok ? undefined : "error",
    )
  }


  const openQuestionBank = (sectionId: string) => {
    setBankTargetSectionId(sectionId)
    setShowQuestionBank(true)
    refetchQuestionBank()
  }

  const openTestLibrary = (sectionId: string) => {
    setBankTargetSectionId(sectionId)
    setShowTestPicker(true)
    refetchTestsList()
  }

  const addFromQuestionBank = (selected: Parameters<typeof mapQuestionBankItemsToCourseQuiz>[0]) => {
    if (!bankTargetSectionId || selected.length === 0) return
    const mappedQuestions = mapQuestionBankItemsToCourseQuiz(selected, generateId)
    const newLesson: Lesson = {
      ...emptyLesson(),
      type: "quiz",
      title: "اختبار من بنك الأسئلة",
      content: JSON.stringify({
        questions: mappedQuestions,
        settings: quizSettings,
      }),
    }
    setQuizQuestions(mappedQuestions)
    const sectionId = bankTargetSectionId
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, lessons: [...s.lessons, newLesson] } : s
      )
    )
    setShowQuestionBank(false)
    setBankTargetSectionId(null)
    setEditingLesson({ sectionId, lesson: newLesson })
    showToast("تم إضافة الاختبار من بنك الأسئلة")
  }

  const addFromTestLibrary = async (test: { id: string; title?: string; titleAr?: string | null }) => {
    if (!bankTargetSectionId) return
    setAddingTestFromLibrary(true)
    try {
      const res = await api.getAdminTest(test.id)
      const fullTest = (res as { data?: unknown }).data ?? res
      if (!fullTest || typeof fullTest !== "object") {
        showToast(tr("فشل تحميل الاختبار", "Failed to load test"), "error")
        return
      }
      const { questions, settings } = mapMathApexTestToCourseQuiz(
        fullTest as Parameters<typeof mapMathApexTestToCourseQuiz>[0],
        generateId,
      )
      if (questions.length === 0) {
        showToast(tr("الاختبار لا يحتوي على أسئلة", "Test has no questions"), "error")
        return
      }
      const lessonTitle =
        (isAr ? test.titleAr || test.title : test.title || test.titleAr) ||
        tr("اختبار", "Quiz")
      const newLesson: Lesson = {
        ...emptyLesson(),
        type: "quiz",
        title: lessonTitle,
        content: JSON.stringify({ questions, settings }),
      }
      setQuizQuestions(questions)
      setQuizSettings(settings)
      const sectionId = bankTargetSectionId
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId ? { ...s, lessons: [...s.lessons, newLesson] } : s,
        ),
      )
      setShowTestPicker(false)
      setBankTargetSectionId(null)
      setEditingLesson({ sectionId, lesson: newLesson })
      showToast(tr("تم إضافة الاختبار من مكتبة الاختبارات", "Test added from library"))
    } catch {
      showToast(tr("فشل تحميل الاختبار", "Failed to load test"), "error")
    } finally {
      setAddingTestFromLibrary(false)
    }
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      const nextSections = flushEditingLessonToSections()
      setSections(nextSections)
      const result = await saveNow(nextSections, { force: true })
      if (result.ok) {
        showToast(tr("تم حفظ المحتوى بنجاح", "Content saved successfully"))
      } else {
        showToast(
          result.message || tr("فشل في حفظ المحتوى", "Failed to save content"),
          "error",
        )
      }
    } catch {
      showToast(tr("فشل في حفظ المحتوى", "Failed to save content"), "error")
    } finally {
      setSaving(false)
    }
  }

  const lessonTypeConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
    video: { label: tr("فيديو", "Video"), icon: PlayCircle, color: "text-blue-500 bg-blue-50" },
    text: { label: tr("نص", "Text"), icon: FileText, color: "text-emerald-500 bg-emerald-50" },
    quiz: { label: tr("اختبار", "Quiz"), icon: ClipboardList, color: "text-violet-500 bg-violet-50" },
    pdf: { label: "PDF", icon: FileText, color: "text-red-500 bg-red-50" },
    live: { label: tr("حصة مباشرة", "Live Session"), icon: Video, color: "text-amber-500 bg-amber-50" },
    assignment: { label: tr("واجب", "Assignment"), icon: ClipboardCheck, color: "text-indigo-500 bg-indigo-50" },
  }

  if (courseLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">{tr("جاري تحميل المحتوى...", "Loading content...")}</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {tr("العودة للدورات", "Back to courses")}
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            {tr("محتوى الدورة", "Course Content")}: {course?.titleAr || course?.title || ""}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {sections.length} {tr("أقسام", "sections")} — {sections.reduce((a, s) => a + s.lessons.length, 0)} {tr("درس", "lessons")}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {autosaveLabel ? (
            <span
              className={`text-xs flex items-center gap-1.5 ${
                autosaveStatus === "error" ? "text-red-500" : "text-slate-500"
              }`}
            >
              {(autosaveStatus === "saving" || autosaveStatus === "pending") && (
                <Loader2 className="w-3 h-3 animate-spin" />
              )}
              {autosaveStatus === "saved" && <Check className="w-3 h-3 text-emerald-500" />}
              {autosaveLabel}
            </span>
          ) : null}
          <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={addSection}
            className="gap-2 rounded-xl h-10"
          >
            <FolderPlus className="w-4 h-4" />
            {tr("قسم جديد", "New section")}
          </Button>
          <Button
            onClick={handleSaveAll}
            disabled={saving}
            className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-10"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {tr("حفظ الكل", "Save all")}
          </Button>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {sections.map((section, sectionIdx) => (
          <motion.div
            key={section.id}
            variants={fadeUp}
            initial="initial"
            animate="animate"
            className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden"
          >
            {/* Section Header */}
            <div
              className={`flex items-center gap-3 px-4 py-3 bg-slate-50/50 border-b border-slate-100 ${
                mathapexHost && dnd.isOver(section.id) ? "ring-2 ring-inset ring-blue-300" : ""
              } ${mathapexHost && dnd.isDraggingItem(section.id) ? "opacity-60" : ""}`}
              draggable={mathapexHost}
              onDragStart={mathapexHost ? dnd.startSectionDrag(section.id) : undefined}
              onDragOver={mathapexHost ? dnd.handleDragOver(section.id) : undefined}
              onDragLeave={mathapexHost ? dnd.handleDragLeave(section.id) : undefined}
              onDrop={mathapexHost ? dnd.handleSectionDrop(section.id, reorderSections) : undefined}
              onDragEnd={mathapexHost ? dnd.clearDrag : undefined}
            >
              <GripVertical className={`w-4 h-4 text-slate-300 shrink-0 ${mathapexHost ? "cursor-grab" : "cursor-grab"}`} />
              <button
                onClick={() => toggleSection(section.id)}
                className="flex items-center gap-2 flex-1 min-w-0"
              >
                {section.isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
                {editingSectionTitle === section.id ? (
                  <div className="flex items-center gap-2 flex-1" onClick={(e) => e.stopPropagation()}>
                    <Input
                      value={newSectionTitle}
                      onChange={(e) => setNewSectionTitle(e.target.value)}
                      className="h-8 rounded-lg text-sm"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") updateSectionTitle(section.id, newSectionTitle)
                        if (e.key === "Escape") setEditingSectionTitle(null)
                      }}
                    />
                    <button
                      onClick={() => updateSectionTitle(section.id, newSectionTitle)}
                      className="p-1 rounded hover:bg-slate-200"
                    >
                      <Check className="w-4 h-4 text-emerald-600" />
                    </button>
                  </div>
                ) : (
                  <span className="text-sm font-bold text-slate-900 truncate">{section.title}</span>
                )}
              </button>
              {!section.isPublished && (
                <Badge className="text-[9px] bg-slate-100 text-slate-500 hover:bg-slate-100 px-1.5 py-0 shrink-0">
                  {tr("مخفي عن الطلاب", "Hidden from students")}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] shrink-0">
                {section.lessons.length} {tr("درس", "lessons")}
              </Badge>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingSectionTitle(section.id)
                  setNewSectionTitle(section.title)
                }}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  void toggleSectionVisibility(section.id)
                }}
                title={
                  section.isPublished
                    ? tr("إخفاء القسم عن الطلاب", "Hide section from students")
                    : tr("إظهار القسم للطلاب", "Show section to students")
                }
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                {section.isPublished ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  removeSection(section.id)
                }}
                className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Lessons */}
            <AnimatePresence>
              {section.isExpanded && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="divide-y divide-slate-100">
                    {section.lessons.map((lesson, lessonIdx) => {
                      const typeConf = lessonTypeConfig[lesson.type]
                      return (
                        <div
                          key={lesson.id}
                          className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-50/50 transition-colors group ${
                            mathapexHost && dnd.isOver(lesson.id) ? "ring-2 ring-inset ring-blue-200" : ""
                          } ${mathapexHost && dnd.isDraggingItem(lesson.id) ? "opacity-60" : ""}`}
                          draggable={mathapexHost}
                          onDragStart={
                            mathapexHost ? dnd.startLessonDrag(section.id, lesson.id) : undefined
                          }
                          onDragOver={mathapexHost ? dnd.handleDragOver(lesson.id) : undefined}
                          onDragLeave={mathapexHost ? dnd.handleDragLeave(lesson.id) : undefined}
                          onDrop={
                            mathapexHost
                              ? dnd.handleLessonDrop(section.id, lesson.id, (fromId, toId) =>
                                  reorderLessons(section.id, fromId, toId),
                                )
                              : undefined
                          }
                          onDragEnd={mathapexHost ? dnd.clearDrag : undefined}
                        >
                          <GripVertical className={`w-4 h-4 text-slate-200 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ${mathapexHost ? "cursor-grab opacity-100" : ""}`} />
                          <span className="text-xs font-mono text-slate-300 w-6 text-center shrink-0">
                            {sectionIdx + 1}.{lessonIdx + 1}
                          </span>
                          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${typeConf.color} shrink-0`}>
                            <typeConf.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {lesson.title || tr("درس بدون عنوان", "Untitled lesson")}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-slate-400">{typeConf.label}</span>
                              {lesson.duration > 0 && (
                                <span className="text-[10px] text-slate-400">
                                  {lesson.duration} {tr("دقيقة", "min")}
                                </span>
                              )}
                              {lesson.isFree && (
                                <Badge className="text-[9px] bg-emerald-50 text-emerald-600 hover:bg-emerald-50 px-1.5 py-0">
                                  {tr("مجاني", "Free")}
                                </Badge>
                              )}
                              {!lesson.isPublished && (
                                <Badge className="text-[9px] bg-slate-100 text-slate-500 hover:bg-slate-100 px-1.5 py-0">
                                  {tr("مخفي عن الطلاب", "Hidden from students")}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className={`flex items-center gap-1 transition-opacity ${lesson.isPublished ? "opacity-0 group-hover:opacity-100" : "opacity-100"}`}>
                            {mathapexHost && lesson.type === "assignment" ? (
                              <AssignmentLessonScheduleButton
                                lessonContent={lesson.content}
                                isAr={isAr}
                                role="admin"
                              />
                            ) : null}
                            <button
                              onClick={() =>
                                setEditingLesson({ sectionId: section.id, lesson: { ...lesson } })
                              }
                              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => void toggleLessonVisibility(section.id, lesson.id)}
                              title={
                                lesson.isPublished
                                  ? tr("إخفاء عن الطلاب", "Hide from students")
                                  : tr("إظهار للطلاب", "Show to students")
                              }
                              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400"
                            >
                              {lesson.isPublished ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => removeLesson(section.id, lesson.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Add Lesson Buttons */}
                  <div className="px-4 py-3 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "video")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <PlayCircle className="w-3.5 h-3.5 text-blue-500" />
                        {tr("درس فيديو", "Video lesson")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "text")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-500" />
                        {tr("درس نصي", "Text lesson")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "quiz")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <ClipboardList className="w-3.5 h-3.5 text-violet-500" />
                        {tr("اختبار", "Quiz")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "pdf")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <FileText className="w-3.5 h-3.5 text-red-500" />
                        {tr("ملف PDF", "PDF file")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "live")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <Video className="w-3.5 h-3.5 text-amber-500" />
                        {tr("حصة مباشرة", "Live session")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addLesson(section.id, "assignment")}
                        className="gap-1.5 rounded-lg text-xs h-8"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-indigo-500" />
                        {tr("واجب", "Assignment")}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openQuestionBank(section.id)}
                        className="gap-1.5 rounded-xl text-xs h-9 bg-slate-50 hover:bg-violet-50 hover:border-violet-200 text-slate-700 hover:text-violet-700 border-slate-200"
                      >
                        <BookOpen className="w-4 h-4 text-violet-500" />
                        {tr("من بنك الأسئلة", "From Question Bank")}
                      </Button>
                      {mathapexHost ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openTestLibrary(section.id)}
                          className="gap-1.5 rounded-xl text-xs h-9 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 hover:text-indigo-700 border-slate-200"
                        >
                          <ClipboardList className="w-4 h-4 text-indigo-500" />
                          {tr("من الاختبارات", "From Tests")}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      {/* Add Section */}
      <button
        onClick={addSection}
        className="w-full mt-4 py-4 rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/50 transition-all flex items-center justify-center gap-2 text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        {tr("إضافة قسم جديد", "Add new section")}
      </button>

      {/* Hidden file input for upload */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={
          editingLesson?.lesson.type === "pdf"
            ? "application/pdf"
            : editingLesson?.lesson.type === "video"
              ? "video/mp4,video/webm,video/quicktime"
              : "video/*,application/pdf"
        }
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file || !editingLesson) return
          setUploadingFile(true)
          try {
            const boosted = await uploadAdminLessonFileIfBoosted(file, editingLesson.lesson.type)
            if (boosted) {
              if (boosted.success && boosted.url) {
                setEditingLesson({
                  ...editingLesson,
                  lesson: { ...editingLesson.lesson, videoSource: boosted.url },
                })
                showToast(tr("تم رفع الملف بنجاح", "File uploaded successfully"))
              } else {
                showToast(boosted.message || tr("فشل رفع الملف", "File upload failed"), "error")
              }
            } else {
              const formData = new FormData()
              formData.append("file", file)
              const res = await api.uploadAdminFile(formData)
              const url = extractUploadUrl(res)
              if (url) {
                setEditingLesson({
                  ...editingLesson,
                  lesson: { ...editingLesson.lesson, videoSource: url },
                })
                showToast(tr("تم رفع الملف بنجاح", "File uploaded successfully"))
              } else {
                showToast((res as any).message || tr("فشل رفع الملف", "File upload failed"), "error")
              }
            }
          } catch {
            showToast(tr("فشل رفع الملف", "File upload failed"), "error")
          } finally {
            setUploadingFile(false)
            e.target.value = ""
          }
        }}
      />

      {/* Lesson Editor Modal */}
      <AnimatePresence>
        {editingLesson && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className={`bg-white rounded-2xl shadow-xl w-full my-8 ${
                editingLesson.lesson.type === "quiz" ? "max-w-3xl max-h-[92vh] flex flex-col" : "max-w-2xl"
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">
                  {editingLesson.lesson.type === "quiz"
                    ? editingLesson.lesson.title
                      ? tr("تعديل الاختبار", "Edit quiz")
                      : tr("إنشاء اختبار", "Create quiz")
                    : editingLesson.lesson.title
                      ? tr("تعديل الدرس", "Edit lesson")
                      : tr("درس جديد", "New lesson")}
                </h3>
                <button
                  onClick={() => void closeLessonEditor()}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <div className={`p-5 space-y-5 overflow-y-auto ${editingLesson.lesson.type === "quiz" ? "flex-1 max-h-[calc(92vh-8rem)]" : "max-h-[70vh]"}`}>
                {/* Lesson Type Selection */}
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    {tr("نوع الدرس", "Lesson type")}
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {(["video", "text", "quiz", "pdf", "live", "assignment"] as const).map((type) => {
                      const conf = lessonTypeConfig[type]
                      return (
                        <button
                          key={type}
                          onClick={() => {
                            if (type === "quiz" && editingLesson.lesson.type !== "quiz") {
                              setQuizQuestions([createEmptyQuizQuestion()])
                              setQuizSettings({ ...DEFAULT_QUIZ_SETTINGS })
                            }
                            setEditingLesson({
                              ...editingLesson,
                              lesson: { ...editingLesson.lesson, type },
                            })
                          }}
                          className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                            editingLesson.lesson.type === type
                              ? "border-blue-500 bg-blue-50"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <conf.icon className="w-5 h-5" />
                          <span className="text-xs font-medium">{conf.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                    {tr("عنوان الدرس *", "Lesson title *")}
                  </label>
                  <Input
                    value={editingLesson.lesson.title}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        lesson: { ...editingLesson.lesson, title: e.target.value },
                      })
                    }
                    placeholder={tr("عنوان الدرس", "Lesson title")}
                    className="rounded-xl h-11"
                  />
                </div>

                {editingLesson.lesson.type === "quiz" && (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 sm:p-5">
                    <h4 className="text-base font-bold text-[#0F172A] mb-1">
                      {tr("أسئلة الاختبار", "Quiz questions")}
                    </h4>
                    <p className="text-xs text-[#64748B] mb-4">
                      {tr("نفس نموذج إضافة سؤال في بنك الأسئلة — مجلد، مستوى، نوع السؤال، نص/صورة", "Same form as question bank — folder, difficulty, type, text/image")}
                    </p>
                    <QuizBuilder
                      key={`${editingLesson.lesson.id}-quiz`}
                      questions={quizQuestions}
                      settings={quizSettings}
                      onQuestionsChange={setQuizQuestions}
                      onSettingsChange={setQuizSettings}
                      uploadScope="admin"
                      isAr={isAr}
                      embedded
                      questionReorderEnabled={questionReorderEnabled}
                    />
                  </div>
                )}

                {editingLesson.lesson.type === "assignment" && (
                  <AssignmentLessonEditor
                    courseId={courseId}
                    lessonId={editingLesson.lesson.id}
                    lessonTitle={editingLesson.lesson.title}
                    lessonContent={editingLesson.lesson.content}
                    sections={sections}
                    isAr={isAr}
                    role="admin"
                    accentClass="border-indigo-500 bg-indigo-50 text-indigo-700"
                    onUploadAnswerFile={async (file) => {
                      const fd = new FormData()
                      fd.append("file", file)
                      const res = await api.uploadAdminFile(fd)
                      const url = extractUploadUrl(res)
                      if (!res.success || !url) throw new Error("upload failed")
                      return url
                    }}
                    onChange={({ title, content }) => {
                      setEditingLesson({
                        ...editingLesson,
                        lesson: {
                          ...editingLesson.lesson,
                          ...(title ? { title } : {}),
                          content,
                        },
                      })
                    }}
                  />
                )}

                {/* Description — hidden for quiz (questions are the content) */}
                {editingLesson.lesson.type !== "quiz" && editingLesson.lesson.type !== "assignment" && (
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                    {tr("وصف الدرس", "Lesson description")}
                  </label>
                  <Textarea
                    value={editingLesson.lesson.description}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        lesson: { ...editingLesson.lesson, description: e.target.value },
                      })
                    }
                    placeholder={tr("وصف مختصر للدرس...", "Short lesson description...")}
                    className="rounded-xl min-h-[80px] resize-none"
                  />
                </div>
                )}

                {/* Video Source (for video type) */}
                {editingLesson.lesson.type === "video" && (
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-slate-800 block">
                      {tr("مصدر الفيديو", "Video source")}
                    </label>
                    <div className="flex gap-2">
                      {[
                        { value: "youtube" as const, label: "YouTube", icon: Youtube },
                        { value: "upload" as const, label: tr("رفع", "Upload"), icon: Upload },
                        { value: "url" as const, label: tr("رابط", "Link"), icon: Link2 },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() =>
                            setEditingLesson({
                              ...editingLesson,
                              lesson: { ...editingLesson.lesson, videoType: opt.value },
                            })
                          }
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                            editingLesson.lesson.videoType === opt.value
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          <opt.icon className="w-3.5 h-3.5" />
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {editingLesson.lesson.videoType === "upload" ? (
                      <div
                        onClick={() => !uploadingFile && fileInputRef.current?.click()}
                        className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer transition-all"
                      >
                        {uploadingFile ? (
                          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                        ) : (
                          <Upload className="w-8 h-8 text-slate-400" />
                        )}
                        <p className="text-sm text-slate-600">
                          {uploadingFile ? tr("جاري الرفع...", "Uploading...") : tr("اضغط لرفع فيديو (MP4, WebM)", "Click to upload video (MP4, WebM)")}
                        </p>
                        {editingLesson.lesson.videoSource && (
                          <p className="text-xs text-emerald-600 truncate max-w-full">{editingLesson.lesson.videoSource}</p>
                        )}
                      </div>
                    ) : (
                      <Input
                        value={editingLesson.lesson.videoSource}
                        onChange={(e) =>
                          setEditingLesson({
                            ...editingLesson,
                            lesson: { ...editingLesson.lesson, videoSource: e.target.value },
                          })
                        }
                        placeholder={
                          editingLesson.lesson.videoType === "youtube"
                            ? "https://youtube.com/watch?v=..."
                            : EXTERNAL_VIDEO_LINK_PLACEHOLDER
                        }
                        className="rounded-xl h-11"
                        dir="ltr"
                      />
                    )}
                  </div>
                )}

                {/* Text Content (for text type) */}
                {editingLesson.lesson.type === "text" && (
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                      {tr("محتوى الدرس", "Lesson content")}
                    </label>
                    <Textarea
                      value={editingLesson.lesson.content}
                      onChange={(e) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, content: e.target.value },
                        })
                      }
                      placeholder={tr("اكتب محتوى الدرس...", "Write lesson content...")}
                      className="rounded-xl min-h-[200px]"
                    />
                  </div>
                )}


                {/* Live Session (for live type) */}
                {editingLesson.lesson.type === "live" && (
                  <div className="space-y-3 p-4 rounded-xl bg-amber-50/50 border border-amber-200/60">
                    <label className="text-sm font-semibold text-slate-800 block">
                      {tr("مزود الحصة المباشرة", "Live session provider")}
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingLesson({
                            ...editingLesson,
                            lesson: { ...editingLesson.lesson, meetingProvider: "zoom" },
                          })
                        }
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                          (editingLesson.lesson.meetingProvider || "zoom") === "zoom"
                            ? "border-amber-500 bg-amber-100 text-amber-800"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        Zoom
                      </button>
                      {teamsIntegrationEnabled && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingLesson({
                              ...editingLesson,
                              lesson: { ...editingLesson.lesson, meetingProvider: "teams" },
                            })
                          }
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 text-xs font-medium transition-all ${
                            editingLesson.lesson.meetingProvider === "teams"
                              ? "border-[#5059C9] bg-[#5059C9]/10 text-[#4048b0]"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          <Video className="w-3.5 h-3.5" />
                          Teams
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                        {tr("موعد الحصة *", "Session time *")}
                      </label>
                      <input
                        type="datetime-local"
                        value={editingLesson.lesson.scheduledAt ?? ""}
                        onChange={(e) =>
                          setEditingLesson({
                            ...editingLesson,
                            lesson: { ...editingLesson.lesson, scheduledAt: e.target.value },
                          })
                        }
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                      />
                      {editingLesson.lesson.meetingUrl && (
                        <p className="text-xs text-emerald-600 mt-1.5 truncate">
                          {editingLesson.lesson.meetingProvider === "teams"
                            ? tr("رابط Teams", "Teams link")
                            : tr("رابط Zoom", "Zoom link")}
                          : {editingLesson.lesson.meetingUrl}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* PDF Source (for pdf type) */}
                {editingLesson.lesson.type === "pdf" && (
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-800 block">
                      {tr("ملف PDF", "PDF file")}
                    </label>
                    <div
                      onClick={() => !uploadingFile && fileInputRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer transition-all"
                    >
                      {uploadingFile ? (
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                      ) : (
                        <FileText className="w-8 h-8 text-slate-400" />
                      )}
                      <p className="text-sm text-slate-600">
                        {uploadingFile ? tr("جاري الرفع...", "Uploading...") : tr("اضغط لرفع ملف PDF", "Click to upload PDF file")}
                      </p>
                      {editingLesson.lesson.videoSource && (
                        <p className="text-xs text-emerald-600 truncate max-w-full">{editingLesson.lesson.videoSource}</p>
                      )}
                    </div>
                    <Input
                      value={editingLesson.lesson.videoSource}
                      onChange={(e) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, videoSource: e.target.value },
                        })
                      }
                      placeholder={tr("أو الصق رابط ملف PDF", "Or paste PDF file URL")}
                      className="rounded-xl h-11"
                      dir="ltr"
                    />
                  </div>
                )}

                {/* Duration */}
                {editingLesson.lesson.type !== "quiz" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                        {tr("المدة (دقائق)", "Duration (minutes)")}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={editingLesson.lesson.duration}
                        onChange={(e) =>
                          setEditingLesson({
                            ...editingLesson,
                            lesson: {
                              ...editingLesson.lesson,
                              duration: Number(e.target.value),
                            },
                          })
                        }
                        className="rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                        {tr("سعر الدرس ($)", "Lesson price ($)")}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={editingLesson.lesson.price}
                        onChange={(e) =>
                          setEditingLesson({
                            ...editingLesson,
                            lesson: {
                              ...editingLesson.lesson,
                              price: Number(e.target.value),
                            },
                          })
                        }
                        className="rounded-xl"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}

                {/* Attachments */}
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    {tr("المرفقات", "Attachments")}
                  </label>
                  <input
                    ref={attachmentInputRef}
                    type="file"
                    className="hidden"
                    accept="application/pdf,application/zip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file || !editingLesson) return
                      setUploadingAttachment(true)
                      try {
                        const boosted = await uploadAdminLessonFileIfBoosted(file, "file")
                        if (boosted) {
                          if (boosted.success && boosted.url) {
                            setEditingLesson({
                              ...editingLesson,
                              lesson: {
                                ...editingLesson.lesson,
                                attachments: [
                                  ...(editingLesson.lesson.attachments ?? []),
                                  {
                                    id: "",
                                    name: boosted.name ?? file.name,
                                    url: boosted.url,
                                    type: boosted.type ?? "OTHER",
                                  },
                                ],
                              },
                            })
                            showToast(tr("تم رفع المرفق بنجاح", "Attachment uploaded successfully"))
                          } else {
                            showToast(boosted.message || tr("فشل رفع المرفق", "Attachment upload failed"), "error")
                          }
                        } else {
                          const formData = new FormData()
                          formData.append("file", file)
                          const res = await api.uploadAdminFile(formData)
                          const url = extractUploadUrl(res)
                          if (url) {
                            const data = (res as { data?: { name?: string; type?: string } }).data
                            const name = data?.name ?? file.name
                            const type = data?.type ?? "OTHER"
                            setEditingLesson({
                              ...editingLesson,
                              lesson: {
                                ...editingLesson.lesson,
                                attachments: [
                                  ...(editingLesson.lesson.attachments ?? []),
                                  { id: "", name, url, type },
                                ],
                              },
                            })
                            showToast(tr("تم رفع المرفق بنجاح", "Attachment uploaded successfully"))
                          } else {
                            showToast((res as any).message || tr("فشل رفع المرفق", "Attachment upload failed"), "error")
                          }
                        }
                      } catch {
                        showToast(tr("فشل رفع المرفق", "Attachment upload failed"), "error")
                      } finally {
                        setUploadingAttachment(false)
                        e.target.value = ""
                      }
                    }}
                  />
                  <div
                    onClick={() => !uploadingAttachment && attachmentInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer"
                  >
                    {uploadingAttachment ? (
                      <Loader2 className="w-6 h-6 text-blue-500 mx-auto mb-2 animate-spin" />
                    ) : (
                      <Paperclip className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    )}
                    <p className="text-sm text-slate-500">
                      {uploadingAttachment ? tr("جاري الرفع...", "Uploading...") : tr("اضغط لرفع مرفقات (PDF, ZIP, DOC, PPT)", "Click to upload attachments (PDF, ZIP, DOC, PPT)")}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {tr("حد أقصى 50 ميجابايت", "Max 50 MB")}
                    </p>
                  </div>
                  {(editingLesson.lesson.attachments ?? []).length > 0 && (
                    <div className="mt-3 space-y-2">
                      {editingLesson.lesson.attachments.map((a, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <span className="text-sm text-slate-700 truncate flex-1">{a.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const list = [...(editingLesson.lesson.attachments ?? [])]
                              list.splice(idx, 1)
                              setEditingLesson({
                                ...editingLesson,
                                lesson: { ...editingLesson.lesson, attachments: list },
                              })
                            }}
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Settings */}
                <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-2 flex-1">
                    <Switch
                      checked={editingLesson.lesson.isPublished}
                      onCheckedChange={(v) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, isPublished: v },
                        })
                      }
                      className="data-[state=checked]:bg-emerald-500"
                    />
                    <span className="text-sm text-slate-700">
                      {tr("ظاهر للطلاب", "Visible to students")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-1">
                    <Switch
                      checked={editingLesson.lesson.isFree}
                      onCheckedChange={(v) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, isFree: v },
                        })
                      }
                      className="data-[state=checked]:bg-blue-500"
                    />
                    <span className="text-sm text-slate-700">{tr("درس مجاني", "Free lesson")}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1">
                    <Switch
                      checked={editingLesson.lesson.isDownloadable}
                      onCheckedChange={(v) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, isDownloadable: v },
                        })
                      }
                      className="data-[state=checked]:bg-indigo-500"
                    />
                    <span className="text-sm text-slate-700">{tr("السماح بالتنزيل", "Allow download")}</span>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-5 border-t border-slate-100 flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => void closeLessonEditor()}
                  className="rounded-xl"
                >
                  {tr("إلغاء", "Cancel")}
                </Button>
                <Button
                  onClick={() => void handleSaveLesson()}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-2"
                >
                  <Save className="w-4 h-4" />
                  {tr("حفظ الدرس", "Save lesson")}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Question Bank Modal */}
      {showQuestionBank && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <QuestionBankPickerModal
            data={questionBankData}
            onClose={() => { setShowQuestionBank(false); setBankTargetSectionId(null) }}
            onSelect={(selected) => {
              addFromQuestionBank(selected)
            }}
          />
        </div>
      )}

      {/* Tests Library Modal (MathApex only) */}
      {showTestPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <MathapexTestPickerModal
            data={(testsListData as { data?: unknown })?.data ?? testsListData}
            loading={testsListLoading || addingTestFromLibrary}
            isAr={isAr}
            title={tr("مكتبة الاختبارات", "Tests Library")}
            subtitle={tr("اختر اختباراً لإضافته إلى الدورة", "Pick a test to add to this course")}
            confirmLabel={tr("إضافة الاختبار", "Add test")}
            emptyMessage={tr("لا توجد اختبارات بعد — أضف اختباراً داخل أي كورس وسيظهر هنا", "No tests yet — add a quiz in any course and it will appear here")}
            onClose={() => { setShowTestPicker(false); setBankTargetSectionId(null) }}
            onSelect={(test) => void addFromTestLibrary(test)}
          />
        </div>
      )}

    </div>
  )
}
