"use client"

import { useEffect, useMemo, useState } from "react"
import { ClipboardList, Link2, Plus, Loader2 } from "lucide-react"
import {
  CourseAssignmentForm,
  getEmptyCourseAssignmentForm,
  assignmentToForm,
  courseAssignmentFormToPayload,
  type CourseAssignmentFormData,
} from "@/components/assignments/course-assignment-form"
import { useApi, api } from "@/hooks/use-api"
import type { QuestionBankFolderItem } from "@/lib/answer-explanation"
import {
  collectLinkedAssignmentIds,
  parseAssignmentLessonContent,
  serializeAssignmentLessonContent,
  type CourseAssignmentOption,
} from "@/lib/assignment-lesson"
import { extractApiResourceId } from "@/lib/utils"

type Mode = "create" | "link"

type Props = {
  courseId: string
  lessonTitle: string
  lessonContent?: string
  lessonId: string
  sections: Array<{ lessons: Array<{ id: string; type: string; content?: string }> }>
  isAr: boolean
  role: "admin" | "instructor"
  onUploadAnswerFile: (file: File) => Promise<string>
  onChange: (next: { title?: string; content: string }) => void
  accentClass?: string
}

function normalizeAssignments(data: unknown): CourseAssignmentOption[] {
  const list = Array.isArray(data)
    ? data
    : Array.isArray((data as { data?: unknown[] })?.data)
      ? ((data as { data: unknown[] }).data)
      : []
  return list
    .map((row) => {
      const r = row as Record<string, unknown>
      const course = r.course as { id?: string } | undefined
      return {
        id: String(r.id ?? ""),
        title: String(r.title ?? ""),
        titleAr: (r.titleAr as string | null | undefined) ?? null,
        kind: (r.kind as string | null | undefined) ?? null,
        courseId: String(r.courseId ?? course?.id ?? ""),
        totalPoints: Number(r.totalPoints ?? 100) || 100,
        opensAt: (r.opensAt as string | null | undefined) ?? null,
        closesAt: (r.closesAt as string | null | undefined) ?? null,
        dueDate: (r.dueDate as string | null | undefined) ?? null,
        answerFileUrl: (r.answerFileUrl as string | null | undefined) ?? null,
        description: (r.description as string | null | undefined) ?? null,
      }
    })
    .filter((a) => a.id)
}

