"use client"

import { DNESAT_COLORS, DNESAT_RESULTS } from "@/lib/dnesat"
import { DnesatMarquee } from "@/components/home/dnesat/dnesat-marquee"

export function DnesatResultsSection() {
  return (
    <section className="py-4" style={{ backgroundColor: DNESAT_COLORS.shade }}>
      <DnesatMarquee dark />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <p
          className="mb-2 text-xs font-bold uppercase tracking-[0.2em]"
          style={{ color: DNESAT_COLORS.accent }}
        >
          {DNESAT_RESULTS.eyebrow}
        </p>
        <h2
          className="mb-5 text-3xl font-extrabold sm:text-4xl"
          style={{ color: DNESAT_COLORS.heading }}
        >
          {DNESAT_RESULTS.title}
        </h2>
        <p className="max-w-3xl text-base leading-relaxed sm:text-lg" style={{ color: DNESAT_COLORS.body }}>
          {DNESAT_RESULTS.body}
        </p>
      </div>
    </section>
  )
}
