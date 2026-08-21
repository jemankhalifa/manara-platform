"use client"

import { CheckCircle2 } from "lucide-react"
import { DNESAT_ABOUT, DNESAT_COLORS } from "@/lib/dnesat"

export function DnesatAboutSection() {
  return (
    <section className="bg-white py-16 sm:py-20" id="about">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p
          className="mb-2 text-xs font-bold uppercase tracking-[0.2em]"
          style={{ color: DNESAT_COLORS.accent }}
        >
          {DNESAT_ABOUT.eyebrow}
        </p>
        <h2
          className="mb-5 text-3xl font-extrabold sm:text-4xl"
          style={{ color: DNESAT_COLORS.heading }}
        >
          {DNESAT_ABOUT.title}
        </h2>
        <p className="mb-8 max-w-3xl text-base leading-relaxed sm:text-lg" style={{ color: DNESAT_COLORS.body }}>
          {DNESAT_ABOUT.body}
        </p>
        <ul className="space-y-4">
          {DNESAT_ABOUT.checklist.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: DNESAT_COLORS.primary }} />
              <span className="font-medium" style={{ color: DNESAT_COLORS.heading }}>
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
