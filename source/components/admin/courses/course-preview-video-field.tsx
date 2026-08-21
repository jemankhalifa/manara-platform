"use client"

import { useState } from "react"
import { Loader2, Play, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { MathapexPreviewVideo } from "@/components/mathapex/mathapex-preview-video"

type Props = {
  value: string
  onChange: (url: string) => void
  isAr: boolean
  poster?: string
}

export function CoursePreviewVideoField({ value, onChange, isAr, poster }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const handleUpload = async (file: File | undefined) => {
    if (!file) return
    setError("")

    const allowed = ["video/mp4", "video/webm", "video/quicktime"]
    if (!allowed.includes(file.type) && !file.name.match(/\.(mp4|webm|mov)$/i)) {
      setError(isAr ? "يرجى رفع ملف فيديو MP4 أو WEBM" : "Please upload an MP4 or WEBM video")
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const uploadedUrl = (res?.data as { url?: string } | undefined)?.url || ""
      if (!res?.success || !uploadedUrl) {
        setError(res?.message || (isAr ? "فشل رفع الفيديو" : "Video upload failed"))
        return
      }
      onChange(uploadedUrl)
    } catch {
      setError(isAr ? "فشل رفع الفيديو" : "Video upload failed")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div>
        <label className="mb-1 block text-sm font-semibold text-slate-800">
          {isAr ? "فيديو مع وصف الدورة" : "Description video"}
        </label>
        <p className="text-xs text-slate-500">
          {isAr
            ? "يظهر مع الوصف في تفاصيل الكورس — اضغط عليه ليشغّل."
            : "Shows with the description in course details — click to play."}
        </p>
      </div>

      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={isAr ? "رابط YouTube أو /uploads/video.mp4" : "YouTube link or /uploads/video.mp4"}
        className="rounded-xl"
        dir="ltr"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          disabled={uploading}
          onClick={() => document.getElementById("course-preview-video-input")?.click()}
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {isAr ? "رفع فيديو" : "Upload video"}
        </Button>
        {value ? (
          <Button type="button" variant="outline" className="rounded-xl text-red-600" onClick={() => onChange("")}>
            <Trash2 className="h-4 w-4" />
            {isAr ? "حذف" : "Remove"}
          </Button>
        ) : null}
        <input
          id="course-preview-video-input"
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          className="hidden"
          onChange={(e) => {
            void handleUpload(e.target.files?.[0])
            e.currentTarget.value = ""
          }}
        />
      </div>

      {error ? <p className="text-xs text-red-500">{error}</p> : null}

      {value ? (
        <div className="max-w-md">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Play className="h-3.5 w-3.5" />
            {isAr ? "معاينة" : "Preview"}
          </p>
          <MathapexPreviewVideo url={value} poster={poster} />
        </div>
      ) : null}
    </div>
  )
}
