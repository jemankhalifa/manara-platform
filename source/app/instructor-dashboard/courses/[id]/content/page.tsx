"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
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
  Upload,
  Link2,
  Youtube,
  Paperclip,
  Loader2,
  FolderPlus,
  Eye,
  EyeOff,
  X,
  Save,
  Check,
  BookOpen,
  FileCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import QuizBuilder, {
  createEmptyQuizQuestion,
  DEFAULT_QUIZ_SETTINGS,
  ensureQuizQuestions,
  ensureQuizSettings,
} from "@/components/admin/courses/quiz-builder"
import { QuestionBankPickerModal } from "@/components/admin/question-bank-picker-modal"
import { MathapexTestPickerModal } from "@/components/admin/mathapex-test-picker-modal"
import { mapQuestionBankItemsToCourseQuiz } from "@/lib/map-question-bank-to-quiz"
import { mapMathApexTestToCourseQuiz } from "@/lib/map-mathapex-test-to-quiz"
import { useCourseContentAutosave } from "@/hooks/use-course-content-autosave"
import { useCourseContentDnD, reorderList } from "@/hooks/use-course-content-dnd"
import { remapEditingLessonAfterSync } from "@/lib/course-content-payload"
import { finalizeQuizQuestionsOrder } from "@/lib/quiz-question-order"
import { isMathapexTenantHost } from "@/lib/mathapex"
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
  id: string
  name: string
  type: string
  url: string
}

