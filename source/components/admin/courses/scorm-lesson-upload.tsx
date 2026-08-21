"use client"

import { useRef, useState } from "react"
import { Upload, Loader2, Package, CheckCircle2 } from "lucide-react"
import { api } from "@/lib/api"
import { parseScormLessonContent, type ScormPackageMeta } from "@/lib/scorm"

type Props = {
  content: string
  onUploaded: (meta: ScormPackageMeta) => void
  labels: {
    title: string
    hint: string
    upload: string
    uploading: string
    ready: string
    replace: string
    error: string
  }
}

export function ScormLessonUpload({ content, onUploaded, labels }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const meta = parseScormLessonContent(content)

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError(labels.error)
      return
    }
    setUploading(true)
    setError(null)
    try {
      const res = (await api.uploadScormPackage(file)) as {
        success?: boolean
        data?: ScormPackageMeta
        message?: string
      }
      if (res.success && res.data) {
        onUploaded(res.data)
      } else {
        setError(res.message || labels.error)
      }
    } catch {
      setError(labels.error)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-3">
      <label className="text-sm font-semibold text-slate-800 block">{labels.title}</label>
      <p className="text-xs text-slate-500">{labels.hint}</p>
      {meta && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">{labels.ready}</p>
            <p className="text-xs opacity-80">{meta.title}</p>
            <p className="text-[10px] opacity-60 mt-0.5">SCORM {meta.version}</p>
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleFile(f)
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-6 transition-all hover:border-violet-400 hover:bg-violet-50/30 disabled:opacity-60"
      >
        {uploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
        ) : (
          <Package className="h-8 w-8 text-violet-500" />
        )}
        <span className="text-sm font-medium text-slate-700">
          {uploading ? labels.uploading : meta ? labels.replace : labels.upload}
        </span>
        <Upload className="h-4 w-4 text-slate-400" />
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
