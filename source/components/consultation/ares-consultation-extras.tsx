"use client"

import { m } from "framer-motion"
import { Check } from "lucide-react"
import { ARES_EXPERTISE_AREAS, ARES_WHY_CHOOSE_US } from "@/lib/ares-consultation-programs"

export function AresConsultationExtras({ isAr }: { isAr: boolean }) {
  return (
    <div className="mt-16 space-y-16 sm:space-y-20">
      <m.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-10"
      >
        <h3 className="text-center text-xl font-bold text-foreground sm:text-2xl">
          {isAr ? ARES_WHY_CHOOSE_US.titleAr : ARES_WHY_CHOOSE_US.titleEn}
        </h3>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {isAr ? ARES_WHY_CHOOSE_US.subtitleAr : ARES_WHY_CHOOSE_US.subtitleEn}
        </p>
        <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
          {(isAr ? ARES_WHY_CHOOSE_US.itemsAr : ARES_WHY_CHOOSE_US.itemsEn).map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-foreground/90">
              <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
              {item}
            </li>
          ))}
        </ul>
      </m.section>

      <m.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center"
      >
        <h3 className="text-xl font-bold text-foreground sm:text-2xl">
          {isAr ? ARES_EXPERTISE_AREAS.titleAr : ARES_EXPERTISE_AREAS.titleEn}
        </h3>
        <div className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-2">
          {(isAr ? ARES_EXPERTISE_AREAS.itemsAr : ARES_EXPERTISE_AREAS.itemsEn).map((area) => (
            <span
              key={area}
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground shadow-sm"
            >
              {area}
            </span>
          ))}
        </div>
      </m.section>
    </div>
  )
}