interface Lesson {
  id: string
  title: string
  description: string
  type: "video" | "text" | "quiz" | "pdf" | "assignment"
  videoSource: string
  videoType: "upload" | "youtube" | "url"
  content: string
  duration: number
  attachments: Attachment[]
  isPublished: boolean
  isFree: boolean
  isDownloadable: boolean
  price: number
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

export default function InstructorContentBuilderPage() {
  const params = useParams()
  const courseId = params.id as string
  const { showToast, hydrated } = useStore()
  const lessonVideoUploadRef = useRef<HTMLInputElement>(null)
  const [uploadingLessonVideo, setUploadingLessonVideo] = useState(false)

  const { data: courseRes, loading: courseLoading } = useApi(() => api.getCourse(courseId))
  const course = courseRes as any
  const { data: questionBankData, refetch: refetchQuestionBank } = useApi(() => api.getInstructorQuestionBank(), { immediate: false })
  const { data: comprehensiveExamsData, refetch: refetchComprehensiveExams } = useApi(() => api.getInstructorComprehensiveExams(), { immediate: false })
  const { data: testsListData, loading: testsListLoading, refetch: refetchTestsList } = useApi(
    () => api.getInstructorTests({ limit: 200, status: "active" }),
    { immediate: false },
  )

  const [sections, setSections] = useState<Section[]>([
    {
      id: generateId(),
      title: "المقدمة",
      isExpanded: true,
      isPublished: true,
      lessons: [
        {
          ...emptyLesson(),
          title: "ترحيب بالدورة",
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
        showToast("يجب تسجيل الدخول أولاً", "error")
        return
      }
      const res = await api.getInstructorCourseChapters(courseId)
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
              attachments: [],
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
        setSections([])
        setContentLoaded(true)
      } else {
        showToast(res.message || "فشل تحميل المحتوى", "error")
      }
    }
    loadContent()
  }, [courseId, courseLoading, hydrated])

  const [editingLesson, setEditingLesson] = useState<{
    sectionId: string
    lesson: Lesson
  } | null>(null)

  const [showQuizBuilder, setShowQuizBuilder] = useState(false)
  const [quizQuestions, setQuizQuestions] = useState<any[]>([createEmptyQuizQuestion()])
  const [quizSettings, setQuizSettings] = useState({ ...DEFAULT_QUIZ_SETTINGS })

  const [editingSectionTitle, setEditingSectionTitle] = useState<string | null>(null)
  const [newSectionTitle, setNewSectionTitle] = useState("")
  const [saving, setSaving] = useState(false)
  const [showQuestionBank, setShowQuestionBank] = useState(false)
  const [showComprehensiveExamsBank, setShowComprehensiveExamsBank] = useState(false)
  const [showTestPicker, setShowTestPicker] = useState(false)
  const [bankTargetSectionId, setBankTargetSectionId] = useState<string | null>(null)
  const [addingTestFromLibrary, setAddingTestFromLibrary] = useState(false)

  const dnd = useCourseContentDnD()

  const mapSectionsFromApi = useCallback((data: unknown): Section[] => {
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
          attachments: [],
          isPublished: l.isPublished !== false,
          isFree: l.isFree ?? false,
          isDownloadable: l.isDownloadable ?? false,
          price: typeof l.price === "number" && Number.isFinite(l.price) ? l.price : 0,
        }
      }),
    }))
  }, [])

  const flushEditingLessonToSections = useCallback((): Section[] => {
    if (!editingLesson) return sections
    let lesson: Lesson = { ...editingLesson.lesson }
    if (lesson.type === "quiz") {
      lesson = {
        ...lesson,
        content: JSON.stringify({
          questions: finalizeQuizQuestionsOrder(quizQuestions, questionReorderEnabled),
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
    sync: (id, chapters) => api.syncInstructorCourseContent(id, chapters),
    onSectionsSynced: (data, syncedSections) => {
      const mapped = mapSectionsFromApi(data)
      setEditingLesson((editing) => remapEditingLessonAfterSync(syncedSections, mapped, editing))
      setSections(mapped)
    },
    buildOptions: { includeLiveFields: false, includeAttachments: false },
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
      ? "جاري الحفظ التلقائي..."
      : autosaveStatus === "pending"
        ? "سيتم الحفظ تلقائياً..."
        : autosaveStatus === "saved"
          ? "تم الحفظ تلقائياً"
          : autosaveStatus === "error"
            ? "فشل الحفظ التلقائي"
            : ""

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

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: generateId(),
        title: `القسم ${prev.length + 1}`,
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
      showToast(result.message || "فشل حفظ إخفاء الدرس", "error")
    }
  }

  const toggleSectionVisibility = async (sectionId: string) => {
    const nextSections = sections.map((s) =>
      s.id !== sectionId ? s : { ...s, isPublished: !s.isPublished },
    )
    setSections(nextSections)
    const result = await saveNow(nextSections, { force: true })
    if (!result.ok) {
      showToast(result.message || "فشل حفظ إخفاء القسم", "error")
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
        s.id === sectionId ? { ...s, lessons: s.lessons.filter((l) => l.id !== lessonId) } : s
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
      result.ok ? "تم حفظ الدرس بنجاح" : result.message || "فشل في حفظ الدرس",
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

  const openComprehensiveExamsBank = (sectionId: string) => {
    setBankTargetSectionId(sectionId)
    setShowComprehensiveExamsBank(true)
    refetchComprehensiveExams()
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
      const res = await api.getInstructorTest(test.id)
      const fullTest = (res as { data?: unknown }).data ?? res
      if (!fullTest || typeof fullTest !== "object") {
        showToast("فشل تحميل الاختبار", "error")
        return
      }
      const { questions, settings } = mapMathApexTestToCourseQuiz(
        fullTest as Parameters<typeof mapMathApexTestToCourseQuiz>[0],
        generateId,
      )
      if (questions.length === 0) {
        showToast("الاختبار لا يحتوي على أسئلة", "error")
        return
      }
      const lessonTitle = test.titleAr || test.title || "اختبار"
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
      showToast("تم إضافة الاختبار من مكتبة الاختبارات")
    } catch {
      showToast("فشل تحميل الاختبار", "error")
    } finally {
      setAddingTestFromLibrary(false)
    }
  }

  const addFromComprehensiveExam = async (exam: { id: string; title?: string; titleAr?: string }) => {
    if (!bankTargetSectionId) return
    const res = await api.getInstructorComprehensiveExamById(exam.id)
    const details = res.success && res.data ? (res.data as any) : null
    const questions = Array.isArray(details?.questions) ? details.questions : []
    if (questions.length === 0) {
      showToast("لا توجد أسئلة في هذا الامتحان", "error")
      return
    }
    const mappedQuestions = questions.map((q: any) => {
      let opts: Array<{ id: string; text: string; isCorrect: boolean }> = []
      try {
        const arr = JSON.parse(q.options || "[]") as Array<{ id?: string; text?: string; textAr?: string; isCorrect?: boolean }>
        opts = (arr || []).map((o) => ({
          id: String(o.id ?? ""),
          text: o.textAr || o.text || "",
          isCorrect: o.isCorrect ?? String(o.id) === q.correctAnswer,
        }))
      } catch {
        opts = []
      }
      return {
        id: generateId(),
        type: (q.type || "multiple_choice") as "multiple_choice" | "true_false" | "multi_select",
        question: q.questionAr || q.question || "",
        options: opts,
      }
    })
    const newLesson: Lesson = {
      ...emptyLesson(),
      type: "quiz",
      title: `اختبار شامل: ${exam.titleAr || exam.title || "اختبار"}`,
      content: JSON.stringify({ questions: mappedQuestions, settings: quizSettings }),
    }
    const sectionId = bankTargetSectionId
    setQuizQuestions(mappedQuestions)
    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, lessons: [...s.lessons, newLesson] } : s)))
    setShowComprehensiveExamsBank(false)
    setBankTargetSectionId(null)
    setEditingLesson({ sectionId, lesson: newLesson })
    showToast("تم استيراد الاختبار الشامل")
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      const nextSections = flushEditingLessonToSections()
      setSections(nextSections)
      const result = await saveNow(nextSections, { force: true })
      if (result.ok) showToast("تم حفظ المحتوى بنجاح")
      else showToast(result.message || "فشل في حفظ المحتوى", "error")
    } catch {
      showToast("فشل في حفظ المحتوى", "error")
    } finally {
      setSaving(false)
    }
  }

  const lessonTypeConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
    video: { label: "فيديو", icon: PlayCircle, color: "text-blue-500 bg-blue-50" },
    text: { label: "نص", icon: FileText, color: "text-emerald-500 bg-emerald-50" },
    quiz: { label: "اختبار", icon: ClipboardList, color: "text-violet-500 bg-violet-50" },
    pdf: { label: "PDF", icon: FileText, color: "text-red-500 bg-red-50" },
    assignment: { label: "واجب", icon: ClipboardCheck, color: "text-indigo-500 bg-indigo-50" },
  }

  if (courseLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">جاري تحميل المحتوى...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link
            href="/instructor-dashboard/courses"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            العودة للدورات
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            محتوى الدورة: {course?.titleAr || course?.title || ""}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {sections.length} أقسام — {sections.reduce((a, s) => a + s.lessons.length, 0)} درس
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
            قسم جديد
          </Button>
          <Button
            onClick={handleSaveAll}
            disabled={saving}
            className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-10"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ الكل
          </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map((section, sectionIdx) => (
          <motion.div
            key={section.id}
            variants={fadeUp}
            initial="initial"
            animate="animate"
            className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden"
          >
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
                  مخفي عن الطلاب
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] shrink-0">
                {section.lessons.length} درس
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
                title={section.isPublished ? "إخفاء القسم عن الطلاب" : "إظهار القسم للطلاب"}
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
                              {lesson.title || "درس بدون عنوان"}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-slate-400">{typeConf.label}</span>
                              {lesson.duration > 0 && (
                                <span className="text-[10px] text-slate-400">
                                  {lesson.duration} دقيقة
                                </span>
                              )}
                              {lesson.isFree && (
                                <Badge className="text-[9px] bg-emerald-50 text-emerald-600 hover:bg-emerald-50 px-1.5 py-0">
                                  مجاني
                                </Badge>
                              )}
                              {!lesson.isPublished && (
                                <Badge className="text-[9px] bg-slate-100 text-slate-500 hover:bg-slate-100 px-1.5 py-0">
                                  مخفي عن الطلاب
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className={`flex items-center gap-1 transition-opacity ${lesson.isPublished ? "opacity-0 group-hover:opacity-100" : "opacity-100"}`}>
                            {mathapexHost && lesson.type === "assignment" ? (
                              <AssignmentLessonScheduleButton
                                lessonContent={lesson.content}
                                isAr={isAr}
                                role="instructor"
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
                              title={lesson.isPublished ? "إخفاء عن الطلاب" : "إظهار للطلاب"}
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

                  <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLesson(section.id, "video")}
                      className="gap-1.5 rounded-lg text-xs h-8"
                    >
                      <PlayCircle className="w-3.5 h-3.5 text-blue-500" />
                      درس فيديو
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLesson(section.id, "text")}
                      className="gap-1.5 rounded-lg text-xs h-8"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-500" />
                      درس نصي
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLesson(section.id, "quiz")}
                      className="gap-1.5 rounded-lg text-xs h-8"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-violet-500" />
                      اختبار
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLesson(section.id, "pdf")}
                      className="gap-1.5 rounded-lg text-xs h-8"
                    >
                      <FileText className="w-3.5 h-3.5 text-red-500" />
                      ملف PDF
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addLesson(section.id, "assignment")}
                      className="gap-1.5 rounded-lg text-xs h-8"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 text-indigo-500" />
                      واجب
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openQuestionBank(section.id)}
                      className="gap-1.5 rounded-lg text-xs h-8 border-violet-200 text-violet-700 hover:bg-violet-50"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-violet-500" />
                      استورد من بنك الأسئلة
                    </Button>
                    {mathapexHost ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openTestLibrary(section.id)}
                        className="gap-1.5 rounded-lg text-xs h-8 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                      >
                        <ClipboardList className="w-3.5 h-3.5 text-indigo-500" />
                        استورد من الاختبارات
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openComprehensiveExamsBank(section.id)}
                      className="gap-1.5 rounded-lg text-xs h-8 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                    >
                      <FileCheck className="w-3.5 h-3.5 text-indigo-500" />
                      استورد امتحان شامل
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      <button
        onClick={addSection}
        className="w-full mt-4 py-4 rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/50 transition-all flex items-center justify-center gap-2 text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        إضافة قسم جديد
      </button>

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
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">
                  {editingLesson.lesson.type === "quiz"
                    ? editingLesson.lesson.title
                      ? "تعديل الاختبار"
                      : "إنشاء اختبار"
                    : editingLesson.lesson.title
                      ? "تعديل الدرس"
                      : "درس جديد"}
                </h3>
                <button
                  onClick={() => void closeLessonEditor()}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <div className={`p-5 space-y-5 overflow-y-auto ${editingLesson.lesson.type === "quiz" ? "flex-1 max-h-[calc(92vh-8rem)]" : "max-h-[70vh]"}`}>
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    نوع الدرس
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {(["video", "text", "quiz", "pdf", "assignment"] as const).map((type) => {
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

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                    عنوان الدرس *
                  </label>
                  <Input
                    value={editingLesson.lesson.title}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        lesson: { ...editingLesson.lesson, title: e.target.value },
                      })
                    }
                    placeholder="عنوان الدرس"
                    className="rounded-xl h-11"
                  />
                </div>

                {editingLesson.lesson.type === "quiz" && (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 sm:p-5">
                    <h4 className="text-base font-bold text-[#0F172A] mb-1">أسئلة الاختبار</h4>
                    <p className="text-xs text-[#64748B] mb-4">
                      نفس نموذج إضافة سؤال في بنك الأسئلة — مجلد، مستوى، نوع السؤال، نص/صورة
                    </p>
                    <QuizBuilder
                      key={`${editingLesson.lesson.id}-quiz`}
                      questions={quizQuestions}
                      settings={quizSettings}
                      onQuestionsChange={setQuizQuestions}
                      onSettingsChange={setQuizSettings}
                      uploadScope="instructor"
                      isAr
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
                    isAr
                    role="instructor"
                    accentClass="border-indigo-500 bg-indigo-50 text-indigo-700"
                    onUploadAnswerFile={async (file) => {
                      const data = await api.uploadMessageAttachment(file)
                      if (!data?.url) throw new Error("upload failed")
                      return data.url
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

                {editingLesson.lesson.type !== "quiz" && editingLesson.lesson.type !== "assignment" && (
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                    وصف الدرس
                  </label>
                  <Textarea
                    value={editingLesson.lesson.description}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        lesson: { ...editingLesson.lesson, description: e.target.value },
                      })
                    }
                    placeholder="وصف مختصر للدرس..."
                    className="rounded-xl min-h-[80px] resize-none"
                  />
                </div>
                )}

                {editingLesson.lesson.type === "video" && (
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-slate-800 block">
                      مصدر الفيديو
                    </label>
                    <div className="flex gap-2">
                      {[
                        { value: "youtube" as const, label: "YouTube", icon: Youtube },
                        { value: "upload" as const, label: "رفع", icon: Upload },
                        { value: "url" as const, label: "رابط", icon: Link2 },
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
                      <div className="space-y-2">
                        <input
                          ref={lessonVideoUploadRef}
                          type="file"
                          className="hidden"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={async (e) => {
                            const file = e.target.files?.[0]
                            if (!file) return
                            setUploadingLessonVideo(true)
                            try {
                              const res = await api.uploadCourseVideo(file)
                              const url = (res as { data?: { url?: string } }).data?.url
                              if (res.success && url) {
                                setEditingLesson({
                                  ...editingLesson,
                                  lesson: { ...editingLesson.lesson, videoSource: url },
                                })
                                showToast("تم رفع الفيديو بنجاح")
                              } else {
                                showToast((res as { message?: string }).message || "فشل رفع الفيديو", "error")
                              }
                            } catch {
                              showToast("فشل رفع الفيديو", "error")
                            } finally {
                              setUploadingLessonVideo(false)
                              e.target.value = ""
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl w-full sm:w-auto"
                          disabled={uploadingLessonVideo}
                          onClick={() => !uploadingLessonVideo && lessonVideoUploadRef.current?.click()}
                        >
                          {uploadingLessonVideo ? (
                            <Loader2 className="w-4 h-4 animate-spin me-2 inline" />
                          ) : (
                            <Upload className="w-4 h-4 me-2 inline" />
                          )}
                          رفع فيديو (محمي)
                        </Button>
                        {editingLesson.lesson.videoSource ? (
                          <p className="text-xs text-emerald-600 truncate" dir="ltr">
                            {editingLesson.lesson.videoSource}
                          </p>
                        ) : null}
                        <Input
                          value={editingLesson.lesson.videoSource}
                          onChange={(e) =>
                            setEditingLesson({
                              ...editingLesson,
                              lesson: { ...editingLesson.lesson, videoSource: e.target.value },
                            })
                          }
                          placeholder="أو الصق رابط YouTube / vdocipher:… / رابط مباشر"
                          className="rounded-xl h-11"
                          dir="ltr"
                        />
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
                            : "https://drive.google.com/... أو https://onedrive.live.com/... أو https://example.com/video.mp4"
                        }
                        className="rounded-xl h-11"
                        dir="ltr"
                      />
                    )}
                  </div>
                )}

                {editingLesson.lesson.type === "text" && (
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                      محتوى الدرس
                    </label>
                    <Textarea
                      value={editingLesson.lesson.content}
                      onChange={(e) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, content: e.target.value },
                        })
                      }
                      placeholder="اكتب محتوى الدرس..."
                      className="rounded-xl min-h-[200px]"
                    />
                  </div>
                )}


                {editingLesson.lesson.type === "pdf" && (
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                      رابط الملف
                    </label>
                    <Input
                      value={editingLesson.lesson.videoSource}
                      onChange={(e) =>
                        setEditingLesson({
                          ...editingLesson,
                          lesson: { ...editingLesson.lesson, videoSource: e.target.value },
                        })
                      }
                      placeholder="رابط ملف PDF"
                      className="rounded-xl h-11"
                      dir="ltr"
                    />
                  </div>
                )}

                {editingLesson.lesson.type !== "quiz" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                        المدة (دقائق)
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
                        سعر الدرس ($)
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

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    المرفقات
                  </label>
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer">
                    <Paperclip className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">
                      اسحب الملفات هنا أو اضغط للرفع
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      PDF, ZIP, DOC, PPT — حد أقصى 50 ميجابايت
                    </p>
                  </div>
                </div>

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
                    <span className="text-sm text-slate-700">ظاهر للطلاب</span>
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
                    <span className="text-sm text-slate-700">درس مجاني</span>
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
                    <span className="text-sm text-slate-700">السماح بالتنزيل</span>
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-slate-100 flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => void closeLessonEditor()}
                  className="rounded-xl"
                >
                  إلغاء
                </Button>
                <Button
                  onClick={() => void handleSaveLesson()}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-2"
                >
                  <Save className="w-4 h-4" />
                  حفظ الدرس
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
            onSelect={(selected) => addFromQuestionBank(selected)}
          />
        </div>
      )}

      {/* Tests Library Modal (MathApex only) */}
      {showTestPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <MathapexTestPickerModal
            data={(testsListData as { data?: unknown })?.data ?? testsListData}
            loading={testsListLoading || addingTestFromLibrary}
            title="مكتبة الاختبارات"
            subtitle="اختر اختباراً لإضافته إلى الدورة"
            confirmLabel="إضافة الاختبار"
            emptyMessage="لا توجد اختبارات بعد — أضف اختباراً داخل أي كورس وسيظهر هنا"
            onClose={() => { setShowTestPicker(false); setBankTargetSectionId(null) }}
            onSelect={(test) => void addFromTestLibrary(test)}
          />
        </div>
      )}

      {/* Comprehensive Exams Modal */}
      {showComprehensiveExamsBank && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <FileCheck className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">الاختبارات الشاملة</h3>
                  <p className="text-xs text-slate-500">اختر اختبارًا شاملًا لإضافته كاختبار في هذا القسم</p>
                </div>
              </div>
              <button onClick={() => { setShowComprehensiveExamsBank(false); setBankTargetSectionId(null) }} className="p-2 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {(() => {
                const list = Array.isArray(comprehensiveExamsData) ? comprehensiveExamsData : (comprehensiveExamsData as { data?: unknown[] })?.data
                const items = (list ?? []) as Array<{ id: string; title?: string; titleAr?: string; questionsCount?: number }>
                if (items.length === 0) {
                  return (
                    <div className="text-center py-12">
                      <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">لا توجد اختبارات شاملة بعد</p>
                    </div>
                  )
                }
                return (
                  <div className="grid gap-3">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => addFromComprehensiveExam(item)}
                        className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-start group"
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-indigo-100 flex items-center justify-center shrink-0">
                          <FileCheck className="w-6 h-6 text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{item.titleAr || item.title || "اختبار شامل"}</p>
                          <p className="text-xs text-slate-500">{item.questionsCount || 0} سؤال</p>
                        </div>
                        <Plus className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                )
              })()}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
