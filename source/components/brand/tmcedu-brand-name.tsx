"use client"

import { TMCEDU_COLORS } from "@/lib/tmcedu"
import { cn } from "@/lib/utils"

type TmceduBrandNameProps = {
  tone?: "light" | "dark"
  fontSize?: number
  fontWeight?: number
  className?: string
}

/** TMC Edu wordmark: TMC on the first line, EDU on the second. */
export function TmceduBrandName({
  tone = "light",
  fontSize = 20,
  fontWeight = 700,
  className,
}: TmceduBrandNameProps) {
  const onDark = tone === "dark"
  const color = onDark ? "#ffffff" : TMCEDU_COLORS.navy
  const eduSize = Math.max(12, Math.round(fontSize * 0.58))

  return (
    <div className={cn("flex flex-col leading-none", className)} aria-label="TMC Edu">
      <span
        className="font-black uppercase tracking-tight"
        style={{ fontSize: `${fontSize}px`, fontWeight, color }}
      >
        TMC
      </span>
      <span
        className="mt-0.5 font-bold uppercase tracking-[0.2em]"
        style={{ fontSize: `${eduSize}px`, color }}
      >
        EDU
      </span>
    </div>
  )
}
