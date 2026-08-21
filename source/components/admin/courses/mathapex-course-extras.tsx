"use client"

import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import MediaUploader from "@/components/admin/courses/media-uploader"
import {
  parseFreeVideosJson,
  type MathapexFreeVideo,
} from "@/components/mathapex/mathapex-course-types"

export type MathapexCourseExtrasState = {
  descriptionAr: string
  courseDetails: string
  courseDetailsAr: string
  termsContent: string
  termsContentAr: string
  freeVideos: MathapexFreeVideo[]
}

export const defaultMathapexCourseExtrasState: MathapexCourseExtrasState = {
  descriptionAr: "",
  courseDetails: "",
  courseDetailsAr: "",
  termsContent: "",
  termsContentAr: "",
  freeVideos: [],
}

function emptyVideo(): MathapexFreeVideo {
  return { id: `video-${Date.now()}`, title: "", titleAr: "", thumbnail: "", url: "" }
}

type Props = {
  form: MathapexCourseExtrasState
  updateForm: (patch: Partial<MathapexCourseExtrasState>) => void
  isAr: boolean
}

export function MathapexCourseExtrasForm({ form, updateForm, isAr }: Props) {
  const updateVideo = (index: number, patch: Partial<MathapexFreeVideo>) => {
    const next = form.freeVideos.map((v, i) => (i === index ? { ...v, ...patch } : v))
    updateForm({ freeVideos: next })
  }

  return (
    <div className="space-y-5 rounded-2xl border border-blue-100 bg-blue-50/40 p-5">
      <div>
        <h3 className="text-base font-bold text-slate-900">
          {isAr ? "إعدادات بطاقة MathApex" : "MathApex card settings"}
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          {isAr
            ? "تحكم في وصف البطاقة، تفاصيل المودال، الشروط، والفيديوهات المجانية."
            : "Control card description, details modal, terms, and free videos."}
        </p>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          {isAr ? "وصف البطاقة (عربي)" : "Card description (Arabic)"}
        </label>
        <Textarea
          value={form.descriptionAr}
          onChange={(e) => updateForm({ descriptionAr: e.target.value })}
          className="min-h-[100px] resize-none rounded-xl"
          placeholder={isAr ? "نص قصير يظهر على بطاقة الكورس..." : "Short text on the course card..."}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          {isAr ? "تفاصيل الكورس — مودال (عربي)" : "Course details modal (Arabic)"}
        </label>
        <Textarea
          value={form.courseDetailsAr}
          onChange={(e) => updateForm({ courseDetailsAr: e.target.value })}
          className="min-h-[120px] resize-none rounded-xl"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          {isAr ? "تفاصيل الكورس — مودال (إنجليزي)" : "Course details modal (English)"}
        </label>
        <Textarea
          value={form.courseDetails}
          onChange={(e) => updateForm({ courseDetails: e.target.value })}
          className="min-h-[120px] resize-none rounded-xl"
          dir="ltr"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          {isAr ? "شروط ونظام الكورس (عربي)" : "Course terms (Arabic)"}
        </label>
        <Textarea
          value={form.termsContentAr}
          onChange={(e) => updateForm({ termsContentAr: e.target.value })}
          className="min-h-[160px] resize-none rounded-xl font-mono text-sm"
          placeholder={isAr ? "# الشروط\n## 📌 سياسة الاسترداد" : "# Terms\n## Refund policy"}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-800">
          {isAr ? "شروط ونظام الكورس (إنجليزي)" : "Course terms (English)"}
        </label>
        <Textarea
          value={form.termsContent}
          onChange={(e) => updateForm({ termsContent: e.target.value })}
          className="min-h-[160px] resize-none rounded-xl font-mono text-sm"
          dir="ltr"
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-semibold text-slate-800">
            {isAr ? "الفيديوهات المجانية" : "Free videos"}
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() => updateForm({ freeVideos: [...form.freeVideos, emptyVideo()] })}
          >
            <Plus className="h-4 w-4" />
            {isAr ? "إضافة فيديو" : "Add video"}
          </Button>
        </div>
        <div className="space-y-4">
          {form.freeVideos.length === 0 ? (
            <p className="text-xs text-slate-500">{isAr ? "لا توجد فيديوهات بعد." : "No videos yet."}</p>
          ) : (
            form.freeVideos.map((video, index) => (
              <div key={video.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">
                    {isAr ? `فيديو ${index + 1}` : `Video ${index + 1}`}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="rounded-xl"
                    onClick={() => updateForm({ freeVideos: form.freeVideos.filter((_, i) => i !== index) })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Input
                  value={video.titleAr || ""}
                  onChange={(e) => updateVideo(index, { titleAr: e.target.value })}
                  placeholder={isAr ? "عنوان الفيديو (عربي)" : "Video title (Arabic)"}
                  className="rounded-xl"
                />
                <Input
                  value={video.title}
                  onChange={(e) => updateVideo(index, { title: e.target.value })}
                  placeholder={isAr ? "عنوان الفيديو (إنجليزي)" : "Video title (English)"}
                  className="rounded-xl"
                  dir="ltr"
                />
                <Input
                  value={video.url}
                  onChange={(e) => updateVideo(index, { url: e.target.value })}
                  placeholder="https://..."
                  className="rounded-xl"
                  dir="ltr"
                />
                <MediaUploader
                  value={video.thumbnail || ""}
                  onChange={(url) => updateVideo(index, { thumbnail: url })}
                  label={isAr ? "صورة مصغرة" : "Thumbnail"}
                  hint=""
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export function buildMathapexCoursePayload(form: MathapexCourseExtrasState): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (form.descriptionAr.trim()) body.descriptionAr = form.descriptionAr.trim()
  if (form.courseDetails.trim()) body.courseDetails = form.courseDetails.trim()
  if (form.courseDetailsAr.trim()) body.courseDetailsAr = form.courseDetailsAr.trim()
  if (form.termsContent.trim()) body.termsContent = form.termsContent.trim()
  if (form.termsContentAr.trim()) body.termsContentAr = form.termsContentAr.trim()

  const videos = form.freeVideos
    .map((v) => ({
      id: v.id,
      title: v.title.trim(),
      titleAr: v.titleAr?.trim() || "",
      thumbnail: v.thumbnail?.trim() || "",
      url: v.url.trim(),
    }))
    .filter((v) => v.url)

  body.freeVideosJson = videos.length > 0 ? JSON.stringify(videos) : null
  return body
}

export function courseToMathapexExtrasState(course: Record<string, unknown>): MathapexCourseExtrasState {
  return {
    descriptionAr: String(course.descriptionAr ?? ""),
    courseDetails: String(course.courseDetails ?? ""),
    courseDetailsAr: String(course.courseDetailsAr ?? ""),
    termsContent: String(course.termsContent ?? ""),
    termsContentAr: String(course.termsContentAr ?? ""),
    freeVideos: parseFreeVideosJson(course.freeVideosJson as string | undefined),
  }
}
