"use client"

import { useState } from "react"
import { Loader2, Plus, Upload, Video, Type } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { api } from "@/hooks/use-api"
import MediaUploader from "@/components/admin/courses/media-uploader"
import { MathapexPreviewVideo } from "@/components/mathapex/mathapex-preview-video"

type ReviewType = "TEXT" | "VIDEO"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAr: boolean
  onCreated: () => void
  showToast: (msg: string, type?: "success" | "error") => void
}

export function AdminCreateReviewDialog({ open, onOpenChange, isAr, onCreated, showToast }: Props) {
  const [reviewType, setReviewType] = useState<ReviewType>("TEXT")
  const [authorName, setAuthorName] = useState("")
  const [authorRole, setAuthorRole] = useState("")
  const [authorAvatar, setAuthorAvatar] = useState("")
  const [rating, setRating] = useState(5)
  const [commentAr, setCommentAr] = useState("")
  const [commentEn, setCommentEn] = useState("")
  const [videoUrl, setVideoUrl] = useState("")
  const [showOnHomepage, setShowOnHomepage] = useState(true)
  const [saving, setSaving] = useState(false)
  const [videoUploading, setVideoUploading] = useState(false)

  const reset = () => {
    setReviewType("TEXT")
    setAuthorName("")
    setAuthorRole("")
    setAuthorAvatar("")
    setRating(5)
    setCommentAr("")
    setCommentEn("")
    setVideoUrl("")
    setShowOnHomepage(true)
  }

  const handleVideoUpload = async (file: File | undefined) => {
    if (!file) return
    setVideoUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadAdminFile(formData)
      const url = (res?.data as { url?: string } | undefined)?.url || ""
      if (res?.success && url) setVideoUrl(url)
      else showToast(isAr ? "فشل رفع الفيديو" : "Video upload failed", "error")
    } catch {
      showToast(isAr ? "فشل رفع الفيديو" : "Video upload failed", "error")
    } finally {
      setVideoUploading(false)
    }
  }

  const handleSubmit = async () => {
    if (!authorName.trim()) {
      showToast(isAr ? "اسم الطالب مطلوب" : "Student name is required", "error")
      return
    }
    if (reviewType === "TEXT" && !commentAr.trim() && !commentEn.trim()) {
      showToast(isAr ? "نص التقييم مطلوب" : "Review text is required", "error")
      return
    }
    if (reviewType === "VIDEO" && !videoUrl.trim()) {
      showToast(isAr ? "رابط الفيديو مطلوب" : "Video URL is required", "error")
      return
    }

    setSaving(true)
    try {
      const res = await api.createAdminReview({
        reviewType,
        rating,
        authorName: authorName.trim(),
        authorRole: authorRole.trim() || undefined,
        authorAvatar: authorAvatar.trim() || undefined,
        comment: commentEn.trim() || undefined,
        commentAr: commentAr.trim() || undefined,
        videoUrl: videoUrl.trim() || undefined,
        showOnHomepage,
      })
      if (res?.success) {
        showToast(isAr ? "تم إضافة التقييم" : "Review added", "success")
        reset()
        onOpenChange(false)
        onCreated()
      } else {
        showToast(res?.message || (isAr ? "فشل الإضافة" : "Failed to add review"), "error")
      }
    } catch {
      showToast(isAr ? "فشل الإضافة" : "Failed to add review", "error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{isAr ? "إضافة تقييم جديد" : "Add new review"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReviewType("TEXT")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                reviewType === "TEXT" ? "border-primary bg-primary/10 text-primary" : "border-slate-200 text-slate-600"
              }`}
            >
              <Type className="h-4 w-4" />
              {isAr ? "نص" : "Text"}
            </button>
            <button
              type="button"
              onClick={() => setReviewType("VIDEO")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                reviewType === "VIDEO" ? "border-primary bg-primary/10 text-primary" : "border-slate-200 text-slate-600"
              }`}
            >
              <Video className="h-4 w-4" />
              {isAr ? "فيديو" : "Video"}
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              {isAr ? "اسم الطالب" : "Student name"}
            </label>
            <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="rounded-xl" />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              {isAr ? "الوصف / الدور (اختياري)" : "Role (optional)"}
            </label>
            <Input
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder={isAr ? "طالب - SAT Math" : "Student - SAT Math"}
              className="rounded-xl"
            />
          </div>

          <MediaUploader
            value={authorAvatar}
            onChange={setAuthorAvatar}
            label={isAr ? "صورة الطالب (اختياري)" : "Student photo (optional)"}
            hint=""
          />

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              {isAr ? "التقييم" : "Rating"}
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`h-10 w-10 rounded-xl text-sm font-bold ${
                    rating >= n ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {reviewType === "TEXT" ? (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  {isAr ? "التعليق (عربي)" : "Comment (Arabic)"}
                </label>
                <Textarea
                  value={commentAr}
                  onChange={(e) => setCommentAr(e.target.value)}
                  className="min-h-[100px] resize-none rounded-xl"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  {isAr ? "التعليق (إنجليزي - اختياري)" : "Comment (English - optional)"}
                </label>
                <Textarea
                  value={commentEn}
                  onChange={(e) => setCommentEn(e.target.value)}
                  className="min-h-[80px] resize-none rounded-xl"
                  dir="ltr"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  {isAr ? "رابط الفيديو" : "Video URL"}
                </label>
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="YouTube أو /uploads/video.mp4"
                  className="rounded-xl"
                  dir="ltr"
                />
              </div>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  disabled={videoUploading}
                  onClick={() => document.getElementById("review-video-upload")?.click()}
                >
                  {videoUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isAr ? "رفع فيديو" : "Upload video"}
                </Button>
                <input
                  id="review-video-upload"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  className="hidden"
                  onChange={(e) => {
                    void handleVideoUpload(e.target.files?.[0])
                    e.currentTarget.value = ""
                  }}
                />
              </div>
              {videoUrl ? <MathapexPreviewVideo url={videoUrl} poster={authorAvatar} /> : null}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  {isAr ? "وصف قصير (اختياري)" : "Short caption (optional)"}
                </label>
                <Textarea
                  value={commentAr}
                  onChange={(e) => setCommentAr(e.target.value)}
                  className="min-h-[80px] resize-none rounded-xl"
                />
              </div>
            </>
          )}

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={showOnHomepage}
              onChange={(e) => setShowOnHomepage(e.target.checked)}
              className="rounded"
            />
            {isAr ? "عرض في الصفحة الرئيسية" : "Show on homepage"}
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button className="rounded-xl" onClick={handleSubmit} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {isAr ? "إضافة" : "Add"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
