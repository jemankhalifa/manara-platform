"use client"

import { useRef, useState } from "react"
import { Loader2, Upload } from "lucide-react"
import { api } from "@/lib/api"
import { toSameOriginUploadSrc } from "@/lib/utils"

type Props = {
  label: string
  hint?: string
  value: string
  onChange: (url: string) => void
  accept?: string
  previewClassName?: string
}

export function BrandAssetField({
  label,
  hint,
  value,
  onChange,
  accept = "image/jpeg,image/png,image/gif,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico",
  previewClassName = "max-h-16",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await api.uploadSuperAdminLogo(formData)
      if (res.data?.url) onChange(res.data.url)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div>
      <label className="block text-xs font-medium text-[#64748B] mb-1.5">{label}</label>
      {hint ? <p className="mb-2 text-[11px] leading-relaxed text-[#94A3B8]">{hint}</p> : null}
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-violet-400"
          placeholder="https://..."
        />
        <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleUpload} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-violet-300 bg-violet-50 text-violet-700 text-sm font-medium hover:bg-violet-100 transition-colors disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          رفع
        </button>
      </div>
      {value ? (
        <div className="mt-2 p-3 bg-[#F8FAFC] rounded-xl flex items-center justify-center">
          <img
            src={toSameOriginUploadSrc(value) || value}
            alt=""
            className={`${previewClassName} object-contain`}
            onError={(e) => {
              const img = e.target as HTMLImageElement
              img.removeAttribute("src")
              img.style.display = "none"
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
