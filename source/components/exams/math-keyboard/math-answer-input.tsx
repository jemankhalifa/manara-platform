"use client"

import { useCallback, useRef } from "react"
import { MathSymbolPalette } from "@/components/exams/math-keyboard/math-symbol-palette"
import { MathEditableCanvas } from "@/components/exams/math-keyboard/math-editable-canvas"
import { stripOrphanDelimiters } from "@/lib/math-keyboard/parseMathContent"
import { cn } from "@/lib/utils"

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  isAr?: boolean
  /** When false, only show a plain textarea (no palette). Default true. */
  showPalette?: boolean
}

/**
 * Student/teacher math answer input — elbedaya-style symbol keyboard + visual equation box.
 */
export function MathAnswerInput({
  value,
  onChange,
  placeholder,
  className,
  isAr = true,
  showPalette = true,
}: Props) {
  const insertIndexRef = useRef(0)

  const resolvedPlaceholder =
    placeholder ||
    (isAr
      ? "اختر رمزاً من اللوحة أو اكتب مباشرة داخل صندوق المعادلة"
      : "Pick a symbol from the keyboard or type in the equation box")

  const insertAtCursor = useCallback(
    (text: string) => {
      const base = stripOrphanDelimiters(value)
      const pos = Math.min(Math.max(0, insertIndexRef.current), base.length)
      const spacer = pos > 0 && base[pos - 1] !== " " && !text.startsWith("\n") ? " " : ""
      const newValue = base.slice(0, pos) + spacer + text + base.slice(pos)
      onChange(newValue)
      insertIndexRef.current = pos + spacer.length + text.length
    },
    [value, onChange],
  )

  const clearEquation = () => {
    onChange("")
    insertIndexRef.current = 0
  }

  return (
    <div className={cn("space-y-2", className)}>
      {showPalette ? (
        <MathSymbolPalette onInsert={insertAtCursor} isAr={isAr} defaultExpanded />
      ) : null}

      <div
        className="min-h-[120px] w-full rounded-xl border-2 border-[#E2E8F0] bg-white px-4 py-4 focus-within:border-sky-400 focus-within:outline-none focus-within:ring-2 focus-within:ring-sky-200"
        dir={isAr ? "rtl" : "ltr"}
        onClick={() => {
          insertIndexRef.current = stripOrphanDelimiters(value).length
        }}
      >
        <MathEditableCanvas
          value={value}
          onChange={onChange}
          placeholder={resolvedPlaceholder}
          isAr={isAr}
        />
      </div>

      {stripOrphanDelimiters(value).trim() ? (
        <div className={cn("flex", isAr ? "justify-start" : "justify-end")}>
          <button
            type="button"
            onClick={clearEquation}
            className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-sm text-[#64748B] hover:bg-[#F8FAFC]"
          >
            {isAr ? "مسح الكل" : "Clear all"}
          </button>
        </div>
      ) : null}

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        readOnly
      />
    </div>
  )
}
