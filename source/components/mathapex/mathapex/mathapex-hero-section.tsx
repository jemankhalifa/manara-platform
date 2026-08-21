"use client"

import Link from "next/link"
import Image from "next/image"
import { m } from "framer-motion"
import { ArrowRight, BookOpen, GraduationCap, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { mathapexBtnOutline, mathapexBtnPrimary, mathapexContainer, mathapexSection } from "@/lib/mathapex-theme"

function heroImageSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export function MathapexHeroSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const coursesBrowseHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)

  const badge = siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en")
  const title = siteContentLocaleText(sc, locale, "hero_title", "hero_title_en")
  const description = siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en")
  const image = heroImageSrc(sc?.hero_image)

  return (
    <section className={`${mathapexSection} bg-white`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 start-1/4 h-72 w-72 rounded-full bg-medex-red/8 blur-3xl" />
        <div className="absolute bottom-0 end-0 h-80 w-80 rounded-full bg-black/5 blur-3xl" />
      </div>
      <div className={`${mathapexContainer} relative flex min-h-[72vh] flex-col items-center gap-12 py-14 sm:min-h-[80vh] sm:py-16 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-20`}>
        <m.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex-1 text-center lg:text-start"
        >
          {badge ? (
            <m.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.45 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-medex-red/30 bg-red-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-medex-red sm:text-sm"
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {badge}
            </m.div>
          ) : null}

          {title ? (
            <h1 className="font-medex mb-6 text-4xl font-bold leading-[1.08] tracking-tight text-black sm:text-5xl lg:text-[3.25rem] xl:text-6xl">
              {title}
            </h1>
          ) : null}

          {description ? (
            <p className="mx-auto mb-8 max-w-xl whitespace-pre-line text-base leading-relaxed text-neutral-600 sm:text-lg lg:mx-0">
              {description}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start">
            <Button asChild size="lg" className={`h-12 w-full sm:h-14 sm:w-auto sm:px-8 ${mathapexBtnPrimary}`}>
              <Link href={coursesBrowseHref} className="flex items-center justify-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden />
                {isAr ? sc?.hero_cta_primary || "ابدأ رحلتك التعليمية اليوم" : sc?.hero_cta_primary_en || "Start your learning journey"}
                <ArrowRight className={`h-4 w-4 shrink-0 sm:h-5 sm:w-5 ${isRtl ? "rotate-180" : ""}`} aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className={`h-12 w-full sm:h-14 sm:w-auto sm:px-8 ${mathapexBtnOutline}`}>
              <Link href="/about" className="flex items-center justify-center gap-2">
                <BookOpen className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden />
                {isAr ? sc?.hero_cta_secondary || "تعرف على المزيد عن برامجنا" : sc?.hero_cta_secondary_en || "Learn more about our programs"}
              </Link>
            </Button>
          </div>
        </m.div>

        <m.div
          initial={{ opacity: 0, x: isRtl ? -40 : 40, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex w-full flex-1 items-center justify-center lg:max-w-[46%]"
        >
          {image ? (
            <div className="relative aspect-[4/5] w-full max-w-[480px] overflow-hidden rounded-3xl border border-neutral-200/80 shadow-2xl shadow-black/10 ring-1 ring-black/5">
              <Image src={image} alt={title || "MathApex Academy"} fill className="object-cover" sizes="(max-width:1024px) 90vw, 46vw" unoptimized priority />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
            </div>
          ) : (
            <div className="flex aspect-[4/5] w-full max-w-[480px] items-center justify-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 text-sm text-neutral-500">
              {isAr ? "ارفع صورة الهيرو من لوحة التحكم" : "Upload hero image from admin panel"}
            </div>
          )}
        </m.div>
      </div>
    </section>
  )
}
