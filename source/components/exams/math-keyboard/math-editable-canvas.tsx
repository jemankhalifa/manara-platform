"use client"

import { useRef } from "react"
import { BlockMath } from "react-katex"
import "katex/dist/katex.min.css"
import { fractionBlockToLatex, latexRoot } from "@/lib/math-keyboard/arabicMathLayout"
import {
  contentToMathSegments,
  stripOrphanDelimiters,
  type MathSegment,
} from "@/lib/math-keyboard/parseMathContent"
import {
  isPlaceholderChar,
  replaceFracParts,
  replaceRange,
  replaceSqrtRadicand,
} from "@/lib/math-keyboard/mathPlaceholders"
import { cn } from "@/lib/utils"

const slotClass =
  "arabic-math-text min-w-[2.5em] border-0 border-b-2 border-dashed border-[#CBD5E1] bg-transparent px-1 py-0.5 text-[1.05em] leading-tight focus:border-sky-500 focus:outline-none focus:ring-0"

function EditableSqrtSlot({
  radicand,
  nth,
  start,
  value,
  onChange,
  autoFocus,
}: {
  radicand: string
  nth?: string
  start: number
  value: string
  onChange: (v: string) => void
  autoFocus?: boolean
}) {
  const display = isPlaceholderChar(radicand) ? "" : radicand
  const math = latexRoot(display || "□", nth ?? "")

  return (
    <span className="katex-ltr group/sqrt relative mx-0.5 my-0.5 inline-block align-middle" dir="ltr">
      <BlockMath math={math} errorColor="#b91c1c" />
      <input
        type="text"
        dir="rtl"
        value={display}
        autoFocus={autoFocus}
        onChange={(e) => onChange(replaceSqrtRadicand(value, start, e.target.value || "□"))}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        aria-label="داخل الجذر"
        title="اكتب داخل الجذر"
      />
      <span
        className="pointer-events-none absolute inset-0 rounded opacity-0 ring-2 ring-sky-400 ring-offset-1 group-focus-within/sqrt:opacity-100"
        aria-hidden
      />
    </span>
  )
}

function EditableFracSlot({
  num,
  den,
  start,
  value,
  onChange,
}: {
  num: string
  den: string
  start: number
  value: string
  onChange: (v: string) => void
}) {
  const numDisplay = isPlaceholderChar(num) ? "" : num
  const denDisplay = isPlaceholderChar(den) ? "" : den
  const math = fractionBlockToLatex({
    type: "fraction",
    num: num || "□",
    den: den || "□",
  })

  return (
    <span
      className="katex-ltr group/frac relative mx-0.5 my-0.5 inline-block min-h-[2.5em] min-w-[2.5em] align-middle"
      dir="ltr"
    >
      <BlockMath math={math} errorColor="#b91c1c" />
      <input
        type="text"
        dir="rtl"
        value={numDisplay}
        onChange={(e) => onChange(replaceFracParts(value, start, e.target.value || "□", den))}
        className="absolute bottom-[52%] left-0 right-0 top-0 z-10 cursor-text opacity-0"
        aria-label="بسط الكسر"
        title="البسط"
      />
      <input
        type="text"
        dir="rtl"
        value={denDisplay}
        onChange={(e) => onChange(replaceFracParts(value, start, num, e.target.value || "□"))}
        className="absolute bottom-0 left-0 right-0 top-[52%] z-10 cursor-text opacity-0"
        aria-label="مقام الكسر"
        title="المقام"
      />
      <span
        className="pointer-events-none absolute inset-0 rounded opacity-0 ring-2 ring-sky-400 ring-offset-1 group-focus-within/frac:opacity-100"
        aria-hidden
      />
    </span>
  )
}

function EditableTextSlot({
  content,
  start,
  end,
  value,
  onChange,
}: {
  content: string
  start: number
  end: number
  value: string
  onChange: (v: string) => void
}) {
  return (
    <input
      type="text"
      dir="rtl"
      value={content}
      onChange={(e) => onChange(replaceRange(value, start, end, e.target.value))}
      className={cn(slotClass, "inline-block max-w-full min-w-[4em]")}
      aria-label="نص المعادلة"
    />
  )
}

function MathSegmentEditable({
  segment,
  value,
  onChange,
  index,
}: {
  segment: MathSegment
  value: string
  onChange: (v: string) => void
  index: number
}) {
  if (segment.type === "sqrt") {
    return (
      <EditableSqrtSlot
        radicand={segment.radicand}
        nth={segment.nth}
        start={segment.start}
        value={value}
        onChange={onChange}
        autoFocus={isPlaceholderChar(segment.radicand) && index === 0}
      />
    )
  }

  if (segment.type === "frac") {
    return (
      <EditableFracSlot
        num={segment.num}
        den={segment.den}
        start={segment.start}
        value={value}
        onChange={onChange}
      />
    )
  }

  if (segment.type === "text" && segment.start !== undefined && segment.end !== undefined) {
    return (
      <EditableTextSlot
        content={segment.content}
        start={segment.start}
        end={segment.end}
        value={value}
        onChange={onChange}
      />
    )
  }

  if (segment.type === "text") {
    return <span className="arabic-math-text whitespace-pre-wrap">{segment.content}</span>
  }

  return (
    <span className="katex-ltr inline-block align-middle" dir="ltr">
      <BlockMath math={segment.math} errorColor="#b91c1c" />
    </span>
  )
}

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  isAr?: boolean
}

export function MathEditableCanvas({
  value,
  onChange,
  placeholder,
  className,
  isAr = true,
}: Props) {
  const tailInputRef = useRef<HTMLInputElement>(null)
  const normalized = stripOrphanDelimiters(value)
  const segments = contentToMathSegments(normalized)
  const hasContent = segments.length > 0

  const applyChange = (next: string) => {
    onChange(stripOrphanDelimiters(next))
  }

  const appendText = (text: string) => {
    const t = text.trim()
    if (!t) return
    const base = normalized.trim()
    const spacer = base && !base.endsWith(" ") ? " " : ""
    applyChange(base + spacer + t)
  }

  return (
    <div
      className={cn(
        "flex min-h-[4rem] flex-wrap items-center gap-x-2 gap-y-3 text-[17px] leading-relaxed",
        className,
      )}
      dir={isAr ? "rtl" : "ltr"}
    >
      {hasContent ? (
        segments.map((segment, i) => (
          <MathSegmentEditable
            key={`${segment.type}-${i}`}
            segment={segment}
            value={normalized}
            onChange={applyChange}
            index={i}
          />
        ))
      ) : (
        <p className="w-full text-sm text-[#94A3B8]">{placeholder}</p>
      )}

      <input
        ref={tailInputRef}
        type="text"
        dir={isAr ? "rtl" : "ltr"}
        className={cn(slotClass, "min-w-[8em] flex-1", !hasContent && "w-full")}
        placeholder={
          hasContent
            ? isAr
              ? "أكمل المعادلة..."
              : "Continue equation..."
            : isAr
              ? "اكتب هنا أو اختر رمزًا من اللوحة"
              : "Type here or pick a symbol"
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            appendText(e.currentTarget.value)
            e.currentTarget.value = ""
          }
        }}
        onBlur={(e) => {
          if (e.target.value.trim()) {
            appendText(e.target.value)
            e.target.value = ""
          }
        }}
        aria-label={isAr ? "إضافة نص للمعادلة" : "Add text to equation"}
      />
    </div>
  )
}
