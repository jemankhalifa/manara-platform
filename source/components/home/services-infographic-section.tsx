"use client"

import { m } from "framer-motion"
import {
  Award,
  BookOpen,
  GraduationCap,
  Headphones,
  Shield,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { parseServicesSteps } from "@/lib/site-content-grids"

const ICON_MAP: Record<string, LucideIcon> = {
  award: Award,
  book: BookOpen,
  graduation: GraduationCap,
  headphones: Headphones,
  shield: Shield,
  sparkles: Sparkles,
  zap: Zap,
}

function resolveIcon(name?: string): LucideIcon {
  if (!name?.trim()) return Sparkles
  const key = name.trim().toLowerCase().replace(/[^a-z]/g, "")
  return ICON_MAP[key] ?? Sparkles
}

export default function ServicesInfographicSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const steps = parseServicesSteps(sc?.services_steps_json).filter(
    (s) => (isAr ? s.title_ar : s.title_en) || (isAr ? s.desc_ar : s.desc_en)
  )

  const title = isAr
    ? sc?.services_title || "خدماتنا"
    : sc?.services_title_en || "Our Services"
  const subtitle = isAr
    ? sc?.services_subtitle || "كيف نساعدك في رحلتك التعليمية"
    : sc?.services_subtitle_en || "How we support your learning journey"

  if (steps.length === 0) return null

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)] py-16 sm:py-24"
      style={sectionSurfaceStyle(sc, "services")}
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center sm:mb-16"
        >
          <Badge className="mb-4 border-medex-red/20 bg-red-50 text-medex-red hover:bg-red-50 px-4 py-1.5 text-sm font-semibold">
            {title}
          </Badge>
          <h2 className="text-3xl font-bold text-body-theme sm:text-4xl">{title}</h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-body-theme-muted">{subtitle}</p>
          ) : null}
        </m.div>

        <ol className="relative mx-auto max-w-5xl">
            <div
              className="pointer-events-none absolute start-6 top-8 bottom-8 hidden w-0.5 bg-gradient-to-b from-medex-red/40 via-medex-red/20 to-transparent md:block lg:start-1/2 lg:-translate-x-1/2"
              aria-hidden
            />
            <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-1">
              {steps.map((step, index) => {
                const Icon = resolveIcon(step.icon)
                const stepTitle = isAr ? step.title_ar || step.title_en : step.title_en || step.title_ar
                const stepDesc = isAr ? step.desc_ar || step.desc_en : step.desc_en || step.desc_ar
                const num = index + 1
                return (
                  <m.li
                    key={`${num}-${stepTitle}`}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                    className={`relative flex flex-col gap-4 rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm md:flex-row md:items-start md:gap-6 ${
                      index % 2 === 1 ? "lg:flex-row-reverse" : ""
                    }`}
                  >
                    <div className="flex shrink-0 items-center gap-4 md:w-48 lg:w-56">
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-medex-red to-rose-600 text-xl font-bold text-white shadow-lg shadow-medex-red/25">
                        {num}
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-medex-red">
                        <Icon className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 text-start">
                      <h3 className="text-lg font-bold text-medex-dark sm:text-xl">{stepTitle}</h3>
                      {stepDesc ? (
                        <p className="mt-2 text-[15px] leading-relaxed text-gray-500">{stepDesc}</p>
                      ) : null}
                    </div>
                  </m.li>
                )
              })}
            </div>
          </ol>
      </div>
    </section>
  )
}
