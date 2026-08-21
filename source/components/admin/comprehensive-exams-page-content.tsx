"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, PenLine, Plus, Trash2, Loader2, FileText, ListPlus, BarChart2, Settings, UserPlus, X } from "lucide-react"
import { CourseStudentPicker } from "@/components/admin/course-student-picker"
import { QuestionBankNestedFolderPicker } from "@/components/admin/question-bank-nested-folder-picker"
import {
  MathapexManualQuestionFields,
  emptyManualQuestion,
  serializeManualQuestion,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields"
import {
  QUESTION_BANK_CATEGORIES,
  QUESTION_BANK_DIFFICULTIES,
  serializeAnswerExplanation,
  type AnswerExplanation,
} from "@/lib/answer-explanation"
import type { PlatformUploadScope } from "@/lib/upload-platform-file"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"

type ComprehensiveExamsPageContentProps = {
  mode: "admin" | "instructor"
  questionsBasePath: string
}

export function ComprehensiveExamsPageContent({
  mode,
  questionsBasePath,
}: ComprehensiveExamsPageContentProps) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const isAdmin = mode === "admin"
  const uploadScope: PlatformUploadScope = isAdmin ? "admin" : "instructor"
  const { showToast } = useStore()
  const [activeTab, setActiveTab] = useState<"exams" | "results">("exams")
  const [showCreate, setShowCreate] = useState(false)
  const [editingExam, setEditingExam] = useState<(typeof exams)[0] | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [assignExam, setAssignExam] = useState<(typeof exams)[0] | null>(null)
  const [assignSaving, setAssignSaving] = useState(false)
  const [assignLoading, setAssignLoading] = useState(false)
  const [assignedOnly, setAssignedOnly] = useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [questionSource, setQuestionSource] = useState<"bank" | "manual">("bank")
  const [selectedBankIds, setSelectedBankIds] = useState<Set<string>>(new Set())
  const [manualQuestion, setManualQuestion] = useState<ManualQuestionDraft>(emptyManualQuestion())
  const [manualCategory, setManualCategory] = useState("")
  const [manualDifficulty, setManualDifficulty] = useState("medium")
  const [manualAnswerExplanation, setManualAnswerExplanation] = useState<AnswerExplanation | null>(null)
  const emptyForm = () => ({
    title: "",
    titleAr: "",
    courseId: "",
    duration: 60,
    passingScore: 60,
    maxAttempts: 2,
    retakeUntilPass: false,
    showCorrectAnswer: true,
    randomizeQuestions: false,
    randomizeOptions: false,
    startDate: "",
    endDate: "",
    status: "active",
    hasCertificate: false,
    passingScoreForCertificate: null as number | null,
    certificateTemplateId: "" as string,
    rewardPoints: 0,
  })
  const [form, setForm] = useState(emptyForm)

  const { data: examsData, loading, refetch } = useApi(() =>
    isAdmin ? api.getAdminComprehensiveExams() : api.getInstructorComprehensiveExams(),
  )
  const { data: resultsData, loading: resultsLoading } = useApi(
    () => (isAdmin ? api.getAdminComprehensiveExamResults() : api.getInstructorComprehensiveExamResults()),
    { deps: [activeTab, mode], immediate: activeTab === "results" },
  )
  const { data: coursesData } = useApi(() =>
    isAdmin ? api.getAdminCourses() : api.getInstructorCourses({ limit: 200 }),
  )
  const { data: templatesRes } = useApi(() => api.getAdminCertificateTemplates(), {
    immediate: isAdmin,
  })
  const { data: bankRes } = useApi(
    () => (isAdmin ? api.getAdminQuestionBank() : api.getInstructorQuestionBank()),
    { immediate: showCreate && !editingExam },
  )
  const { data: foldersRes } = useApi(
    () => (isAdmin ? api.getAdminQuestionBankFolders() : api.getInstructorQuestionBankFolders()),
    { immediate: showCreate && !editingExam },
  )

  const examsList = Array.isArray(examsData) ? examsData : (examsData as { data?: unknown[] })?.data
  const exams = (examsList ?? []) as Array<{
    id: string
    title: string
    titleAr?: string
    courseId: string
    course?: { title?: string; titleAr?: string }
    questions?: number
    participants?: number
    assignedCount?: number
    assignedOnly?: boolean
    duration?: number
    passingScore?: number
    maxAttempts?: number
  }>

  const resultsList = Array.isArray(resultsData) ? resultsData : (resultsData as { data?: unknown[] })?.data
  const results = (resultsList ?? []) as Array<{
    id: string
    studentId: string
    student?: string
    studentEmail?: string
    score: number
    passed: boolean
    attempts: number
    comprehensiveExam?: { title?: string; titleAr?: string }
  }>

  const courses = useMemo(() => {
    const list = Array.isArray(coursesData) ? coursesData : (coursesData as { data?: unknown[] })?.data
    return (list ?? []).map((c: Record<string, unknown>) => ({ id: String(c.id ?? ""), title: String(c.title ?? c.titleAr ?? "") }))
  }, [coursesData])

  const templates = useMemo(() => {
    const raw = templatesRes as any
    return Array.isArray(raw) ? raw : raw?.data ?? []
  }, [templatesRes])

  const bankItems = useMemo(() => {
    const raw = bankRes as { data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>> | null
    const list = Array.isArray(raw) ? raw : (raw?.data ?? [])
    return Array.isArray(list) ? list : []
  }, [bankRes])

  const bankFolders = useMemo(() => {
    const raw = foldersRes as { data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>> | null
    const list = Array.isArray(raw) ? raw : (raw?.data ?? [])
    return Array.isArray(list) ? list : []
  }, [foldersRes])

  const resetQuestionDraft = () => {
    setQuestionSource("bank")
    setSelectedBankIds(new Set())
    setManualQuestion(emptyManualQuestion())
    setManualCategory("")
    setManualDifficulty("medium")
    setManualAnswerExplanation(null)
  }

  const toggleBank = (id: string) => {
    setSelectedBankIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const bulkSelectBank = (ids: string[], selected: boolean) => {
    setSelectedBankIds((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (selected) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  const closeCreateModal = () => {
    setShowCreate(false)
    setEditingExam(null)
    setForm(emptyForm())
    resetQuestionDraft()
  }

  const openCreateModal = () => {
    setEditingExam(null)
    setForm(emptyForm())
    resetQuestionDraft()
    setShowCreate(true)
  }

  const handleCreate = async () => {
    if (!form.title.trim() || !form.courseId) {
      showToast(isAr ? "العنوان والدورة مطلوبان" : "Title and course required", "error")
      return
    }

    const manualPayload =
      questionSource === "manual" ? serializeManualQuestion(manualQuestion) : null

    if (questionSource === "bank" && selectedBankIds.size === 0) {
      showToast(isAr ? "اختر سؤالاً واحداً على الأقل من البنك" : "Select at least one question from the bank", "error")
      return
    }

    if (questionSource === "manual") {
      if (!manualCategory) {
        showToast(isAr ? "اختر تصنيف السؤال (المجلد)" : "Select question category (folder)", "error")
        return
      }
      if (!manualPayload) {
        showToast(
          isAr ? "أكمل السؤال وحدد الإجابة الصحيحة" : "Complete question and mark correct answer",
          "error",
        )
        return
      }
    }

    setSaving(true)
    try {
      const payload = {
        courseId: form.courseId,
        title: form.title,
        titleAr: form.titleAr || undefined,
        duration: form.duration,
        passingScore: form.passingScore,
        maxAttempts: form.retakeUntilPass ? 0 : Math.max(0, Math.floor(Number(form.maxAttempts) || 0)),
        retakeUntilPass: form.retakeUntilPass,
        showCorrectAnswer: form.showCorrectAnswer,
        randomizeQuestions: form.randomizeQuestions,
        randomizeOptions: form.randomizeOptions,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        status: form.status,
        ...(isAdmin
          ? {
              hasCertificate: form.hasCertificate,
              passingScoreForCertificate: form.hasCertificate ? form.passingScoreForCertificate : null,
              certificateTemplateId:
                form.hasCertificate && form.certificateTemplateId ? form.certificateTemplateId : null,
              rewardPoints: form.rewardPoints,
            }
          : {}),
      }

      const res = isAdmin
        ? await api.createAdminComprehensiveExam(payload)
        : await api.createInstructorComprehensiveExam(payload)

      const created = res as { data?: { id?: string }; id?: string }
      const examId = created?.data?.id ?? created?.id
      if (!examId) {
        showToast(isAr ? "فشل إنشاء الامتحان" : "Failed to create exam", "error")
        return
      }

      if (questionSource === "bank" && selectedBankIds.size > 0) {
        if (isAdmin) {
          await api.importAdminComprehensiveExamQuestionsFromBank(examId, [...selectedBankIds])
        } else {
          await api.importInstructorComprehensiveExamQuestionsFromBank(examId, [...selectedBankIds])
        }
      } else if (questionSource === "manual" && manualPayload) {
        const questionBody = {
          ...manualPayload,
          category: manualCategory,
          difficulty: manualDifficulty,
          answerExplanation: serializeAnswerExplanation(manualAnswerExplanation),
        }
        if (isAdmin) {
          await api.addAdminComprehensiveExamQuestion(examId, questionBody)
        } else {
          await api.addInstructorComprehensiveExamQuestion(examId, questionBody)
        }
      }

      showToast(isAr ? "تم إنشاء الامتحان" : "Exam created", "success")
      closeCreateModal()
      refetch()
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const openEditExam = (exam: (typeof exams)[0]) => {
    setEditingExam(exam)
    const ex = exam as { hasCertificate?: boolean; passingScoreForCertificate?: number | null; certificateTemplateId?: string | null }
    setForm({
      title: exam.title,
      titleAr: exam.titleAr || "",
      courseId: exam.courseId,
      duration: exam.duration ?? 60,
      passingScore: exam.passingScore ?? 60,
      maxAttempts: exam.maxAttempts ?? 2,
      retakeUntilPass: Boolean((exam as { retakeUntilPass?: boolean }).retakeUntilPass),
      showCorrectAnswer: (exam as { showCorrectAnswer?: boolean }).showCorrectAnswer ?? true,
      randomizeQuestions: (exam as { randomizeQuestions?: boolean }).randomizeQuestions ?? false,
      randomizeOptions: (exam as { randomizeOptions?: boolean }).randomizeOptions ?? false,
      startDate: (exam as { startDate?: string }).startDate ? new Date((exam as { startDate?: string }).startDate!).toISOString().slice(0, 16) : "",
      endDate: (exam as { endDate?: string }).endDate ? new Date((exam as { endDate?: string }).endDate!).toISOString().slice(0, 16) : "",
      status: (exam as { status?: string }).status ?? "active",
      hasCertificate: ex.hasCertificate ?? false,
      passingScoreForCertificate: ex.passingScoreForCertificate ?? null,
      certificateTemplateId: ex.certificateTemplateId ?? "",
      rewardPoints: (exam as { rewardPoints?: number }).rewardPoints ?? 0,
    })
  }

  const handleUpdateExam = async () => {
    if (!editingExam) return
    setSaving(true)
    try {
      const payload = {
        title: form.title,
        titleAr: form.titleAr || undefined,
        courseId: form.courseId,
        duration: form.duration,
        passingScore: form.passingScore,
        maxAttempts: form.retakeUntilPass ? 0 : Math.max(0, Math.floor(Number(form.maxAttempts) || 0)),
        retakeUntilPass: form.retakeUntilPass,
        showCorrectAnswer: form.showCorrectAnswer,
        randomizeQuestions: form.randomizeQuestions,
        randomizeOptions: form.randomizeOptions,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        status: form.status,
        ...(isAdmin
          ? {
              hasCertificate: form.hasCertificate,
              passingScoreForCertificate: form.hasCertificate ? form.passingScoreForCertificate : null,
              certificateTemplateId:
                form.hasCertificate && form.certificateTemplateId ? form.certificateTemplateId : null,
              rewardPoints: form.rewardPoints,
            }
          : {}),
      }
      if (isAdmin) {
        await api.updateAdminComprehensiveExam(editingExam.id, payload)
      } else {
        await api.updateInstructorComprehensiveExam(editingExam.id, payload)
      }
      showToast(isAr ? "تم التحديث" : "Updated", "success")
      setEditingExam(null)
      refetch()
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      if (isAdmin) {
        await api.deleteAdminComprehensiveExam(id)
      } else {
        await api.deleteInstructorComprehensiveExam(id)
      }
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const openAssignModal = async (exam: (typeof exams)[0]) => {
    if (!isAdmin) return
    setAssignExam(exam)
    setAssignLoading(true)
    try {
      const assignmentsRes = await api.getAdminComprehensiveExamAssignments(exam.id)
      const payload = (assignmentsRes as { data?: { assignedOnly?: boolean; assignments?: Array<{ studentId: string }> } })?.data ?? assignmentsRes
      const data = payload as { assignedOnly?: boolean; assignments?: Array<{ studentId: string }> }
      setAssignedOnly(data.assignedOnly ?? false)
      setSelectedStudentIds((data.assignments ?? []).map((a) => a.studentId))
    } catch {
      showToast(isAr ? "فشل تحميل التعيينات" : "Failed to load assignments", "error")
      setAssignExam(null)
    } finally {
      setAssignLoading(false)
    }
  }

  const handleSaveAssignments = async () => {
    if (!assignExam) return
    if (assignedOnly && selectedStudentIds.length === 0) {
      showToast(isAr ? "اختر طالباً واحداً على الأقل" : "Select at least one student", "error")
      return
    }
    setAssignSaving(true)
    try {
      await api.setAdminComprehensiveExamAssignments(assignExam.id, {
        studentIds: selectedStudentIds,
        assignedOnly,
      })
      showToast(isAr ? "تم حفظ التعيين" : "Assignments saved", "success")
      setAssignExam(null)
      refetch()
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setAssignSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "امتحانات شاملة" : "Comprehensive Exams"}</h1>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr
              ? "امتحانات مراجعة متعددة المواضيع لتقييم تقدم الطالب عبر عدة وحدات (مثل الموضوع 1 إلى 7)"
              : "Multi-topic review exams that evaluate student progress across a range of subjects (e.g. Topic 1 through Topic 7)"}
          </p>
        </div>
        <Button onClick={openCreateModal} className="gap-2 rounded-xl bg-primary">
          <Plus className="w-4 h-4" /> {isAr ? "إنشاء امتحان" : "Create Exam"}
        </Button>
      </div>

      <div className="flex gap-1 bg-[#F1F5F9] rounded-xl p-1 w-fit">
        <button
          onClick={() => setActiveTab("exams")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "exams" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"}`}
        >
          {isAr ? "الامتحانات" : "Exams"}
        </button>
        <button
          onClick={() => setActiveTab("results")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "results" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"}`}
        >
          {isAr ? "نتائج الطلاب" : "Student Results"}
        </button>
      </div>

      {activeTab === "exams" && (
        <>
          {exams.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center"
            >
              <FileText className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
              <p className="text-sm font-medium text-[#64748B]">{isAr ? "لا توجد امتحانات شاملة" : "No comprehensive exams yet"}</p>
              <Button onClick={openCreateModal} className="mt-4 gap-2 rounded-xl">
                <Plus className="w-4 h-4" /> {isAr ? "إنشاء امتحان" : "Create Exam"}
              </Button>
            </motion.div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase border-b border-[#E2E8F0]">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "الامتحان" : "Exam"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الدورة" : "Course"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الأسئلة" : "Questions"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "المشاركون" : "Participants"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "التعيين" : "Assignment"}</th>
                    <th className="text-start px-3 py-3 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((exam) => (
                    <tr key={exam.id} className="border-t border-[#E2E8F0] hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{exam.titleAr || exam.title}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">
                        {(exam.course as { titleAr?: string; title?: string })?.titleAr ?? (exam.course as { title?: string })?.title ?? ""}
                      </td>
                      <td className="px-3 py-3 text-sm">{exam.questions ?? 0}</td>
                      <td className="px-3 py-3 text-sm">{exam.participants ?? 0}</td>
                      <td className="px-3 py-3 text-sm">
                        {exam.assignedOnly ? (
                          <span className="inline-flex px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-100 text-amber-800">
                            {isAr ? `${exam.assignedCount ?? 0} طالب` : `${exam.assignedCount ?? 0} students`}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] text-xs">{isAr ? "كل المسجلين" : "All enrolled"}</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          {isAdmin ? (
                            <button
                              onClick={() => openAssignModal(exam)}
                              className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700"
                              title={isAr ? "تعيين طلاب" : "Assign students"}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                          <Link
                            href={`${questionsBasePath}/${exam.id}/questions`}
                            className="p-1.5 rounded-lg hover:bg-primary/10 text-primary"
                            title={isAr ? "إضافة أسئلة" : "Add questions"}
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => openEditExam(exam)}
                            className="p-1.5 rounded-lg hover:bg-[#64748B]/10 text-[#64748B]"
                            title={isAr ? "إعدادات الامتحان" : "Exam settings"}
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(exam.id)}
                            disabled={deletingId === exam.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50"
                          >
                            {deletingId === exam.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === "results" && (
        <>
          {resultsLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : results.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center"
            >
              <BarChart2 className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
              <p className="text-sm font-medium text-[#64748B]">{isAr ? "لا توجد نتائج بعد" : "No results yet"}</p>
            </motion.div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="text-[11px] text-[#94A3B8] uppercase border-b border-[#E2E8F0]">
                    <th className="text-start px-5 py-3 font-semibold">{isAr ? "الطالب" : "Student"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الامتحان" : "Exam"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "الدرجة" : "Score"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "المحاولات" : "Attempts"}</th>
                    <th className="text-start px-3 py-3 font-semibold">{isAr ? "النتيجة" : "Result"}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id} className="border-t border-[#E2E8F0] hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3 text-sm font-medium text-[#0F172A]">{r.student ?? r.studentEmail ?? "—"}</td>
                      <td className="px-3 py-3 text-sm text-[#64748B]">{(r.comprehensiveExam as { titleAr?: string; title?: string })?.titleAr ?? (r.comprehensiveExam as { title?: string })?.title ?? "—"}</td>
                      <td className="px-3 py-3 text-sm font-bold">{r.score.toFixed(0)}%</td>
                      <td className="px-3 py-3 text-sm">{r.attempts}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold ${r.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {r.passed ? (isAr ? "ناجح" : "Passed") : (isAr ? "راسب" : "Failed")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Dialog open={showCreate || !!editingExam} onOpenChange={(open) => { if (!open) closeCreateModal() }}>
        <DialogContent className={`max-h-[90vh] overflow-y-auto ${!editingExam && questionSource === "manual" ? "max-w-3xl" : "max-w-2xl"}`}>
          <DialogHeader>
            <DialogTitle>
              {editingExam
                ? isAr ? "إعدادات الامتحان" : "Exam Settings"
                : isAr ? "إنشاء امتحان شامل" : "Create Comprehensive Exam"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "الدورة" : "Course"}</label>
                <select
                  value={form.courseId}
                  onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  disabled={!!editingExam}
                >
                  <option value="">{isAr ? "اختر الدورة" : "Select course"}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "عنوان الامتحان" : "Exam Title"}</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  placeholder={isAr ? "عنوان الامتحان" : "Exam title"}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "العنوان (عربي)" : "Title (Ar)"}</label>
                <input
                  value={form.titleAr}
                  onChange={(e) => setForm((f) => ({ ...f, titleAr: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "المدة (دقيقة)" : "Duration (min)"}</label>
                  <input
                    type="number"
                    value={form.duration}
                    onChange={(e) => setForm((f) => ({ ...f, duration: Number(e.target.value) }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    min={1}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "درجة النجاح (%)" : "Passing Score (%)"}</label>
                  <input
                    type="number"
                    value={form.passingScore}
                    onChange={(e) => setForm((f) => ({ ...f, passingScore: Number(e.target.value) }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    min={0}
                    max={100}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "عدد المحاولات" : "Max Attempts"}</label>
                <input
                  type="number"
                  value={form.maxAttempts}
                  disabled={form.retakeUntilPass}
                  onChange={(e) => setForm((f) => ({ ...f, maxAttempts: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm disabled:opacity-50"
                  min={0}
                  max={100}
                />
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {form.retakeUntilPass
                    ? isAr
                      ? "مُعطّل أثناء «إعادة حتى النجاح»"
                      : "Disabled while “retake until pass” is on"
                    : isAr
                      ? "0 = غير محدود"
                      : "0 = unlimited"}
                </p>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">{isAr ? "إعادة حتى النجاح" : "Retake until pass"}</p>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? "يسمح بإعادة المحاولة حتى يصل لنسبة النجاح ثم يُقفل (لا يمكن إعادة الامتحان بعد النجاح)"
                    : "Allow retries until passing score, then lock (no retakes after pass)"}
                </p>
                </div>
                <Switch
                  checked={form.retakeUntilPass}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, retakeUntilPass: v }))}
                />
              </div>
              {isAdmin ? (
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "نقاط المكافأة" : "Reward Points"}</label>
                  <input
                    type="number"
                    value={form.rewardPoints}
                    onChange={(e) => setForm((f) => ({ ...f, rewardPoints: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    min={0}
                    placeholder={isAr ? "النقاط عند النجاح" : "Points on pass"}
                  />
                </div>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 col-span-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showCorrectAnswer}
                    onChange={(e) => setForm((f) => ({ ...f, showCorrectAnswer: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">{isAr ? "إظهار الإجابة الصحيحة" : "Show correct answer"}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.randomizeQuestions}
                    onChange={(e) => setForm((f) => ({ ...f, randomizeQuestions: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">{isAr ? "ترتيب عشوائي للأسئلة" : "Randomize questions"}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.randomizeOptions}
                    onChange={(e) => setForm((f) => ({ ...f, randomizeOptions: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">{isAr ? "ترتيب عشوائي للخيارات" : "Randomize options"}</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "تاريخ البداية" : "Start Date"}</label>
                  <input
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "تاريخ النهاية" : "End Date"}</label>
                  <input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "حالة الامتحان" : "Status"}</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                >
                  <option value="active">{isAr ? "نشط" : "Active"}</option>
                  <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
                  <option value="archived">{isAr ? "مؤرشف" : "Archived"}</option>
                </select>
              </div>
              {isAdmin ? (
                <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.hasCertificate}
                      onChange={(e) => setForm((f) => ({ ...f, hasCertificate: e.target.checked }))}
                      className="rounded"
                    />
                    <span className="text-sm font-medium">{isAr ? "منح شهادة عند اجتياز الامتحان" : "Grant certificate on exam pass"}</span>
                  </label>
                  {form.hasCertificate && (
                    <>
                      <div>
                        <label className="text-sm font-medium block mb-1">{isAr ? "نسبة النجاح المطلوبة للشهادة (%)" : "Passing score for certificate (%)"}</label>
                        <input
                          type="number"
                          value={form.passingScoreForCertificate ?? ""}
                          onChange={(e) => setForm((f) => ({ ...f, passingScoreForCertificate: e.target.value ? Number(e.target.value) : null }))}
                          className="w-full border rounded-xl px-3 py-2 text-sm"
                          placeholder={isAr ? "اختياري - اتركه فارغاً لاستخدام درجة النجاح العادية" : "Optional - leave empty to use exam passing score"}
                          min={0}
                          max={100}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium block mb-1">{isAr ? "قالب الشهادة" : "Certificate template"}</label>
                        <select
                          value={form.certificateTemplateId}
                          onChange={(e) => setForm((f) => ({ ...f, certificateTemplateId: e.target.value }))}
                          className="w-full border rounded-xl px-3 py-2 text-sm"
                        >
                          <option value="">{isAr ? "اختر قالب الشهادة" : "Select certificate template"}</option>
                          {templates.map((t: any) => (
                            <option key={t.id} value={t.id}>{t.nameAr || t.name || t.id}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>
              ) : null}

              {!editingExam ? (
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {isAr ? "إضافة الأسئلة" : "Add questions"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setQuestionSource("bank")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        questionSource === "bank"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-[#E2E8F0] text-[#64748B]"
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      {isAr ? "من بنك الأسئلة" : "From question bank"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionSource("manual")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        questionSource === "manual"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-[#E2E8F0] text-[#64748B]"
                      }`}
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      {isAr ? "إضافة يدوياً" : "Add manually"}
                    </button>
                  </div>

                  {questionSource === "bank" ? (
                    <QuestionBankNestedFolderPicker
                      folders={bankFolders as Array<{ id: string; name: string; parentId?: string | null; order?: number | null; _count?: { items?: number } }>}
                      items={bankItems as Array<{ id: string; question: string; questionAr?: string | null; folderId?: string | null; order?: number | null }>}
                      selectedIds={selectedBankIds}
                      onToggle={toggleBank}
                      onBulkSelect={bulkSelectBank}
                      isAr={isAr}
                      maxHeight="max-h-[40vh]"
                      emptyMessage={isAr ? "لا توجد أسئلة في البنك" : "No questions in bank"}
                    />
                  ) : (
                    <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/40 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            {isAr ? "التصنيف" : "Category"} *
                          </label>
                          <select
                            value={manualCategory}
                            onChange={(e) => setManualCategory(e.target.value)}
                            className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                          >
                            <option value="">{isAr ? "اختر المجلد…" : "Select folder…"}</option>
                            {QUESTION_BANK_CATEGORIES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            {isAr ? "المستوى" : "Difficulty"}
                          </label>
                          <div className="flex gap-2">
                            {QUESTION_BANK_DIFFICULTIES.map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => setManualDifficulty(d)}
                                className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                                  manualDifficulty === d
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-[#E2E8F0]"
                                }`}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <MathapexManualQuestionFields
                        value={manualQuestion}
                        onChange={setManualQuestion}
                        isAr={isAr}
                        uploadScope={uploadScope}
                      />
                      <AnswerExplanationFields
                        value={manualAnswerExplanation}
                        onChange={setManualAnswerExplanation}
                        isAr={isAr}
                        uploadScope={uploadScope}
                      />
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={closeCreateModal} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              {editingExam ? (
                <Button onClick={handleUpdateExam} disabled={saving} className="rounded-xl bg-primary">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ التغييرات" : "Save"}
                </Button>
              ) : (
                <Button onClick={handleCreate} disabled={saving} className="rounded-xl bg-primary">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "إنشاء" : "Create"}
                </Button>
              )}
            </div>
        </DialogContent>
      </Dialog>

      {assignExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold">{isAr ? "تعيين طلاب للامتحان" : "Assign Students to Exam"}</h3>
                <p className="text-sm text-[#64748B] mt-1">{assignExam.titleAr || assignExam.title}</p>
              </div>
              <button onClick={() => setAssignExam(null)} className="p-1 rounded-lg hover:bg-[#F1F5F9]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {assignLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                <label className="flex items-start gap-2 cursor-pointer rounded-xl border border-[#E2E8F0] p-3">
                  <input
                    type="checkbox"
                    checked={assignedOnly}
                    onChange={(e) => setAssignedOnly(e.target.checked)}
                    className="mt-1 rounded"
                  />
                  <span>
                    <span className="text-sm font-medium block">{isAr ? "لطلاب محددين فقط" : "Assigned students only"}</span>
                    <span className="text-xs text-[#64748B]">
                      {isAr
                        ? "عند التفعيل، الامتحان يظهر فقط للطلاب المحددين وليس لكل المسجلين في الدورة"
                        : "When enabled, only selected students see this exam, not all enrolled students"}
                    </span>
                  </span>
                </label>

                <div>
                  <label className="text-sm font-medium block mb-2">{isAr ? "اختر الطلاب" : "Select students"}</label>
                  <CourseStudentPicker
                    courseId={assignExam.courseId}
                    selectedStudentIds={selectedStudentIds}
                    onChange={setSelectedStudentIds}
                    isAr={isAr}
                    disabled={assignLoading}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setAssignExam(null)} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSaveAssignments} disabled={assignSaving || assignLoading} className="rounded-xl bg-primary">
                {assignSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ التعيين" : "Save assignments"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
