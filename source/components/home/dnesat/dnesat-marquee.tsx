"use client"

import { useRef, useState } from "react"
import { m } from "framer-motion"
import { DNESAT_COLORS, DNESAT_MARQUEE_TAGLINES, DNESAT_SITE_NAME } from "@/lib/dnesat"

type Props = {
  className?: string
  dark?: boolean
}

export function DnesatMarquee({ className = "", dark = false }: Props) {
  const [paused, setPaused] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)

  const items = DNESAT_MARQUEE_TAGLINES.flatMap((line) => [
    { type: "line" as const, text: line },
    { type: "sep" as const, text: `🔥 ${DNESAT_SITE_NAME} 🔥` },
  ])
  const loop = [...items, ...items]

  return (
    <div
      className={`overflow-hidden py-3 ${className}`}
      style={{ backgroundColor: dark ? DNESAT_COLORS.dark : DNESAT_COLORS.primary }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <m.div
        ref={trackRef}
        className="flex w-max gap-8 whitespace-nowrap"
        animate={paused ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration: 28, ease: "linear", repeat: Infinity }}
      >
        {loop.map((item, i) => (
          <span
            key={`${item.text}-${i}`}
            className="text-sm font-semibold tracking-wide text-white/95 sm:text-base"
            style={{ color: item.type === "sep" ? DNESAT_COLORS.gold : "#fff" }}
          >
            {item.text}
          </span>
        ))}
      </m.div>
    </div>
  )
}
