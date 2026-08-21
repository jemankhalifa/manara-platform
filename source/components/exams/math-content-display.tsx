"use client"

import { BlockMath, InlineMath } from "react-katex"
import "katex/dist/katex.min.css"
import {
  fractionBlockToLatex,
  latexRoot,
} from "@/lib/math-keyboard/arabicMathLayout"
import {
  contentToMathSegments,
  type MathSegment,
} from "@/lib/math-keyboard/parseMathContent"
import { cn } from "@/lib/utils"

function segmentToLatex(segment: MathSegment): string {
  if (segment.type === "sqrt") {
    return latexRoot(segment.radicand, segment.nth ?? "")
  }
  if (segment.type === "frac") {
    return fractionBlockToLatex({
      type: "fraction",
      num: segment.num,
      den: segment.den,
    })
  }
  if (segment.type === "math") return segment.math
  return ""
}

function MathSegmentDisplay({ segment }: { segment: MathSegment }) {
  if (segment.type === "text") {
    return <span className="whitespace-pre-wrap">{segment.content}</span>
  }

  const latex = segmentToLatex(segment)
  if (!latex) return null

  const display = segment.type === "math" ? segment.display : true
  if (display) {
    return (
      <span className="katex-ltr my-1 inline-block align-middle" dir="ltr">
        <BlockMath math={latex} errorColor="#b91c1c" />
      </span>
    )
  }

  return (
    <span className="katex-ltr inline-block align-middle" dir="ltr">
      <InlineMath math={latex} errorColor="#b91c1c" />
    </span>
  )
}

type Props = {
  content: string
  className?: string
  dir?: "ltr" | "rtl"
}

export function MathContentDisplay({ content, className, dir = "ltr" }: Props) {
  const trimmed = String(content || "").trim()
  if (!trimmed) return null

  const segments = contentToMathSegments(trimmed)
  if (!segments.length) return null

  return (
    <div
      className={cn(
        "text-base font-medium leading-relaxed text-[#0F172A] sm:text-lg",
        className,
      )}
      dir={dir}
    >
      {segments.map((segment, i) => (
        <MathSegmentDisplay key={`${segment.type}-${i}`} segment={segment} />
      ))}
    </div>
  )
}
