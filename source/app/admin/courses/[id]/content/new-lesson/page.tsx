"use client"

import React, { useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  ChevronLeft,
  PlayCircle,
  FileText,
  ClipboardList,
  Youtube,
  Upload,
  Link2,
  Save,
  Loader2,
  Paperclip,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { EXTERNAL_VIDEO_LINK_PLACEHOLDER, normalizeLessonVideoUrl } from "@/lib/external-video-url"
import { useStore } from "@/lib/store"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { api } from "@/hooks/use-api"
import { uploadAdminLessonFileIfBoosted } from "@/lib/drmohamed-admin-upload"

type LessonType = "video" | "text" | "quiz" | "pdf"
type VideoType = "youtube" | "upload" | "url"

export default function NewLessonPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  const { showToast } = useStore()
  const { t } = useAdminI18n()

  const [saving, setSaving] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadingAttachment, setUploadingAttachment] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "video" as LessonType,
    videoSource: "",
    videoType: "youtube" as VideoType,
    content: "",
    duration: 0,
    isPublished: true,
    isFree: false,
    price: 0,
    attachments: [] as Array<{ id?: string; name: string; url: string; type: string }>,
  })

  const update = (updates: Partial<typeof form>) => setForm((f) => ({ ...f, ...updates }))

  const lessonTypes = [
    { value: "video" as const, label: t("courseContent.typeVideo"), icon: PlayCircle, desc: t("courseContent.typeVideoDesc") },
    { value: "text" as const, label: t("courseContent.typeTextLabel"), icon: FileText, desc: t("courseContent.typeTextDesc") },
    { value: "quiz" as const, label: t("courseContent.typeQuiz"), icon: ClipboardList, desc: t("courseContent.typeQuizDesc") },
    { value: "pdf" as const, label: t("courseContent.typePdf"), icon: FileText, desc: t("courseContent.typePdfDesc") },
  ]

  const handleSave = async () => {
    if (!form.title.trim()) {
      showToast(t("courseContent.lessonTitleRequiredToast"), "error")
      return
    }

    setSaving(true)
    try {
      const chaptersRes = await api.request(`/admin/courses/${courseId}/chapters`)
      const existingChapters = Array.isArray(chaptersRes.data) ? chaptersRes.data : []

      const videoUrl =
        form.type === "video"
          ? normalizeLessonVideoUrl(form.videoSource) || form.videoSource.trim() || undefined
          : form.type === "pdf"
            ? form.videoSource.trim() || undefined
            : undefined

      const newLessonPayload = {
        title: form.title.trim(),
        titleAr: form.title.trim(),
        type: form.type.toUpperCase(),
        duration: form.duration,
        isFree: form.isFree,
        isPublished: form.isPublished !== false,
        videoUrl,
        content: form.type === "text" ? form.content : undefined,
      }

      let syncChapters: Array<{
        id?: string
        title: string
        titleAr?: string
        isFree?: boolean
        lessons: Array<Record<string, unknown>>
      }>

      if (existingChapters.length === 0) {
        syncChapters = [
          {
            title: "المحتوى الرئيسي",
            titleAr: "المحتوى الرئيسي",
            isFree: form.isFree,
            lessons: [newLessonPayload],
          },
        ]
      } else {
        const targetIdx = 0
        syncChapters = existingChapters.map((ch: any, idx: number) => ({
          id: ch.id,
          title: ch.titleAr ?? ch.title ?? "قسم",
          titleAr: ch.titleAr ?? ch.title ?? "قسم",
          isFree: ch.isFree,
          isPublished: ch.isPublished !== false,
          lessons: [
            ...(ch.lessons ?? []).map((l: any) => ({
              id: l.id,
              title: l.title,
              titleAr: l.titleAr ?? l.title,
              type: l.type,
              duration: l.duration,
              isFree: l.isFree,
              isPublished: l.isPublished !== false,
              videoUrl: l.type === "PDF" ? l.pdfUrl : l.videoUrl,
              content: l.content,
            })),
            ...(idx === targetIdx ? [newLessonPayload] : []),
          ],
        }))
      }

      const res = await api.syncCourseContent(courseId, syncChapters)

      if (res.success) {
        showToast(t("courseContent.lessonCreated"))
        router.push(`/admin/courses/${courseId}/content`)
      } else {
        showToast(res.message || t("courseContent.lessonCreateFailed"), "error")
      }
    } catch {
      showToast(t("courseForm.unexpectedError"), "error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={form.type === "pdf" ? "application/pdf" : form.type === "video" ? "video/mp4,video/webm,video/quicktime" : "video/*,application/pdf"}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setUploadingFile(true)
          try {
            const boosted = await uploadAdminLessonFileIfBoosted(file, form.type)
            if (boosted) {
              if (boosted.success && boosted.url) {
                update({ videoSource: boosted.url })
                showToast(t("courseContent.fileUploaded"))
              } else {
                showToast(boosted.message || t("courseContent.fileUploadFailed"), "error")
              }
            } else {
              const formData = new FormData()
              formData.append("file", file)
              const res = await api.uploadAdminFile(formData)
              if (res.success && (res as any).data?.url) {
                update({ videoSource: (res as any).data.url })
                showToast(t("courseContent.fileUploaded"))
              } else {
                showToast((res as any).message || t("courseContent.fileUploadFailed"), "error")
              }
            }
          } catch {
            showToast(t("courseContent.fileUploadFailed"), "error")
          } finally {
            setUploadingFile(false)
            e.target.value = ""
          }
        }}
      />
      <Link
        href={`/admin/courses/${courseId}/content`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {t("courseContent.backToContent")}
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-slate-200/60 shadow-sm"
      >
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-bold text-slate-900">{t("courseContent.newLessonPageTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("courseContent.newLessonPageSubtitle")}</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Lesson Type */}
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseContent.lessonType")}</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {lessonTypes.map((lt) => (
                <button
                  key={lt.value}
                  onClick={() => update({ type: lt.value })}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    form.type === lt.value
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <lt.icon
                    className={`w-6 h-6 ${form.type === lt.value ? "text-blue-600" : "text-slate-400"}`}
                  />
                  <div className="text-center">
                    <p className={`text-sm font-bold ${form.type === lt.value ? "text-blue-700" : "text-slate-700"}`}>
                      {lt.label}
                    </p>
                    <p className="text-[10px] text-slate-400">{lt.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">
              {t("courseContent.lessonTitleRequired")}
            </label>
            <Input
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder={t("courseContent.lessonTitle")}
              className="rounded-xl h-11"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("courseContent.lessonDesc")}</label>
            <Textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              placeholder={t("courseContent.lessonDescPlaceholder")}
              className="rounded-xl min-h-[80px] resize-none"
            />
          </div>

          {/* Video Source */}
          {form.type === "video" && (
            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-800 block">{t("courseContent.videoSource")}</label>
              <div className="flex gap-2">
                {([
                  { value: "youtube" as const, label: "YouTube", icon: Youtube },
                  { value: "upload" as const, label: t("courseContent.upload"), icon: Upload },
                  { value: "url" as const, label: t("courseContent.link"), icon: Link2 },
                ]).map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => update({ videoType: opt.value })}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all ${
                      form.videoType === opt.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <opt.icon className="w-4 h-4" />
                    {opt.label}
                  </button>
                ))}
              </div>
              {form.videoType === "upload" ? (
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
                    {uploadingFile ? t("courseContent.uploading") : t("courseContent.clickUploadVideo")}
                  </p>
                  {form.videoSource && (
                    <p className="text-xs text-emerald-600 truncate max-w-full">{form.videoSource}</p>
                  )}
                </div>
              ) : (
                <Input
                  value={form.videoSource}
                  onChange={(e) => update({ videoSource: e.target.value })}
                  placeholder={
                    form.videoType === "youtube"
                      ? "https://youtube.com/watch?v=..."
                      : EXTERNAL_VIDEO_LINK_PLACEHOLDER
                  }
                  className="rounded-xl h-11"
                  dir="ltr"
                />
              )}
            </div>
          )}

          {/* Text Content */}
          {form.type === "text" && (
            <div>
              <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                {t("courseContent.lessonContent")}
              </label>
              <Textarea
                value={form.content}
                onChange={(e) => update({ content: e.target.value })}
                placeholder={t("courseContent.lessonContentPlaceholder")}
                className="rounded-xl min-h-[200px]"
              />
            </div>
          )}

          {/* PDF Source */}
          {form.type === "pdf" && (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-800 block">{t("courseContent.pdfFile")}</label>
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
                  {uploadingFile ? t("courseContent.uploading") : t("courseContent.clickUploadPdf")}
                </p>
                {form.videoSource && (
                  <p className="text-xs text-emerald-600 truncate max-w-full">{form.videoSource}</p>
                )}
              </div>
              <Input
                value={form.videoSource}
                onChange={(e) => update({ videoSource: e.target.value })}
                placeholder={t("courseContent.pdfUrlPlaceholder")}
                className="rounded-xl h-11"
                dir="ltr"
              />
            </div>
          )}

          {/* Attachments */}
          <div>
            <label className="text-sm font-semibold text-slate-800 block mb-2">{t("courseContent.attachments")}</label>
            <input
              ref={attachmentInputRef}
              type="file"
              className="hidden"
              accept="application/pdf,application/zip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setUploadingAttachment(true)
                try {
                  const boosted = await uploadAdminLessonFileIfBoosted(file, "file")
                  if (boosted) {
                    if (boosted.success && boosted.url) {
                      update({
                        attachments: [
                          ...form.attachments,
                          { name: boosted.name ?? file.name, url: boosted.url, type: boosted.type ?? "OTHER" },
                        ],
                      })
                      showToast(t("courseContent.attachmentUploaded"))
                    } else {
                      showToast(boosted.message || t("courseContent.attachmentUploadFailed"), "error")
                    }
                  } else {
                    const formData = new FormData()
                    formData.append("file", file)
                    const res = await api.uploadAdminFile(formData)
                    if (res.success && (res as any).data?.url) {
                      const url = (res as any).data.url
                      const name = (res as any).data.name ?? file.name
                      const type = (res as any).data.type ?? "OTHER"
                      update({ attachments: [...form.attachments, { name, url, type }] })
                      showToast(t("courseContent.attachmentUploaded"))
                    } else {
                      showToast((res as any).message || t("courseContent.attachmentUploadFailed"), "error")
                    }
                  }
                } catch {
                  showToast(t("courseContent.attachmentUploadFailed"), "error")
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
                {uploadingAttachment ? t("courseContent.uploading") : t("courseContent.clickUploadAttachments")}
              </p>
              <p className="text-xs text-slate-400 mt-1">{t("courseContent.maxAttachmentSize")}</p>
            </div>
            {form.attachments.length > 0 && (
              <div className="mt-3 space-y-2">
                {form.attachments.map((a, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <span className="text-sm text-slate-700 truncate flex-1">{a.name}</span>
                    <button
                      type="button"
                      onClick={() => update({ attachments: form.attachments.filter((_, i) => i !== idx) })}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Duration & Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                {t("courseContent.durationLabel")}
              </label>
              <Input
                type="number"
                min={0}
                value={form.duration}
                onChange={(e) => update({ duration: Number(e.target.value) })}
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800 block mb-1.5">
                {t("courseContent.lessonPrice")}
              </label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={form.price}
                onChange={(e) => update({ price: Number(e.target.value) })}
                className="rounded-xl"
                dir="ltr"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex gap-4 p-4 bg-slate-50 rounded-xl">
            <div className="flex items-center gap-2 flex-1">
              <Switch
                checked={form.isPublished}
                onCheckedChange={(v) => update({ isPublished: v })}
                className="data-[state=checked]:bg-emerald-500"
              />
              <span className="text-sm text-slate-700">{t("courseContent.published")}</span>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <Switch
                checked={form.isFree}
                onCheckedChange={(v) => update({ isFree: v })}
                className="data-[state=checked]:bg-blue-500"
              />
              <span className="text-sm text-slate-700">{t("courseContent.freeLesson")}</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 flex gap-3 justify-end">
          <Link href={`/admin/courses/${courseId}/content`}>
            <Button variant="outline" className="rounded-xl h-10">
              {t("common.cancel")}
            </Button>
          </Link>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white h-10 gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {t("courseContent.saveLesson")}
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
