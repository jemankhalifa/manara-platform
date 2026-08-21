"use client"

import { useMemo, useRef, useState } from "react"
import Image from "next/image"
import { FileText, ClipboardCheck, Upload, Loader2, X, ImageIcon, BookOpen, PenLine, ClipboardList } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { normalizeUploadUrl, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { QuestionBankNestedFolderPicker } from "@/components/admin/question-bank-nested-folder-picker"
import {
  MathapexTestPickerModal,
  type MathApexTestListItem,
} from "@/components/admin/mathapex-test-picker-modal"
import { useApi, api } from "@/hooks/use-api"
import {
  QUESTION_BANK_DIFFICULTIES,
  serializeAnswerExplanation,
  type AnswerExplanation,
  type QuestionBankFolderItem,
} from "@/lib/answer-explanation"
import {
  MathapexManualQuestionFields,
  emptyManualQuestion,
  serializeManualQuestion,
  type ManualQuestionDraft,
} from "@/components/admin/mathapex-manual-question-fields"
import { AnswerExplanationFields } from "@/components/admin/answer-explanation-fields"
import type { PlatformUploadScope } from "@/lib/upload-platform-file"
import { isMathapexTenantHost } from "@/lib/mathapex"

export type AssignmentKindUi = "exam" | "pdf"
export type AssignmentQuestionSource = "bank" | "manual" | "existing"

export type CourseAssignmentFormData = {
  title: string
  courseId: string
  kind: AssignmentKindUi
  opensAt: string
  closesAt: string
  totalPoints: number
  rewardPoints: number
  maxAttempts: number
  answerFileUrl: string
  description: string
  questionBankItemIds: string[]
  questionSource: AssignmentQuestionSource
  sourceTestId: string
  sourceTestLabel: string
  manualQuestion: ManualQuestionDraft
  manualDifficulty: string
  manualAnswerExplanation: AnswerExplanation | null
  randomizeQuestions: boolean
  randomizeOptions: boolean
}

export const emptyCourseAssignmentForm: CourseAssignmentFormData = {
  title: "",
  courseId: "",
  kind: "pdf",
  opensAt: "",
  closesAt: "",
  totalPoints: 100,
  rewardPoints: 0,
  maxAttempts: 1,
  answerFileUrl: "",
  description: "",
  questionBankItemIds: [],
  questionSource: "bank",
  sourceTestId: "",
  sourceTestLabel: "",
  manualQuestion: emptyManualQuestion(),
  manualDifficulty: "medium",
  manualAnswerExplanation: null,
  randomizeQuestions: false,
  randomizeOptions: false,
}

/** MathApex defaults new homework to exam type. */
export function getEmptyCourseAssignmentForm(): CourseAssignmentFormData {
  const mathapex =
    typeof window !== "undefined" && isMathapexTenantHost(window.location.hostname)
  return {
    ...emptyCourseAssignmentForm,
    kind: mathapex ? "exam" : "pdf",
  }
}

export function toDatetimeLocal(iso?: string | null) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function assignmentToForm(a: {
  title?: string
  courseId?: string
  course?: { id?: string }
  kind?: string
  opensAt?: string | null
  closesAt?: string | null
  dueDate?: string | null
  totalPoints?: number
  rewardPoints?: number | null
  maxAttempts?: number | null
  answerFileUrl?: string | null
  description?: string | null
  randomizeQuestions?: boolean
  randomizeOptions?: boolean
}): CourseAssignmentFormData {
  return {
    ...emptyCourseAssignmentForm,
    title: a.title ?? "",
    courseId: a.courseId ?? a.course?.id ?? "",
    kind: a.kind === "exam" ? "exam" : "pdf",
    opensAt: toDatetimeLocal(a.opensAt),
    closesAt: toDatetimeLocal(a.closesAt ?? a.dueDate),
    totalPoints: Number(a.totalPoints ?? 100) || 100,
    rewardPoints: Math.max(0, Math.floor(Number(a.rewardPoints ?? 0) || 0)),
    maxAttempts: a.maxAttempts != null && Number.isFinite(Number(a.maxAttempts))
      ? Math.max(0, Math.floor(Number(a.maxAttempts)))
      : 1,
    answerFileUrl: a.answerFileUrl ?? "",
    description: a.description ?? "",
    randomizeQuestions: Boolean(a.randomizeQuestions),
    randomizeOptions: Boolean(a.randomizeOptions),
    questionBankItemIds: [],
  }
}

export function courseAssignmentFormToPayload(form: CourseAssignmentFormData) {
  return {
    title: form.title.trim(),
    courseId: form.courseId,
    kind: form.kind === "exam" ? "exam" : "assignment",
    opensAt: form.opensAt || undefined,
    closesAt: form.closesAt || undefined,
    totalPoints: form.totalPoints,
    rewardPoints: Math.max(0, Math.floor(Number(form.rewardPoints) || 0)),
    maxAttempts: form.kind === "exam" ? Math.max(0, Math.floor(Number(form.maxAttempts) || 0)) : undefined,
    answerFileUrl: form.kind === "pdf" ? form.answerFileUrl.trim() || null : null,
    description: form.description.trim() || undefined,
    randomizeQuestions: form.kind === "exam" ? form.randomizeQuestions : false,
    randomizeOptions: form.kind === "exam" ? form.randomizeOptions : false,
    ...(form.kind === "exam" &&
    form.questionSource === "bank" &&
    form.questionBankItemIds.length > 0
      ? { questionBankItemIds: form.questionBankItemIds }
      : {}),
    ...(form.kind === "exam" && form.questionSource === "existing" && form.sourceTestId
      ? { sourceTestId: form.sourceTestId }
      : {}),
  }
}

/** Serialized manual question for create-then-add flow (matches MathApex test create). */
export function getAssignmentManualQuestionBody(form: CourseAssignmentFormData) {
  if (form.kind !== "exam" || form.questionSource !== "manual") return null
  const serialized = serializeManualQuestion(form.manualQuestion)
  if (!serialized) return null
  return {
    ...serialized,
    difficulty: form.manualDifficulty || "medium",
    answerExplanation: serializeAnswerExplanation(form.manualAnswerExplanation),
  }
}

type CourseOption = { id: string; title?: string; titleAr?: string }

type Props = {
  value: CourseAssignmentFormData
  onChange: (next: CourseAssignmentFormData) => void
  courses: CourseOption[]
  isAr: boolean
  showCoursePicker?: boolean
  accentClass?: string
  onUploadAnswerFile: (file: File) => Promise<string>
  questionBankItems?: QuestionBankFolderItem[]
  isEditing?: boolean
  uploadScope?: PlatformUploadScope
}

export function CourseAssignmentForm({
  value,
  onChange,
  courses,
  isAr,
  showCoursePicker = true,
  accentClass = "border-primary bg-primary/5 text-primary",
  onUploadAnswerFile,
  questionBankItems = [],
  isEditing = false,
  uploadScope = "instructor",
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [showTestPicker, setShowTestPicker] = useState(false)
  const isMathapex =
    typeof window !== "undefined" && isMathapexTenantHost(window.location.hostname)
  const selectedBankIds = new Set(value.questionBankItemIds)
  const fileUrl = normalizeUploadUrl(value.answerFileUrl)
  const filePreview = fileUrl ? toSameOriginUploadSrc(resolveImageUrl(fileUrl, "")) || fileUrl : ""
  const isImageFile =
    /\.(png|jpe?g|webp|gif)$/i.test(fileUrl) ||
    (fileUrl.includes("/uploads/") && !fileUrl.toLowerCase().endsWith(".pdf"))

  const { data: testsRes, loading: testsLoading } = useApi(
    () =>
      uploadScope === "admin"
        ? api.getAdminTests({ limit: 100 })
        : api.getInstructorTests({ limit: 100 }),
    {
      immediate: isMathapex && value.kind === "exam" && !isEditing && showTestPicker,
      deps: [uploadScope, value.kind, isEditing, showTestPicker],
    }
  )

  const { data: foldersRes } = useApi(
    () =>
      uploadScope === "admin"
        ? api.getAdminQuestionBankFolders()
        : api.getInstructorQuestionBankFolders(),
    {
      immediate: value.kind === "exam" && value.questionSource === "bank",
      deps: [uploadScope, value.kind, value.questionSource],
    }
  )

  const questionBankFolders = useMemo(() => {
    const raw = foldersRes as { data?: unknown[] } | unknown[] | null
    const list = Array.isArray(raw) ? raw : (raw?.data ?? [])
    return Array.isArray(list) ? list : []
  }, [foldersRes])

  const update = (patch: Partial<CourseAssignmentFormData>) => onChange({ ...value, ...patch })

  const toggleBankQuestion = (id: string) => {
    const next = new Set(value.questionBankItemIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update({ questionBankItemIds: [...next] })
  }

  const bulkSelectBankQuestions = (ids: string[], selected: boolean) => {
    const next = new Set(value.questionBankItemIds)
    for (const id of ids) {
      if (selected) next.add(id)
      else next.delete(id)
    }
    update({ questionBankItemIds: [...next] })
  }

  const handleFilePick = async (file?: File | null) => {
    if (!file) return
    const allowed =
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      file.name.toLowerCase().endsWith(".pdf")
    if (!allowed) {
      alert(isAr ? "ارفع PDF أو صورة فقط" : "Upload PDF or image only")
      return
    }
    setUploading(true)
    try {
      const url = normalizeUploadUrl(await onUploadAnswerFile(file))
      update({ answerFileUrl: url })
    } catch {
      alert(isAr ? "فشل رفع الملف" : "Upload failed")
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-1.5">
          {isAr ? "العنوان" : "Title"}
        </label>
        <Input
          value={value.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder={isAr ? "عنوان الواجب" : "Assignment title"}
          className="rounded-xl h-11"
        />
      </div>

      {showCoursePicker && (
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-1.5">
            {isAr ? "الدورة" : "Course"}
          </label>
          <select
            value={value.courseId}
            onChange={(e) => update({ courseId: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm h-11 bg-white"
          >
            <option value="">{isAr ? "اختر الدورة" : "Select course"}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {isAr && c.titleAr ? c.titleAr : c.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-1.5">
            {isAr ? "تاريخ ووقت النشر" : "Publish date & time"}
          </label>
          <Input
            type="datetime-local"
            value={value.opensAt}
            onChange={(e) => update({ opensAt: e.target.value })}
            className="rounded-xl h-11"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-1.5">
            {isAr ? "تاريخ ووقت التسليم" : "Due date & time"}
            {value.kind === "exam" ? (
              <span className="text-red-500 ms-1">*</span>
            ) : null}
          </label>
          <Input
            type="datetime-local"
            value={value.closesAt}
            onChange={(e) => update({ closesAt: e.target.value })}
            className="rounded-xl h-11"
            required={value.kind === "exam"}
          />
          {value.kind === "exam" ? (
            <p className="text-xs text-amber-700 mt-1">
              {isAr
                ? "مطلوب — الطالب يرى الموعد النهائي ويجب أن يسلّم الواجب قبل هذا التاريخ"
                : "Required — students see this deadline and must submit before it"}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-1.5">
          {isAr ? "الدرجة" : "Points"}
        </label>
        <Input
          type="number"
          min={0}
          value={value.totalPoints}
          onChange={(e) => update({ totalPoints: Math.max(0, Number(e.target.value) || 0) })}
          className="rounded-xl h-11 max-w-[200px]"
        />
      </div>

      {isMathapex ? (
        <div>
          <label className="text-sm font-semibold text-slate-800 block mb-1.5">
            {isAr ? "نقاط المكافأة (التلعيب)" : "Reward points (gamification)"}
          </label>
          <Input
            type="number"
            min={0}
            value={value.rewardPoints}
            onChange={(e) => update({ rewardPoints: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
            className="rounded-xl h-11 max-w-[200px]"
          />
          <p className="text-xs text-slate-500 mt-1">
            {isAr
              ? "النقاط الممنوحة للطالب عند إكمال هذا الواجب/الامتحان"
              : "Points awarded to the student when completing this assignment/exam"}
          </p>
        </div>
      ) : null}

      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-2">
          {isAr ? "نوع الواجب" : "Assignment type"}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => update({ kind: "exam" })}
            className={`rounded-2xl border-2 p-4 text-start transition-all ${
              value.kind === "exam" ? accentClass : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <ClipboardCheck className="w-6 h-6 mb-2" />
            <p className="font-bold text-sm">
              {isAr ? "واجب امتحان" : "Exam homework"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {isAr ? "تصحيح تلقائي مع موعد تسليم" : "Auto-graded with a deadline"}
            </p>
          </button>
          <button
            type="button"
            onClick={() => update({ kind: "pdf" })}
            className={`rounded-2xl border-2 p-4 text-start transition-all ${
              value.kind === "pdf" ? accentClass : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <FileText className="w-6 h-6 mb-2" />
            <p className="font-bold text-sm">PDF / {isAr ? "صورة" : "Image"}</p>
            <p className="text-xs text-slate-500 mt-1">
              {isAr ? "ملف الواجب أو صورة الأسئلة للطلاب" : "Assignment sheet or question image for students"}
            </p>
          </button>
        </div>
      </div>

      {value.kind === "exam" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div>
              <label className="text-sm font-medium text-slate-800 block mb-1.5">
                {isAr ? "عدد المحاولات" : "Max attempts"}
              </label>
              <Input
                type="number"
                min={0}
                value={value.maxAttempts}
                onChange={(e) => update({ maxAttempts: Math.max(0, Number(e.target.value) || 0) })}
                className="max-w-[160px]"
              />
              <p className="text-xs text-slate-500 mt-1">
                {isAr ? "0 = محاولات غير محدودة" : "0 = unlimited attempts"}
              </p>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {isAr ? "ترتيب الأسئلة" : "Question order"}
            </p>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={value.randomizeQuestions}
                onChange={(e) => update({ randomizeQuestions: e.target.checked })}
                className="rounded"
              />
              {isAr ? "ترتيب عشوائي للأسئلة" : "Randomize question order"}
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={value.randomizeOptions}
                onChange={(e) => update({ randomizeOptions: e.target.checked })}
                className="rounded"
              />
              {isAr ? "ترتيب عشوائي للاختيارات" : "Randomize answer options"}
            </label>
          </div>
          {isEditing ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-sm text-blue-900">
              {isAr
                ? "لإضافة أو تعديل الأسئلة، افتح الاختبار من قائمة الواجبات — التصحيح يتم تلقائياً."
                : "To add or edit questions, open the exam from the assignments list — grading is automatic."}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => update({ questionSource: "bank", sourceTestId: "", sourceTestLabel: "" })}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    value.questionSource === "bank"
                      ? "border-violet-500 bg-violet-50 text-violet-700"
                      : "border-slate-200 text-slate-500 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {isAr ? "من بنك الأسئلة" : "From question bank"}
                </button>
                <button
                  type="button"
                  onClick={() => update({ questionSource: "manual", sourceTestId: "", sourceTestLabel: "" })}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    value.questionSource === "manual"
                      ? "border-violet-500 bg-violet-50 text-violet-700"
                      : "border-slate-200 text-slate-500 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                  }`}
                >
                  <PenLine className="h-3.5 w-3.5" />
                  {isAr ? "إضافة يدوياً" : "Add manually"}
                </button>
                {isMathapex ? (
                  <button
                    type="button"
                    onClick={() => update({ questionSource: "existing", questionBankItemIds: [] })}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      value.questionSource === "existing"
                        ? "border-violet-500 bg-violet-50 text-violet-700"
                        : "border-slate-200 text-slate-500 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                    }`}
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    {isAr ? "من امتحان سابق" : "From existing exam"}
                  </button>
                ) : null}
              </div>

                  {value.questionSource === "bank" ? (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-violet-600" />
                    <label className="text-sm font-medium">
                      {isAr ? "اختر من بنك الأسئلة" : "Pick from Question Bank"}
                    </label>
                  </div>
                  <QuestionBankNestedFolderPicker
                    folders={questionBankFolders as Array<{ id: string; name: string; parentId?: string | null; order?: number | null; _count?: { items?: number } }>}
                    items={questionBankItems as Array<{ id: string; question: string; questionAr?: string | null; folderId?: string | null; order?: number | null }>}
                    selectedIds={selectedBankIds}
                    onToggle={toggleBankQuestion}
                    onBulkSelect={bulkSelectBankQuestions}
                    isAr={isAr}
                    maxHeight="max-h-56"
                  />
                </div>
              ) : value.questionSource === "existing" ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                  <p className="text-sm font-medium text-slate-800">
                    {isAr ? "اختر امتحاناً موجوداً لنسخ أسئلته" : "Pick an existing exam to copy its questions"}
                  </p>
                  {value.sourceTestId ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-indigo-900 truncate">
                          {value.sourceTestLabel || value.sourceTestId}
                        </p>
                        <p className="text-xs text-indigo-700">
                          {isAr ? "سيتم نسخ الأسئلة عند الإنشاء" : "Questions will be copied on create"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => update({ sourceTestId: "", sourceTestLabel: "" })}
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-100"
                        aria-label={isAr ? "إزالة" : "Clear"}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => setShowTestPicker(true)}
                  >
                    <ClipboardList className="h-4 w-4 me-2" />
                    {value.sourceTestId
                      ? isAr
                        ? "تغيير الامتحان"
                        : "Change exam"
                      : isAr
                        ? "اختيار امتحان"
                        : "Choose exam"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {isAr ? "إضافة سؤال يدوياً" : "Add question manually"}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {isAr
                        ? "نفس نموذج إضافة سؤال في بنك الأسئلة"
                        : "Same form as the question bank"}
                    </p>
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
                          onClick={() => update({ manualDifficulty: d })}
                          className={`flex-1 rounded-xl border-2 px-2 py-2 text-xs font-semibold capitalize ${
                            value.manualDifficulty === d
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-[#E2E8F0] bg-white"
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <MathapexManualQuestionFields
                    value={value.manualQuestion}
                    onChange={(manualQuestion) => update({ manualQuestion })}
                    isAr={isAr}
                    uploadScope={uploadScope}
                  />

                  <AnswerExplanationFields
                    value={value.manualAnswerExplanation}
                    onChange={(manualAnswerExplanation) => update({ manualAnswerExplanation })}
                    isAr={isAr}
                    uploadScope={uploadScope}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {value.kind === "pdf" && (
        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <label className="text-sm font-semibold text-slate-800 block">
            {isAr ? "ملف الواجب (PDF أو صورة)" : "Assignment file (PDF or image)"}
          </label>
          <p className="text-xs text-slate-500">
            {isAr ? "يراه الطالب مع الواجب — أسئلة أو تعليمات بصورة" : "Visible to students with the assignment"}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/*"
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files?.[0])}
          />
          {fileUrl ? (
            <div className="space-y-2">
              {isImageFile && filePreview ? (
                <a
                  href={filePreview}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-slate-200 overflow-hidden bg-slate-50"
                >
                  <div className="relative h-40 w-full">
                    <Image src={filePreview} alt="" fill className="object-contain" unoptimized />
                  </div>
                </a>
              ) : null}
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                {isImageFile ? (
                  <ImageIcon className="w-4 h-4 text-slate-500 shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <a
                  href={filePreview || fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-primary truncate flex-1"
                >
                  {isAr ? "عرض الملف المرفوع" : "View uploaded file"}
                </a>
                <button
                  type="button"
                  onClick={() => update({ answerFileUrl: "" })}
                  className="p-1 rounded-lg hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="rounded-xl gap-2"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {isAr ? "رفع ملف الإجابة" : "Upload answer file"}
            </Button>
          )}
        </div>
      )}

      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-1.5">
          {isAr ? "الوصف (اختياري)" : "Description (optional)"}
        </label>
        <Textarea
          value={value.description}
          onChange={(e) => update({ description: e.target.value })}
          rows={3}
          className="rounded-xl min-h-[80px]"
          placeholder={isAr ? "تعليمات إضافية للطلاب..." : "Additional instructions for students..."}
        />
      </div>

      {showTestPicker ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
          <MathapexTestPickerModal
            data={testsRes}
            loading={testsLoading}
            isAr={isAr}
            title={isAr ? "الامتحانات السابقة" : "Existing exams"}
            subtitle={
              isAr
                ? "اختر امتحاناً لنسخ أسئلته إلى هذا الواجب"
                : "Pick an exam to copy its questions into this assignment"
            }
            confirmLabel={isAr ? "استخدام هذا الامتحان" : "Use this exam"}
            emptyMessage={isAr ? "لا توجد امتحانات بعد" : "No exams yet"}
            onClose={() => setShowTestPicker(false)}
            onSelect={(test: MathApexTestListItem) => {
              const label =
                (isAr ? test.titleAr || test.title : test.title || test.titleAr) ||
                (isAr ? "امتحان" : "Exam")
              update({
                sourceTestId: test.id,
                sourceTestLabel: label,
                questionSource: "existing",
                ...(value.title.trim() ? {} : { title: label }),
              })
              setShowTestPicker(false)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
