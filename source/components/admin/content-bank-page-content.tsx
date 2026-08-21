"use client"

import React, { useState } from "react"
import { motion } from "framer-motion"
import { Plus, Trash2, Loader2, Library } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import InteractiveFlowBuilder from "@/components/admin/courses/interactive-flow-builder"
import FlashcardsBuilder from "@/components/admin/courses/flashcards-builder"
import InteractiveImageBuilder from "@/components/admin/courses/interactive-image-builder"
import {
  defaultFlowContent,
  defaultFlashcardsContent,
  defaultInteractiveImageContent,
  type InteractiveFlowContent,
  type FlashcardsContent,
  type InteractiveImageContent,
} from "@/lib/interactive-lesson-types"
import CourseLessonAssignFields, {
  formatAssignmentLabel,
  type CourseLessonAssignment,
  type CourseLessonAssignVariant,
} from "@/components/admin/course-lesson-assign"

export type ContentBankItemRow = {
  id: string
  title: string
  titleAr?: string
  type?: string
  duration?: number
  course?: { title?: string; titleAr?: string } | null
  lesson?: { title?: string; titleAr?: string } | null
}

export type ContentBankCreatePayload = {
  title: string
  titleAr?: string
  type: string
  content?: string
  videoUrl?: string
  pdfUrl?: string
  duration?: number
  courseId?: string | null
  lessonId?: string | null
}

type Props = {
  fetchItems: () => Promise<unknown>
  createItem: (data: ContentBankCreatePayload) => Promise<unknown>
  deleteItem: (id: string) => Promise<unknown>
  assignVariant?: CourseLessonAssignVariant
}

