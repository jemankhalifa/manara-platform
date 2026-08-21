"use client"

import { m } from "framer-motion"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  categoryGradientClass,
  parseCategoriesGrid,
  type BilingualCategoryGroup,
} from "@/lib/site-content-grids"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"

function pickLocalized(isAr: boolean, ar?: string, en?: string, fallbackAr?: string, fallbackEn?: string) {
  const arVal = (ar || "").trim()
  const enVal = (en || "").trim()
  const safeAr = fallbackAr || ""
  const safeEn = fallbackEn || ""
  if (isAr) return arVal || enVal || safeAr || safeEn
  return enVal || arVal || safeEn || safeAr
}

function displayGroup(g: BilingualCategoryGroup, isAr: boolean, browseFallbackHref: string) {
  return {
    title: isAr ? (g.title_ar || g.title_en) : (g.title_en || g.title_ar),
    origin: isAr ? (g.origin_ar || g.origin_en) : (g.origin_en || g.origin_ar),
    items: isAr ? (g.items_ar.length ? g.items_ar : g.items_en) : (g.items_en.length ? g.items_en : g.items_ar),
    href: g.href || browseFallbackHref,
  }
}

export function HomeCategoryGrid() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const coursesBrowseHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)

  const rawGroups = parseCategoriesGrid(sc?.categories_grid_json)
  const groups = rawGroups
    .map((g, i) => ({ ...g, id: g.id || `g${i}` }))
    .filter(
      (g) =>
        Boolean((g.title_ar || g.title_en || "").trim()) ||
        g.items_ar.length > 0 ||
        g.items_en.length > 0
    )

  return (
    <section
      className="relative bg-[var(--color-body-bg)] py-16 sm:py-20 lg:py-24"
      style={sectionSurfaceStyle(sc, "categories")}
      aria-labelledby="medex-categories-heading"
    >
      <div className="container relative mx-auto px-4">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-12 max-w-2xl text-center lg:mb-16"
        >
          <span className="inline-block mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            {pickLocalized(
              isAr,
              sc?.categories_section_label,
              sc?.categories_section_label_en,
              "مسارات التعلم",
              "Learning tracks"
            )}
          </span>
          <h2
            id="medex-categories-heading"
            className="font-medex text-3xl font-bold tracking-tight text-body-theme sm:text-4xl lg:text-5xl"
          >
            {pickLocalized(isAr, sc?.categories_title, sc?.categories_title_en, "التصنيفات", "Categories")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-body-theme-muted sm:text-lg">
            {pickLocalized(
              isAr,
              sc?.categories_subtitle,
              sc?.categories_subtitle_en,
              "تصفح حسب التصنيف",
              "Browse by category"
            )}
          </p>
        </m.div>

        {groups.length === 0 ? (
          <div className="mx-auto max-w-lg text-center text-body-theme-muted text-sm py-8">
            {isAr
              ? "شغّل «توليد المحتوى بالذكاء الاصطناعي» من لوحة السوبر أدمن لملء مسارات التعلم."
              : "Run AI content generation from super-admin to fill learning tracks."}
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group, index) => {
              const d = displayGroup(group, isAr, coursesBrowseHref)
              return (
                <m.div
                  key={group.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-24px" }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                >
                  <Link
                    href={d.href}
                    className="group flex h-full flex-col rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-medex-red/20 hover:shadow-lg"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div
                        className={`inline-flex items-center gap-2 rounded-xl bg-gradient-to-r ${categoryGradientClass(index)} px-3 py-1.5`}
                      >
                        <span className="text-xs font-bold text-white">{d.title}</span>
                      </div>
                      {d.origin ? (
                        <span className="rounded-lg bg-gray-50 px-2 py-1 text-xs font-medium text-gray-400">{d.origin}</span>
                      ) : null}
                    </div>
                    <ul className="mb-4 flex-1 space-y-2">
                      {d.items.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-sm text-gray-600">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-medex-red/40" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-1 text-sm font-semibold text-medex-red transition-all group-hover:gap-2">
                      {pickLocalized(
                        isAr,
                        sc?.categories_card_cta,
                        sc?.categories_card_cta_en,
                        "استكشف المسار",
                        "Explore track"
                      )}
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </Link>
                </m.div>
              )
            })}
          </div>
        )}

        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 text-center"
        >
          <Link
            href={coursesBrowseHref}
            className="inline-flex items-center gap-2 rounded-xl bg-medex-red px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-500/20 transition hover:bg-medex-red-dark"
          >
            {pickLocalized(isAr, sc?.categories_view_all, sc?.categories_view_all_en, "عرض الكل", "View all")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </m.div>
      </div>
    </section>
  )
}
