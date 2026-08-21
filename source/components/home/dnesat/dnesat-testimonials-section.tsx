"use client"

import { m } from "framer-motion"
import { Quote } from "lucide-react"
import { DNESAT_COLORS, DNESAT_TESTIMONIALS } from "@/lib/dnesat"

export function DnesatTestimonialsSection() {
  return (
    <section className="bg-white py-16 sm:py-20" id="testimonials">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p
          className="mb-2 text-xs font-bold uppercase tracking-[0.2em]"
          style={{ color: DNESAT_COLORS.accent }}
        >
          TESTIMONIALS
        </p>
        <h2
          className="mb-3 text-3xl font-extrabold sm:text-4xl"
          style={{ color: DNESAT_COLORS.heading }}
        >
          What Our Students Say
        </h2>
        <p className="mb-10 max-w-2xl" style={{ color: DNESAT_COLORS.body }}>
          Real success stories from students who turned their goals into achievements with DNE SAT
          ACADEMY. Their results speak louder than words.
        </p>

        <div className="grid gap-6 md:grid-cols-3">
          {DNESAT_TESTIMONIALS.map((t, i) => (
            <m.article
              key={t.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-2xl border p-6 shadow-sm"
              style={{ borderColor: DNESAT_COLORS.border, backgroundColor: DNESAT_COLORS.shade }}
            >
              <Quote className="mb-4 h-8 w-8" style={{ color: DNESAT_COLORS.primary }} />
              <p className="mb-6 text-sm leading-relaxed sm:text-base" style={{ color: DNESAT_COLORS.body }}>
                “{t.quote}”
              </p>
              <h3 className="font-bold" style={{ color: DNESAT_COLORS.heading }}>
                {t.name}
              </h3>
            </m.article>
          ))}
        </div>
      </div>
    </section>
  )
}
