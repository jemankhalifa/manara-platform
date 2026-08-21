"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { FileText, BookOpen, GraduationCap, Calendar, Award, UserPlus, Loader2, X, Star, Plus, Edit, Trash2, Users, ClipboardList } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CourseStudentPicker } from "@/components/admin/course-student-picker"
import {
  CourseAssignmentForm,
  getEmptyCourseAssignmentForm,
  assignmentToForm,
  courseAssignmentFormToPayload,
  getAssignmentManualQuestionBody,
  type CourseAssignmentFormData,
} from "@/components/assignments/course-assignment-form"
import { extractUploadUrl } from "@/lib/upload-platform-file"
import { extractApiResourceId } from "@/lib/utils"
import type { QuestionBankFolderItem } from "@/lib/answer-explanation"

type AssignmentItem = {
  id: string
  type: "teacher" | "instructor"
  courseId?: string
  kind?: "assignment" | "exam"
  difficulty?: "easy" | "medium" | "hard" | null
  title: string
  titleAr?: string
  description?: string | null
  context?: string
  contextAr?: string
  creator?: string
  dueDate?: string
  opensAt?: string
  closesAt?: string
  duration?: number | null
  passingScore?: number | null
  totalPoints?: number
  rewardPoints?: number
  answerFileUrl?: string | null
  status?: string
  assignedOnly?: boolean
  assignedCount?: number
  submissionsCount?: number
}

async function uploadAdminAnswerFile(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await api.uploadAdminFile(fd)
  const url = extractUploadUrl(res)
  if (!res.success || !url) throw new Error("upload failed")
  return url
}

