"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Plus, FileText, BookOpen, Calendar, Award, X, Edit, Trash2, Loader2, ClipboardList } from "lucide-react"
import Link from "next/link"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { extractApiResourceId } from "@/lib/utils"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import {
  CourseAssignmentForm,
  getEmptyCourseAssignmentForm,
  assignmentToForm,
  courseAssignmentFormToPayload,
  getAssignmentManualQuestionBody,
  type CourseAssignmentFormData,
} from "@/components/assignments/course-assignment-form"
import type { QuestionBankFolderItem } from "@/lib/answer-explanation"

async function uploadInstructorAnswerFile(file: File): Promise<string> {
  const data = await api.uploadMessageAttachment(file)
  if (!data?.url) throw new Error("upload failed")
  return data.url
}

export default function InstructorAssignmentsPage() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<CourseAssignmentFormData>(() => getEmptyCourseAssignmentForm())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const { data: assignmentsRes, refetch } = useApi(() => api.getInstructorAssignments())
  const { data: coursesRes } = useApi(() => api.getInstructorCourses())
  const { data: bankRes } = useApi(() => api.getInstructorQuestionBank(), { immediate: showForm })
  const questionBankItems = (
    Array.isArray(bankRes) ? bankRes : (bankRes as { data?: unknown[] })?.data ?? []
  ) as QuestionBankFolderItem[]

  const list = (() => {
    const r = assignmentsRes as { data?: unknown[] } | unknown[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })() as Array<Record<string, unknown>>

  const courses = (() => {
    const r = coursesRes as { data?: unknown[] } | unknown[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })() as Array<{ id: string; title?: string; titleAr?: string }>

  const resetForm = () => {
    setForm(getEmptyCourseAssignmentForm())
    setEditingId(null)
    setShowForm(false)
  }

  const handleSave = async () => {
    if (!form.title.trim() || !form.courseId) {
      showToast(isAr ? "أدخل العنوان والدورة" : "Enter title and course", "error")
      return
    }
    if (form.kind === "exam" && !form.closesAt.trim()) {
      showToast(
        isAr ? "حدد موعد التسليم لواجب الامتحان" : "Set a deadline for exam homework",
        "error",
      )
      return
    }
    if (form.kind === "pdf" && !form.answerFileUrl.trim() && !editingId) {
      showToast(isAr ? "ارفع ملف الإجابة للواجب PDF" : "Upload answer file for PDF assignment", "error")
      return
    }

    const isExam = form.kind === "exam"
    const manualBody =
      !editingId && isExam && form.questionSource === "manual"
        ? getAssignmentManualQuestionBody(form)
        : null

    if (!editingId && isExam && form.questionSource === "manual" && !manualBody) {
      showToast(
        isAr ? "أكمل السؤال اليدوي وحدد الإجابة الصحيحة" : "Complete the manual question and mark the correct answer",
        "error",
      )
      return
    }

    if (!editingId && isExam && form.questionSource === "existing" && !form.sourceTestId) {
      showToast(isAr ? "اختر امتحاناً لنسخ أسئلته" : "Pick an exam to copy questions from", "error")
      return
    }

    setSaving(true)
    try {
      const payload = courseAssignmentFormToPayload(form)
      const res = editingId
        ? await api.updateInstructorAssignment(editingId, payload)
        : await api.createInstructorAssignment(payload)
      if (res.success) {
        const createdId = extractApiResourceId(res)
        let manualAdded = false
        if (!editingId && createdId && manualBody) {
          const qRes = await api.addInstructorAssignmentQuestion(createdId, manualBody)
          manualAdded = !!qRes.success
          if (!qRes.success) {
            showToast(
              isAr
                ? "تم إنشاء الاختبار لكن فشل إضافة السؤال"
                : "Exam created but adding the question failed",
              "error",
            )
          }
        }
        showToast(
          isAr
            ? editingId
              ? "تم التحديث"
              : isExam
                ? manualAdded
                  ? "تم إنشاء الاختبار مع السؤال"
                  : "تم إنشاء الاختبار — أضف الأسئلة الآن"
                : "تم إنشاء الواجب"
            : editingId
              ? "Updated"
              : isExam
                ? manualAdded
                  ? "Exam created with question"
                  : "Exam created — add questions now"
                : "Assignment created",
        )
        resetForm()
        refetch()
        if (!editingId && isExam && createdId) {
          router.push(`/instructor-dashboard/assignments/${createdId}`)
        } else if (!editingId && isExam && !createdId) {
          showToast(
            isAr
              ? "تم الإنشاء — افتح الواجب من القائمة لإضافة الأسئلة"
              : "Created — open the assignment from the list to add questions",
          )
        }
      } else {
        showToast(res.message || (isAr ? "فشل" : "Failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error")
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (a: Record<string, unknown>) => {
    setEditingId(String(a.id))
    setForm(assignmentToForm(a as Parameters<typeof assignmentToForm>[0]))
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا الواجب؟" : "Delete this assignment?")) return
    setDeletingId(id)
    try {
      const res = await api.deleteInstructorAssignment(id)
      if (res.success) {
        showToast(isAr ? "تم الحذف" : "Deleted", "success")
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الواجبات" : "Assignments"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{isAr ? "إنشاء وإدارة واجبات الدورات" : "Create and manage course assignments"}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/instructor-dashboard/lesson-homework">
            <Button variant="outline" className="rounded-xl gap-2">
              <ClipboardList className="w-4 h-4" /> {isAr ? "حلول واجبات الدروس" : "Lesson homework"}
            </Button>
          </Link>
          <Button onClick={() => (showForm ? resetForm() : setShowForm(true))} className="bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl gap-2">
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? (isAr ? "إلغاء" : "Cancel") : (isAr ? "واجب جديد" : "New Assignment")}
          </Button>
        </div>
      </motion.div>

      {showForm && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-4">
          <h3 className="font-semibold text-[#0F172A]">{isAr ? (editingId ? "تعديل الواجب" : "واجب جديد") : editingId ? "Edit Assignment" : "New Assignment"}</h3>
          <CourseAssignmentForm
            value={form}
            onChange={setForm}
            courses={courses}
            isAr={isAr}
            accentClass="border-[#8B5CF6] bg-[#8B5CF6]/10 text-[#8B5CF6]"
            onUploadAnswerFile={uploadInstructorAnswerFile}
            questionBankItems={questionBankItems}
            isEditing={!!editingId}
            uploadScope="instructor"
          />
          <Button onClick={handleSave} type="button" disabled={saving} className="bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isAr ? (editingId ? "حفظ التعديلات" : "إنشاء") : editingId ? "Save changes" : "Create"}
          </Button>
        </motion.div>
      )}

      {list.length === 0 && !showForm ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <FileText className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد واجبات بعد. أنشئ واجباً جديداً." : "No assignments yet. Create a new one."}</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
          {list.map((a, i) => {
            const course = a.course as { title?: string; titleAr?: string } | undefined
            const kind = a.kind === "exam" ? (isAr ? "اختبار" : "Exam") : "PDF"
            return (
              <motion.div
                key={String(a.id)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                    <BookOpen className="w-6 h-6 text-[#8B5CF6]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#0F172A]">{isAr && a.titleAr ? String(a.titleAr) : String(a.title ?? "")}</h3>
                    <p className="text-sm text-[#64748B] mt-0.5">{isAr && course?.titleAr ? course.titleAr : course?.title ?? "—"}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-[#94A3B8] flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F1F5F9]">{kind}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {a.closesAt || a.dueDate
                          ? new Date(String(a.closesAt ?? a.dueDate)).toLocaleString(isAr ? "ar-SA" : "en-US")
                          : "—"}
                      </span>
                      <span>{Number(a.totalPoints ?? 100)} {isAr ? "درجة" : "pts"}</span>
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        {(a._count as { submissions?: number })?.submissions ?? 0} {isAr ? "تسليم" : "submissions"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => startEdit(a)} className="p-2 rounded-xl hover:bg-[#F1F5F9] text-[#64748B]" title={isAr ? "تعديل" : "Edit"}>
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(String(a.id))}
                    disabled={deletingId === a.id}
                    className="p-2 rounded-xl hover:bg-red-50 text-red-500 disabled:opacity-50"
                    title={isAr ? "حذف" : "Delete"}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link href={`/instructor-dashboard/assignments/${a.id}`}>
                    <Button variant="outline" size="sm" className="rounded-xl">
                      {isAr ? "عرض" : "View"}
                    </Button>
                  </Link>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
