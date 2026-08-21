"use client"

import { useRef, useState } from "react"
import { Archive, CheckCircle2, Download, FileUp, Loader2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { downloadQuestionBulkImportTemplate } from "@/lib/mathapex-bulk-import-template"
import api from "@/lib/api"

type BulkImportResult = {
  imported?: number
  totalRows?: number
  errors?: string[]
}

type QuestionBulkImportModalProps = {
  open: boolean
  onClose: () => void
  isAr: boolean
  defaultCategory?: string
  uploadScope?: "admin" | "instructor"
  onComplete?: () => void
}

export function QuestionBulkImportModal({
  open,
  onClose,
  isAr,
  defaultCategory,
  uploadScope = "admin",
  onComplete,
}: QuestionBulkImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [result, setResult] = useState<BulkImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const reset = () => {
    setResult(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const handleClose = () => {
    if (uploading) return
    reset()
    onClose()
  }

  const handleDownloadTemplate = async () => {
    setDownloading(true)
    try {
      await downloadQuestionBulkImportTemplate(defaultCategory)
    } finally {
      setDownloading(false)
    }
  }

  const handleUpload = async (file?: File | null) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError(isAr ? "يرجى رفع ملف ZIP فقط" : "Please upload a ZIP file only")
      return
    }
    setUploading(true)
    setError(null)
    setResult(null)
    try {
      const res =
        uploadScope === "instructor"
          ? await api.bulkImportInstructorQuestionBank(file, defaultCategory)
          : await api.bulkImportAdminQuestionBank(file, defaultCategory)
      if (!res.success) {
        setError(res.message || (isAr ? "فشل الاستيراد" : "Import failed"))
        return
      }
      const data = (res.data ?? res) as BulkImportResult
      setResult({
        imported: data.imported ?? 0,
        totalRows: data.totalRows,
        errors: data.errors ?? [],
      })
      if ((data.imported ?? 0) > 0) onComplete?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : isAr ? "فشل الاستيراد" : "Import failed")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const steps = isAr
    ? [
        "حمّل حزمة القالب (Excel + مجلد صور + تعليمات)",
        "افتح questions.csv في Excel واملأ الأسئلة",
        "ضع الصور في مجلد images بنفس الأسماء المكتوبة في الجدول",
        "اضغط questions.csv ومجلد images معاً → ZIP",
        "ارفع ملف ZIP هنا",
      ]
    : [
        "Download the template package (Excel + images folder + instructions)",
        "Open questions.csv in Excel and fill your questions",
        "Put pictures in the images folder using the same file names as the sheet",
        "Select questions.csv + images folder → Compress to ZIP",
        "Upload the ZIP file here",
      ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                {isAr ? "استيراد جماعي مع صور" : "Bulk import with images"}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {isAr
                  ? "مناسب لغير المختصين — لا حاجة لكتابة أكواد أو JSON"
                  : "No coding needed — plain Excel + image files in one ZIP"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <ol className="space-y-2">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-[#334155]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B] leading-relaxed">
            {isAr ? (
              <>
                <strong className="text-[#334155]">نصيحة:</strong> في عمود <code className="rounded bg-white px-1">questionImage</code> اكتب
                اسم الملف فقط مثل <code className="rounded bg-white px-1">q01.png</code>. للخيارات المصورة استخدم{" "}
                <code className="rounded bg-white px-1">optionAImage</code> … <code className="rounded bg-white px-1">optionDImage</code>.
                الإجابة الصحيحة: A أو B أو C أو D.
              </>
            ) : (
              <>
                <strong className="text-[#334155]">Tip:</strong> In <code className="rounded bg-white px-1">questionImage</code>, type only the
                file name like <code className="rounded bg-white px-1">q01.png</code>. For picture choices use{" "}
                <code className="rounded bg-white px-1">optionAImage</code> … <code className="rounded bg-white px-1">optionDImage</code>.
                Correct answer: A, B, C, or D.
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              disabled={downloading || uploading}
              onClick={handleDownloadTemplate}
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {isAr ? "تحميل حزمة القالب" : "Download template package"}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0])}
            />
            <Button
              type="button"
              className="gap-2 rounded-xl bg-primary"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              {uploading
                ? isAr
                  ? "جاري الاستيراد…"
                  : "Importing…"
                : isAr
                  ? "رفع ملف ZIP"
                  : "Upload ZIP file"}
            </Button>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 whitespace-pre-wrap">
              {error}
            </div>
          ) : null}

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                {isAr
                  ? `تم استيراد ${result.imported ?? 0} سؤال`
                  : `Imported ${result.imported ?? 0} question(s)`}
              </div>
              {result.errors && result.errors.length > 0 ? (
                <div className="mt-3 space-y-1 text-xs text-amber-900">
                  <p className="font-medium">
                    {isAr
                      ? `تخطّي ${result.errors.length} صف بسبب أخطاء:`
                      : `${result.errors.length} row(s) skipped:`}
                  </p>
                  {result.errors.slice(0, 8).map((line) => (
                    <p key={line} className="whitespace-pre-wrap">
                      • {line}
                    </p>
                  ))}
                  {result.errors.length > 8 ? (
                    <p>{isAr ? "… والمزيد" : "… and more"}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
