"use client"

import { useRef, useState } from "react"
import { FileUp, Loader2, FileDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  downloadQuestionsImportTemplate,
  parseQuestionsFile,
  type ParsedImportQuestion,
} from "@/lib/mathapex-import-questions"

type Props = {
  isAr: boolean
  defaultCategory?: string
  disabled?: boolean
  variant?: "default" | "outline"
  size?: "default" | "sm"
  className?: string
  templateFilename?: string
  onImport: (rows: ParsedImportQuestion[]) => Promise<void>
  onDone?: (count: number) => void
  onError?: (message: string) => void
}

export function QuestionExcelImportButton({
  isAr,
  defaultCategory,
  disabled,
  variant = "outline",
  size = "default",
  className,
  templateFilename,
  onImport,
  onDone,
  onError,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)

  const handlePick = () => inputRef.current?.click()

  const handleFile = async (file?: File | null) => {
    if (!file) return
    setImporting(true)
    try {
      const { rows, errors } = await parseQuestionsFile(file, defaultCategory)
      if (errors.length > 0 && rows.length === 0) {
        onError?.(errors.slice(0, 3).join("\n"))
        return
      }
      if (rows.length === 0) {
        onError?.(isAr ? "لم يُعثر على أسئلة صالحة" : "No valid questions found")
        return
      }
      await onImport(rows)
      onDone?.(rows.length)
      if (errors.length > 0) {
        onError?.(
          isAr
            ? `تم استيراد ${rows.length} سؤال مع تحذيرات:\n${errors.slice(0, 2).join("\n")}`
            : `Imported ${rows.length} with warnings:\n${errors.slice(0, 2).join("\n")}`,
        )
      }
    } catch (e) {
      onError?.(e instanceof Error ? e.message : isAr ? "فشل الاستيراد" : "Import failed")
    } finally {
      setImporting(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className ?? ""}`}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled || importing}
        onClick={handlePick}
        className="gap-2 rounded-xl"
      >
        {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
        {isAr ? "رفع Excel (نص فقط)" : "Upload Excel (text only)"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={size}
        className="gap-1.5 rounded-xl text-xs text-[#64748B]"
        onClick={() =>
          downloadQuestionsImportTemplate(
            templateFilename ??
              (defaultCategory ? `questions-${defaultCategory}-template.csv` : "mathapex-questions-template.csv"),
          )
        }
      >
        <FileDown className="h-3.5 w-3.5" />
        {isAr ? "ملف تجريبي" : "Sample file"}
      </Button>
    </div>
  )
}