export default function ContentBankPageContent({
  fetchItems,
  createItem,
  deleteItem,
  assignVariant = "admin",
}: Props) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { t } = useAdminI18n()
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const interactiveLessonsEnabled = themeCtx?.isFeatureEnabled("interactive_lessons") === true

  const { data, loading, refetch } = useApi(fetchItems)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [form, setForm] = useState({ title: "", titleAr: "", type: "VIDEO", content: "", videoUrl: "", pdfUrl: "", duration: 0 })
  const [assignment, setAssignment] = useState<CourseLessonAssignment>({ courseId: "", lessonId: "" })
  const [flowContent, setFlowContent] = useState<InteractiveFlowContent>(defaultFlowContent())
  const [flashcardsContent, setFlashcardsContent] = useState<FlashcardsContent>(defaultFlashcardsContent())
  const [imageContent, setImageContent] = useState<InteractiveImageContent>(defaultInteractiveImageContent())

  const list = Array.isArray(data) ? data : (data as { data?: unknown[] })?.data
  const items = (list ?? []) as ContentBankItemRow[]

  const buildContentPayload = (): string | undefined => {
    if (form.type === "INTERACTIVE_FLOW") return JSON.stringify(flowContent)
    if (form.type === "FLASHCARDS") return JSON.stringify(flashcardsContent)
    if (form.type === "INTERACTIVE_IMAGE") return JSON.stringify(imageContent)
    return form.content || undefined
  }

  const resetForm = () => {
    setForm({ title: "", titleAr: "", type: "VIDEO", content: "", videoUrl: "", pdfUrl: "", duration: 0 })
    setFlowContent(defaultFlowContent())
    setFlashcardsContent(defaultFlashcardsContent())
    setImageContent(defaultInteractiveImageContent())
    setAssignment({ courseId: "", lessonId: "" })
  }

  const handleAdd = async () => {
    if (!form.title.trim()) {
      showToast(isAr ? "العنوان مطلوب" : "Title required", "error")
      return
    }
    setSaving(true)
    try {
      await createItem({
        title: form.title,
        titleAr: form.titleAr || undefined,
        type: form.type,
        content: buildContentPayload(),
        videoUrl: form.videoUrl || undefined,
        pdfUrl: form.pdfUrl || undefined,
        duration: form.duration || 0,
        courseId: assignment.courseId || null,
        lessonId: assignment.lessonId || null,
      })
      showToast(isAr ? "تمت الإضافة" : "Added", "success")
      setShowAdd(false)
      resetForm()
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
      await deleteItem(id)
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    } catch {
      showToast(isAr ? "فشل الحذف" : "Delete failed", "error")
    } finally {
      setDeletingId(null)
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
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "بنك المحتوى" : "Content Bank"}</h1>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr ? "أضف محتوى واربطه بدورة أو درس محدد" : "Add content and optionally assign it to a course or lesson"}
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 rounded-xl bg-primary shrink-0">
          <Plus className="w-4 h-4" /> {isAr ? "إضافة محتوى" : "Add Content"}
        </Button>
      </div>

      {items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-12 text-center"
        >
          <Library className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-sm font-medium text-[#64748B]">{isAr ? "لا يوجد محتوى" : "No content yet"}</p>
          <Button onClick={() => setShowAdd(true)} className="mt-4 gap-2 rounded-xl bg-primary">
            <Plus className="w-4 h-4" /> {isAr ? "إضافة محتوى" : "Add Content"}
          </Button>
        </motion.div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
          <div className="divide-y divide-[#E2E8F0]">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 hover:bg-[#F8FAFC]">
                <div className="min-w-0 flex-1 pe-3">
                  <p className="text-sm font-medium text-[#0F172A]">{item.titleAr || item.title}</p>
                  <p className="text-[11px] text-primary/80 font-medium">{formatAssignmentLabel(item, isAr)}</p>
                  <p className="text-xs text-[#64748B]">{item.type} • {item.duration || 0} {isAr ? "دقيقة" : "min"}</p>
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="p-2 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-50 shrink-0"
                >
                  {deletingId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-lg font-bold mb-4">{isAr ? "إضافة محتوى" : "Add Content"}</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "العنوان" : "Title"}</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  placeholder={isAr ? "عنوان المحتوى" : "Content title"}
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
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "النوع" : "Type"}</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                >
                  <option value="VIDEO">{isAr ? "فيديو" : "Video"}</option>
                  <option value="TEXT">{isAr ? "نص" : "Text"}</option>
                  <option value="PDF">PDF</option>
                  {interactiveLessonsEnabled && (
                    <>
                      <option value="INTERACTIVE_FLOW">{t("courseContent.typeInteractiveFlow")}</option>
                      <option value="FLASHCARDS">{t("courseContent.typeFlashcards")}</option>
                      <option value="INTERACTIVE_IMAGE">{t("courseContent.typeInteractiveImage")}</option>
                    </>
                  )}
                </select>
              </div>
              {form.type === "VIDEO" && (
                <div>
                  <label className="text-sm font-medium block mb-1">URL</label>
                  <input
                    value={form.videoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    placeholder="https://..."
                  />
                </div>
              )}
              {form.type === "TEXT" && (
                <div>
                  <label className="text-sm font-medium block mb-1">{isAr ? "المحتوى" : "Content"}</label>
                  <textarea
                    value={form.content}
                    onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm min-h-[80px]"
                  />
                </div>
              )}
              {form.type === "PDF" && (
                <div>
                  <label className="text-sm font-medium block mb-1">PDF URL</label>
                  <input
                    value={form.pdfUrl}
                    onChange={(e) => setForm((f) => ({ ...f, pdfUrl: e.target.value }))}
                    className="w-full border rounded-xl px-3 py-2 text-sm"
                    placeholder="https://..."
                  />
                </div>
              )}
              {form.type === "INTERACTIVE_FLOW" && (
                <InteractiveFlowBuilder
                  value={flowContent}
                  onChange={setFlowContent}
                  labels={{
                    mode: t("courseContent.flowMode"),
                    linear: t("courseContent.flowLinear"),
                    branching: t("courseContent.flowBranching"),
                    steps: t("courseContent.flowSteps"),
                    addStep: t("courseContent.flowAddStep"),
                    stepTitle: t("courseContent.flowStepTitle"),
                    stepTitleAr: t("courseContent.flowStepTitleAr"),
                    stepBody: t("courseContent.flowStepBody"),
                    stepBodyAr: t("courseContent.flowStepBodyAr"),
                    mediaUrl: t("courseContent.flowMediaUrl"),
                    choices: t("courseContent.flowChoices"),
                    addChoice: t("courseContent.flowAddChoice"),
                    choiceLabel: t("courseContent.flowChoiceLabel"),
                    choiceLabelAr: t("courseContent.flowChoiceLabelAr"),
                    goToStep: t("courseContent.flowGoToStep"),
                  }}
                />
              )}
              {form.type === "FLASHCARDS" && (
                <FlashcardsBuilder
                  value={flashcardsContent}
                  onChange={setFlashcardsContent}
                  labels={{
                    mode: t("courseContent.flashMode"),
                    flip: t("courseContent.flashFlip"),
                    spaced: t("courseContent.flashSpaced"),
                    shuffle: t("courseContent.flashShuffle"),
                    cards: t("courseContent.flashCards"),
                    addCard: t("courseContent.flashAddCard"),
                    front: t("courseContent.flashFront"),
                    frontAr: t("courseContent.flashFrontAr"),
                    back: t("courseContent.flashBack"),
                    backAr: t("courseContent.flashBackAr"),
                    imageUrl: t("courseContent.flashImageUrl"),
                  }}
                />
              )}
              {form.type === "INTERACTIVE_IMAGE" && (
                <InteractiveImageBuilder
                  value={imageContent}
                  onChange={setImageContent}
                  labels={{
                    image: t("courseContent.imageUrlLabel"),
                    upload: t("courseContent.imageUpload"),
                    clickToAdd: t("courseContent.imageClickAdd"),
                    hotspots: t("courseContent.imageHotspots"),
                    title: t("courseContent.imageTitle"),
                    titleAr: t("courseContent.imageTitleAr"),
                    content: t("courseContent.imageContent"),
                    contentAr: t("courseContent.imageContentAr"),
                    required: t("courseContent.imageRequired"),
                    remove: t("courseContent.imageRemove"),
                  }}
                />
              )}
              <div>
                <label className="text-sm font-medium block mb-1">{isAr ? "المدة (دقيقة)" : "Duration (min)"}</label>
                <input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: Number(e.target.value) }))}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  min={0}
                />
              </div>
              <CourseLessonAssignFields
                isAr={isAr}
                value={assignment}
                onChange={setAssignment}
                variant={assignVariant}
                className="pt-2 border-t border-[#E2E8F0]"
              />
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setShowAdd(false)} className="rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleAdd} disabled={saving} className="rounded-xl bg-primary">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "إضافة" : "Add"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