export default function AdminAssignmentsPage() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [typeFilter, setTypeFilter] = useState("all")
  const [assignItem, setAssignItem] = useState<AssignmentItem | null>(null)
  const [assignLoading, setAssignLoading] = useState(false)
  const [assignSaving, setAssignSaving] = useState(false)
  const [assignedOnly, setAssignedOnly] = useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [rewardPoints, setRewardPoints] = useState(0)
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [createSaving, setCreateSaving] = useState(false)
  const [createForm, setCreateForm] = useState<CourseAssignmentFormData>(() => getEmptyCourseAssignmentForm())

  const { data: coursesData } = useApi(() => api.getAdminCourses())
  const courses = (Array.isArray(coursesData) ? coursesData : (coursesData as { data?: unknown[] })?.data ?? []) as Array<{ id: string; title?: string; titleAr?: string }>

  const { data: res, loading, refetch } = useApi(() =>
    api.getAdminAssignments({ type: typeFilter !== "all" ? typeFilter : undefined, limit: 100 })
  )

  const { data: bankRes } = useApi(() => api.getAdminQuestionBank(), { immediate: showCreate })
  const questionBankItems = (
    Array.isArray(bankRes) ? bankRes : (bankRes as { data?: unknown[] })?.data ?? []
  ) as QuestionBankFolderItem[]

  const paginated = res as { data?: AssignmentItem[]; pagination?: { total?: number } } | undefined
  const list = Array.isArray(res) ? (res as AssignmentItem[]) : (paginated?.data ?? [])

  const openAssignModal = async (item: AssignmentItem) => {
    if (item.type !== "instructor" || !item.courseId) return
    setAssignItem(item)
    setRewardPoints(item.rewardPoints ?? 0)
    setAssignLoading(true)
    try {
      const assignmentsRes = await api.getAdminCourseAssignmentAssignees(item.id)
      const payload =
        (assignmentsRes as { data?: { assignedOnly?: boolean; assignees?: Array<{ studentId: string }> } })?.data ??
        assignmentsRes
      const data = payload as { assignedOnly?: boolean; assignees?: Array<{ studentId: string }> }
      setAssignedOnly(data.assignedOnly ?? false)
      setSelectedStudentIds((data.assignees ?? []).map((a) => a.studentId))
    } catch {
      showToast(isAr ? "فشل تحميل التعيينات" : "Failed to load assignments", "error")
      setAssignItem(null)
    } finally {
      setAssignLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!createForm.title.trim() || !createForm.courseId) {
      showToast(isAr ? "العنوان والدورة مطلوبان" : "Title and course required", "error")
      return
    }

    const isExam = createForm.kind === "exam"
    if (isExam && !createForm.closesAt.trim()) {
      showToast(
        isAr ? "حدد موعد التسليم لواجب الامتحان" : "Set a deadline for exam homework",
        "error",
      )
      return
    }
    const manualBody =
      !editingId && isExam && createForm.questionSource === "manual"
        ? getAssignmentManualQuestionBody(createForm)
        : null

    if (!editingId && isExam && createForm.questionSource === "manual" && !manualBody) {
      showToast(
        isAr ? "أكمل السؤال اليدوي وحدد الإجابة الصحيحة" : "Complete the manual question and mark the correct answer",
        "error",
      )
      return
    }

    if (!editingId && isExam && createForm.questionSource === "existing" && !createForm.sourceTestId) {
      showToast(isAr ? "اختر امتحاناً لنسخ أسئلته" : "Pick an exam to copy questions from", "error")
      return
    }

    setCreateSaving(true)
    try {
      const payload = courseAssignmentFormToPayload(createForm)
      const res = editingId
        ? await api.updateAdminCourseAssignment(editingId, payload)
        : await api.request("/admin/assignments/course", { method: "POST", body: payload })
      if (res.success) {
        const createdId = extractApiResourceId(res)
        let manualAdded = false
        if (!editingId && createdId && manualBody) {
          const qRes = await api.addAdminCourseAssignmentQuestion(createdId, manualBody)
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
                : "تم الإنشاء"
            : editingId
              ? "Updated"
              : isExam
                ? manualAdded
                  ? "Exam created with question"
                  : "Exam created — add questions now"
                : "Created",
          "success",
        )
        setShowCreate(false)
        setEditingId(null)
        setCreateForm(getEmptyCourseAssignmentForm())
        refetch()
        if (!editingId && isExam && createdId) {
          router.push(`/admin/assignments/${createdId}?type=instructor`)
        } else if (!editingId && isExam && !createdId) {
          showToast(
            isAr
              ? "تم الإنشاء — افتح الواجب من القائمة لإضافة الأسئلة"
              : "Created — open the assignment from the list to add questions",
            "success",
          )
        }
      } else {
        showToast(
          res.message ||
            (isAr
              ? isExam
                ? "تعذر إنشاء الاختبار — تأكد أن للدورة مدرس معيّن"
                : "فشل"
              : isExam
                ? "Could not create exam — ensure the course has an assigned instructor"
                : "Failed"),
          "error",
        )
      }
    } catch {
      showToast(isAr ? "فشل" : "Failed", "error")
    } finally {
      setCreateSaving(false)
    }
  }

  const startEdit = (item: AssignmentItem) => {
    if (item.type !== "instructor" || !item.courseId) return
    setEditingId(item.id)
    setCreateForm(assignmentToForm(item))
    setShowCreate(true)
  }

  const handleDelete = async (item: AssignmentItem) => {
    if (item.type !== "instructor") return
    if (!confirm(isAr ? "حذف هذا الواجب؟" : "Delete this assignment?")) return
    setDeletingId(item.id)
    try {
      const res = await api.deleteAdminCourseAssignment(item.id)
      if (res.success) {
        showToast(isAr ? "تم الحذف" : "Deleted", "success")
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const closeCreateModal = () => {
    setShowCreate(false)
    setEditingId(null)
    setCreateForm(getEmptyCourseAssignmentForm())
  }

  const handleSaveAssignments = async () => {
    if (!assignItem) return
    if (assignedOnly && selectedStudentIds.length === 0) {
      showToast(isAr ? "اختر طالباً واحداً على الأقل" : "Select at least one student", "error")
      return
    }
    setAssignSaving(true)
    try {
      await api.setAdminCourseAssignmentAssignees(assignItem.id, {
        studentIds: selectedStudentIds,
        assignedOnly,
      })
      await api.setAdminCourseAssignmentRewardPoints(assignItem.id, rewardPoints)
      showToast(isAr ? "تم حفظ التعيين" : "Assignments saved", "success")
      setAssignItem(null)
      refetch()
    } catch {
      showToast(isAr ? "فشل الحفظ" : "Save failed", "error")
    } finally {
      setAssignSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الواجبات" : "Assignments"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{isAr ? "عرض جميع الواجبات في النظام" : "View all assignments in the system"}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/admin/lesson-homework">
            <Button variant="outline" className="rounded-xl gap-2">
              <ClipboardList className="w-4 h-4" /> {isAr ? "حلول واجبات الدروس" : "Lesson homework"}
            </Button>
          </Link>
          <Button onClick={() => { setEditingId(null); setCreateForm(getEmptyCourseAssignmentForm()); setShowCreate(true) }} className="rounded-xl gap-2">
            <Plus className="w-4 h-4" /> {isAr ? "إنشاء واجب / اختبار" : "Create Assignment / Exam"}
          </Button>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm"
          >
            <option value="all">{isAr ? "الكل" : "All"}</option>
            <option value="teacher">{isAr ? "معلمين" : "Teachers"}</option>
            <option value="instructor">{isAr ? "مدربين" : "Instructors"}</option>
          </select>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : list.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <FileText className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد واجبات بعد" : "No assignments yet"}</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
          {list.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${a.type === "instructor" ? "bg-[#8B5CF6]/10" : "bg-[#059669]/10"}`}>
                  {a.type === "instructor" ? <BookOpen className="w-6 h-6 text-[#8B5CF6]" /> : <GraduationCap className="w-6 h-6 text-[#059669]" />}
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{isAr && a.titleAr ? a.titleAr : a.title}</h3>
                  <p className="text-sm text-[#64748B] mt-0.5">{isAr && a.contextAr ? a.contextAr : a.context}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-[#94A3B8] flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {a.dueDate ? new Date(a.dueDate).toLocaleDateString(isAr ? "ar-SA" : "en-US") : "—"}
                    </span>
                    <span>{a.creator}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#F1F5F9]">
                      {a.type === "instructor" ? (isAr ? "دورة" : "Course") : (isAr ? "صف" : "Class")}
                    </span>
                    {a.type === "instructor" && a.kind === "exam" && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-medium">
                        {isAr ? "اختبار" : "Exam"}
                      </span>
                    )}
                    {a.type === "instructor" && (
                      <span className={`px-2 py-0.5 rounded-lg ${a.assignedOnly ? "bg-amber-100 text-amber-800" : "bg-[#F1F5F9] text-[#64748B]"}`}>
                        {a.assignedOnly
                          ? isAr
                            ? `${a.assignedCount ?? 0} طالب`
                            : `${a.assignedCount ?? 0} students`
                          : isAr
                            ? "كل المسجلين"
                            : "All enrolled"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 text-sm">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span>{a.rewardPoints ?? 0} {isAr ? "نقطة" : "pts"}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <Award className="w-4 h-4 text-[#F59E0B]" />
                  <span>{a.submissionsCount} {isAr ? "تسليم" : "submissions"}</span>
                </div>
                <Link href={`/admin/assignments/${a.id}?type=${a.type}`}>
                  <Button variant="outline" size="sm" className="rounded-xl gap-1.5 h-9">
                    <Users className="w-4 h-4" />
                    {isAr ? "التسليمات" : "Submissions"}
                  </Button>
                </Link>
                {a.type === "instructor" && a.courseId && (
                  <>
                    <button
                      onClick={() => startEdit(a)}
                      className="p-2 rounded-xl hover:bg-[#F1F5F9] text-[#64748B]"
                      title={isAr ? "تعديل" : "Edit"}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(a)}
                      disabled={deletingId === a.id}
                      className="p-2 rounded-xl hover:bg-red-50 text-red-600 disabled:opacity-50"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      {deletingId === a.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => openAssignModal(a)}
                      className="p-2 rounded-xl hover:bg-amber-50 text-amber-700"
                      title={isAr ? "تعيين طلاب" : "Assign students"}
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>
                  </>
                )}
                <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#059669]/10 text-[#059669]">{a.status}</span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {assignItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold">{isAr ? "تعيين طلاب للواجب" : "Assign Students to Assignment"}</h3>
                <p className="text-sm text-[#64748B] mt-1">{assignItem.titleAr || assignItem.title}</p>
              </div>
              <button onClick={() => setAssignItem(null)} className="p-1 rounded-lg hover:bg-[#F1F5F9]">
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
                        ? "عند التفعيل، الواجب يظهر فقط للطلاب المحددين وليس لكل المسجلين في الدورة"
                        : "When enabled, only selected students see this assignment"}
                    </span>
                  </span>
                </label>

                <div>
                  <label className="text-sm font-medium block mb-2">{isAr ? "نقاط المكافأة" : "Reward Points"}</label>
                  <input
                    type="number"
                    min={0}
                    value={rewardPoints}
                    onChange={(e) => setRewardPoints(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm"
                    placeholder={isAr ? "النقاط عند التسليم" : "Points on submit"}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium block mb-2">{isAr ? "اختر الطلاب" : "Select students"}</label>
                  <CourseStudentPicker
                    courseId={assignItem.courseId ?? ""}
                    selectedStudentIds={selectedStudentIds}
                    onChange={setSelectedStudentIds}
                    isAr={isAr}
                    disabled={assignLoading}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setAssignItem(null)} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSaveAssignments} disabled={assignSaving || assignLoading} className="rounded-xl bg-primary">
                {assignSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حفظ التعيين" : "Save assignments"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`bg-white rounded-2xl shadow-xl w-full max-h-[90vh] overflow-y-auto p-6 ${createForm.questionSource === "manual" && createForm.kind === "exam" && !editingId ? "max-w-3xl" : "max-w-xl"}`}>
            <h3 className="text-lg font-bold mb-4">{isAr ? (editingId ? "تعديل الواجب" : "واجب جديد") : (editingId ? "Edit Assignment" : "New Assignment")}</h3>
            <CourseAssignmentForm
              value={createForm}
              onChange={setCreateForm}
              courses={courses}
              isAr={isAr}
              onUploadAnswerFile={uploadAdminAnswerFile}
              questionBankItems={questionBankItems}
              isEditing={!!editingId}
              uploadScope="admin"
            />
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={closeCreateModal} type="button" className="rounded-xl">{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleCreate} type="button" disabled={createSaving} className="rounded-xl bg-primary">
                {createSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? (editingId ? "حفظ التعديلات" : "إنشاء") : (editingId ? "Save changes" : "Create")}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