export function AssignmentLessonEditor({
  courseId,
  lessonTitle,
  lessonContent,
  lessonId,
  sections,
  isAr,
  role,
  onUploadAnswerFile,
  onChange,
  accentClass = "border-primary bg-primary/5 text-primary",
}: Props) {
  const existingPointer = parseAssignmentLessonContent(lessonContent)
  const [mode, setMode] = useState<Mode>(existingPointer ? "link" : "create")
  const [form, setForm] = useState<CourseAssignmentFormData>(() => ({
    ...getEmptyCourseAssignmentForm(),
    courseId,
    title: lessonTitle || "",
  }))
  const [selectedId, setSelectedId] = useState(existingPointer?.courseAssignmentId ?? "")
  const [savingMeta, setSavingMeta] = useState(false)
  const [linkedAssignmentId, setLinkedAssignmentId] = useState(existingPointer?.courseAssignmentId ?? "")

  const { data: bankRes } = useApi(
    () => (role === "admin" ? api.getAdminQuestionBank() : api.getInstructorQuestionBank()),
    { immediate: true },
  )
  const questionBankItems = (
    Array.isArray(bankRes) ? bankRes : (bankRes as { data?: unknown[] })?.data ?? []
  ) as QuestionBankFolderItem[]

  const { data: assignmentsRes, loading: loadingAssignments, refetch } = useApi(
    () =>
      role === "admin"
        ? api.getAdminAssignments({ courseId, type: "instructor", limit: 200 })
        : api.getInstructorAssignments({ courseId, limit: 200 }),
    { immediate: !!courseId, deps: [courseId, role] },
  )

  const assignments = useMemo(() => {
    const all = normalizeAssignments(assignmentsRes)
    return all.filter((a) => !a.courseId || a.courseId === courseId)
  }, [assignmentsRes, courseId])

  const linkedElsewhere = useMemo(
    () => collectLinkedAssignmentIds(sections, lessonId),
    [sections, lessonId],
  )

  const linkableAssignments = useMemo(
    () =>
      assignments.filter(
        (a) => a.id === selectedId || a.id === linkedAssignmentId || !linkedElsewhere.has(a.id),
      ),
    [assignments, selectedId, linkedAssignmentId, linkedElsewhere],
  )

  useEffect(() => {
    if (!existingPointer?.courseAssignmentId) return
    const match = assignments.find((a) => a.id === existingPointer.courseAssignmentId)
    if (!match) return
    setSelectedId(match.id)
    setLinkedAssignmentId(match.id)
    setMode("link")
    setForm(assignmentToForm({ ...match, courseId }))
  }, [assignments, existingPointer?.courseAssignmentId, courseId])

  useEffect(() => {
    if (mode !== "create") return
    if (!lessonTitle.trim()) return
    setForm((prev) => (prev.title.trim() ? prev : { ...prev, title: lessonTitle, courseId }))
  }, [lessonTitle, courseId, mode])

  const applyLink = (assignmentId: string) => {
    setSelectedId(assignmentId)
    setLinkedAssignmentId(assignmentId)
    const match = assignments.find((a) => a.id === assignmentId)
    const content = serializeAssignmentLessonContent(assignmentId)
    onChange({
      content,
      title: match ? (isAr && match.titleAr ? match.titleAr : match.title) : undefined,
    })
    if (match) setForm(assignmentToForm({ ...match, courseId }))
  }

  const persistAssignment = async (): Promise<string | null> => {
    if (!form.title.trim()) return null
    if (form.kind === "pdf" && !form.answerFileUrl.trim() && !linkedAssignmentId) {
      return null
    }
    setSavingMeta(true)
    try {
      const payload = {
        ...courseAssignmentFormToPayload({ ...form, courseId }),
        courseId,
      }
      const res = linkedAssignmentId
        ? role === "admin"
          ? await api.updateAdminCourseAssignment(linkedAssignmentId, payload)
          : await api.updateInstructorAssignment(linkedAssignmentId, payload)
        : role === "admin"
          ? await api.createAdminCourseAssignment(payload)
          : await api.createInstructorAssignment(payload)

      if (!res.success) return null
      const id = linkedAssignmentId || extractApiResourceId(res)
      if (!id) return null

      // Attach bank questions for newly created exams when selected at create time
      if (
        !linkedAssignmentId &&
        form.kind === "exam" &&
        form.questionSource === "bank" &&
        form.questionBankItemIds.length > 0
      ) {
        // already sent via create payload when backend supports questionBankItemIds
      }

      setLinkedAssignmentId(id)
      const content = serializeAssignmentLessonContent(id)
      onChange({ content, title: form.title.trim() })
      await refetch()
      return id
    } finally {
      setSavingMeta(false)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("create")}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            mode === "create"
              ? "border-violet-500 bg-violet-50 text-violet-700"
              : "border-slate-200 text-slate-500 hover:border-violet-300 hover:bg-violet-50"
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          {isAr ? "إنشاء واجب جديد" : "Create new"}
        </button>
        <button
          type="button"
          onClick={() => setMode("link")}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            mode === "link"
              ? "border-violet-500 bg-violet-50 text-violet-700"
              : "border-slate-200 text-slate-500 hover:border-violet-300 hover:bg-violet-50"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          {isAr ? "ربط واجب موجود" : "Link existing"}
        </button>
      </div>

      {mode === "link" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <ClipboardList className="h-4 w-4 text-violet-600" />
            {isAr ? "اختر واجباً من نفس الدورة" : "Pick an assignment from this course"}
          </div>
          {loadingAssignments ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : linkableAssignments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-4 text-center text-sm text-slate-500">
              {isAr
                ? "لا توجد واجبات متاحة في هذه الدورة — أنشئ واجباً جديداً"
                : "No available assignments in this course — create a new one"}
            </p>
          ) : (
            <select
              value={selectedId}
              onChange={(e) => applyLink(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm h-11"
            >
              <option value="">{isAr ? "اختر الواجب" : "Select assignment"}</option>
              {linkableAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {(isAr && a.titleAr ? a.titleAr : a.title) || a.id}
                  {a.kind === "exam" ? (isAr ? " (اختبار)" : " (Exam)") : " (PDF)"}
                </option>
              ))}
            </select>
          )}
          {linkedAssignmentId ? (
            <p className="text-xs text-emerald-600">
              {isAr ? "تم ربط الواجب بهذا الدرس" : "Assignment linked to this lesson"}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          <CourseAssignmentForm
            value={{ ...form, courseId }}
            onChange={(next) => {
              setForm({ ...next, courseId })
              if (next.title.trim()) onChange({ title: next.title.trim(), content: lessonContent || "" })
            }}
            courses={[{ id: courseId, title: isAr ? "الدورة الحالية" : "Current course" }]}
            isAr={isAr}
            showCoursePicker={false}
            accentClass={accentClass}
            onUploadAnswerFile={onUploadAnswerFile}
            questionBankItems={questionBankItems}
            isEditing={!!linkedAssignmentId}
          />
          <button
            type="button"
            disabled={savingMeta || !form.title.trim()}
            onClick={() => void persistAssignment()}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {savingMeta ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
            {linkedAssignmentId
              ? isAr
                ? "تحديث الواجب وربطه"
                : "Update & link assignment"
              : isAr
                ? "إنشاء الواجب وربطه"
                : "Create & link assignment"}
          </button>
          {linkedAssignmentId ? (
            <p className="text-xs text-emerald-600">
              {isAr ? "الواجب مربوط بهذا الدرس" : "Assignment is linked to this lesson"}
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              {isAr
                ? "أنشئ الواجب أولاً ثم احفظ الدرس — سيظهر للطلاب في مسار الدورة"
                : "Create the assignment first, then save the lesson — students will see it in the course path"}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
