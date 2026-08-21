"use client"

import { m } from "framer-motion"
import Image from "next/image"
import {
  Award,
  BarChart3,
  BookOpen,
  Code2,
  Trophy,
  UserPlus,
  type LucideIcon,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { parseServicesSteps, type ServiceStep } from "@/lib/site-content-grids"
import { TMCEDU_COLORS, TMCEDU_DEFAULT_SERVICES_STEPS, TMCEDU_SERVICES_INFOGRAPHIC } from "@/lib/tmcedu"
import { cn, resolveImageUrl } from "@/lib/utils"

const ICON_MAP: Record<string, LucideIcon> = {
  userplus: UserPlus,
  user: UserPlus,
  registration: UserPlus,
  barchart: BarChart3,
  chart: BarChart3,
  level: BarChart3,
  book: BookOpen,
  bookopen: BookOpen,
  code: Code2,
  code2: Code2,
  project: Code2,
  trophy: Trophy,
  showcase: Trophy,
  award: Award,
  medal: Award,
  certificate: Award,
}

function resolveIcon(name?: string): LucideIcon {
  if (!name?.trim()) return BookOpen
  const key = name.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
  return ICON_MAP[key] ?? BookOpen
}

function resolveSteps(raw: string | undefined, isAr: boolean): ServiceStep[] {
  const parsed = parseServicesSteps(raw).filter(
    (s) => (isAr ? s.title_ar : s.title_en) || (isAr ? s.desc_ar : s.desc_en),
  )
  return parsed.length > 0 ? parsed : TMCEDU_DEFAULT_SERVICES_STEPS
}

export function TmceduServicesSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const primary = themeCtx?.config?.theme?.primary_color || TMCEDU_COLORS.cyan

  const steps = resolveSteps(sc?.services_steps_json, isAr)
  const title = isAr ? sc?.services_title || "خدماتنا" : sc?.services_title_en || "Our Services"
  const subtitle = isAr
    ? sc?.services_subtitle || "رحلة تعليمية متكاملة من التسجيل حتى الإنجاز"
    : sc?.services_subtitle_en || "A complete journey from registration to achievement"

  const imageSrc = resolveImageUrl(
    (sc?.services_infographic_image || sc?.services_image || "").trim() ||
      TMCEDU_SERVICES_INFOGRAPHIC,
    TMCEDU_SERVICES_INFOGRAPHIC,
  )

  const imageOnRight = (sc?.services_image_position || "right").toLowerCase() !== "left"

  return (
    <section
      dir={dir}
      className="relative overflow-hidden py-16 sm:py-20 lg:py-24"
      style={{ backgroundColor: TMCEDU_COLORS.navy }}
      aria-labelledby="tmcedu-services-heading"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 80% 20%, rgba(33,174,230,0.25), transparent 45%), radial-gradient(circle at 10% 80%, rgba(99,102,241,0.15), transparent 40%)",
        }}
        aria-hidden
      />

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center sm:mb-12"
        >
          <h2
            id="tmcedu-services-heading"
            className="text-3xl font-black text-white sm:text-4xl"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
        </m.div>

        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12 xl:gap-16" dir="ltr">
          <m.div
            initial={{ opacity: 0, x: imageOnRight ? -20 : 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            dir={dir}
            className={cn(
              "order-2 lg:order-none",
              imageOnRight ? "lg:order-1" : "lg:order-2",
            )}
          >
            <ol className="space-y-0">
              {steps.map((step, index) => {
                const Icon = resolveIcon(step.icon)
                const stepTitle = isAr ? step.title_ar || step.title_en : step.title_en || step.title_ar
                const stepDesc = isAr ? step.desc_ar || step.desc_en : step.desc_en || step.desc_ar
                const num = index + 1
                const isLast = index === steps.length - 1

                return (
                  <li key={`${num}-${stepTitle}`} className="relative flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-lg"
                        style={{
                          borderColor: `${primary}66`,
                          backgroundColor: `${primary}22`,
                          color: primary,
                          boxShadow: `0 0 20px ${primary}33`,
                        }}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </div>
                      {!isLast ? (
                        <div
                          className="my-1 w-px flex-1 min-h-[2rem] bg-gradient-to-b from-[#21aee6]/60 to-[#21aee6]/10"
                          aria-hidden
                        />
                      ) : null}
                    </div>

                    <div
                      className={cn(
                        "min-w-0 flex-1 pb-8 pt-1",
                        isLast && "pb-0",
                        isRtl ? "text-right" : "text-left",
                      )}
                    >
                      <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">
                        {stepTitle}
                      </h3>
                      {stepDesc ? (
                        <p className="mt-1.5 text-sm leading-relaxed text-white/70 sm:text-[15px]">
                          {stepDesc}
                        </p>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>
          </m.div>

          <m.div
            initial={{ opacity: 0, x: imageOnRight ? 20 : -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className={cn(
              "order-1 lg:order-none",
              imageOnRight ? "lg:order-2" : "lg:order-1",
            )}
          >
            <div className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#06101f]/50 shadow-2xl shadow-black/30 lg:max-w-none lg:aspect-auto lg:min-h-[480px]">
              <Image
                src={imageSrc}
                alt=""
                fill
                unoptimized
                className="object-contain object-center p-2 sm:p-4"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </m.div>
        </div>
      </div>
    </section>
  )
}
