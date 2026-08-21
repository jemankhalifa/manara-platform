"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { FileText, ImageIcon, Link2, Loader2, Type, Upload, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { uploadPlatformFile, type PlatformUploadScope } from "@/lib/upload-platform-file"
import { useStore } from "@/lib/store"
import {
  type AnswerExplanation,
  type AnswerExplanationMode,
} from "@/lib/answer-explanation"
import { resolveImageUrl, toSameOriginUploadSrc, normalizeUploadUrl } from "@/lib/utils"

const MODES: { mode: AnswerExplanationMode; icon: typeof Type; labelAr: string; labelEn: string }[] = [
  { mode: "text", icon: Type, labelAr: "نص", labelEn: "Text" },
  { mode: "image", icon: ImageIcon, labelAr: "صورة", labelEn: "Image" },
  { mode: "pdf", icon: FileText, labelAr: "PDF", labelEn: "PDF" },
  { mode: "video_upload", icon: Upload, labelAr: "رفع فيديو", labelEn: "Upload video" },
  { mode: "video_link", icon: Link2, labelAr: "رابط فيديو", labelEn: "Video link" },
]

type Props = {
  value: AnswerExplanation | null
  onChange: (next: AnswerExplanation | null) => void
  isAr: boolean
  uploadScope?: PlatformUploadScope
}

export function AnswerExplanationFields({ value, onChange, isAr, uploadScope = "admin" }: Props) {
  const { showToast } = useStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [pendingMode, setPendingMode] = useState<AnswerExplanationMode>("image")
  const mode = value?.mode ?? "text"

  const setMode = (next: AnswerExplanationMode) => {
    setPendingMode(next)
    if (next === "text") onChange({ mode: "text", text: value?.text ?? "", textAr: value?.textAr ?? "" })
    else onChange({ mode: next, url: value?.url ?? "" })
  }

  const acceptForMode = (m: AnswerExplanationMode) => {
    if (m === "image") return "image/*"
    if (m === "pdf") return "application/pdf,.pdf"
    if (m === "video_upload") return "video/*"
    return "*/*"
  }

  const previewUrl = value?.url
    ? toSameOriginUploadSrc(resolveImageUrl(value.url, "")) || value.url
    : ""

  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3">
      <p className="text-xs font-semibold text-[#64748B]">
        {isAr ? "شرح الإجابة (اختياري)" : "Answer explanation (optional)"}
      </p>
      <div className="flex flex-wrap gap-2">
        {MODES.map(({ mode: m, icon: Icon, labelAr, labelEn }) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
              mode === m ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0] text-[#64748B]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {isAr ? labelAr : labelEn}
          </button>
        ))}
      </div>

      {mode === "text" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "شرح (عربي)" : "Explanation (AR)"}</label>
            <textarea
              value={value?.textAr ?? ""}
              onChange={(e) => onChange({ mode: "text", text: value?.text ?? "", textAr: e.target.value })}
              rows={3}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64748B]">{isAr ? "شرح (إنجليزي)" : "Explanation (EN)"}</label>
            <textarea
              value={value?.text ?? ""}
              onChange={(e) => onChange({ mode: "text", text: e.target.value, textAr: value?.textAr ?? "" })}
              rows={3}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
        </div>
      ) : mode === "video_link" ? (
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B]">
            {isAr ? "رابط YouTube / Drive / OneDrive" : "YouTube / Drive / OneDrive URL"}
          </label>
          <Input
            value={value?.url ?? ""}
            onChange={(e) => onChange({ mode: "video_link", url: e.target.value })}
            placeholder="https://"
            dir="ltr"
          />
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B]">
            {mode === "image"
              ? isAr ? "صورة الشرح" : "Explanation image"
              : mode === "pdf"
                ? isAr ? "ملف PDF" : "PDF file"
                : isAr ? "ملف فيديو" : "Video file"}
          </label>
          <div className="flex gap-2">
            <Input
              value={value?.url ?? ""}
              onChange={(e) => onChange({ mode, url: normalizeUploadUrl(e.target.value) })}
              placeholder="URL"
              dir="ltr"
            />
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptForMode(mode === "text" || mode === "video_link" ? pendingMode : mode)}
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const uploadMode = mode === "text" || mode === "video_link" ? pendingMode : mode
                setUploading(true)
                try {
                  const url = await uploadPlatformFile(file, uploadScope)
                  if (url) {
                    onChange({ mode: uploadMode, url: normalizeUploadUrl(url) })
                  } else {
                    showToast(isAr ? "فشل رفع الملف" : "Upload failed", "error")
                  }
                } catch {
                  showToast(isAr ? "فشل رفع الملف" : "Upload failed", "error")
                } finally {
                  setUploading(false)
                  e.target.value = ""
                }
              }}
            />
          </div>
          {mode === "image" && previewUrl ? (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block rounded-xl border border-[#E2E8F0] bg-white overflow-hidden hover:ring-2 hover:ring-primary/30"
            >
              <div className="relative h-28 w-full">
                <Image src={previewUrl} alt="" fill className="object-contain" unoptimized />
              </div>
            </a>
          ) : null}
          {mode === "pdf" && previewUrl ? (
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline">
              <FileText className="h-3.5 w-3.5" />
              {isAr ? "معاينة PDF" : "Preview PDF"}
            </a>
          ) : null}
          {mode === "video_upload" && previewUrl ? (
            <video src={previewUrl} controls className="mt-2 max-h-40 w-full rounded-xl border border-[#E2E8F0]" />
          ) : null}
        </div>
      )}
    </div>
  )
}
