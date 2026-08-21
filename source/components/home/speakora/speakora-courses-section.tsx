"use client"

import Link from "next/link"
import { Loader2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { normalizeApiList } from "@/lib/api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import {
  buildSpeakoraCourseCardsFromPublished,
  parseSpeakoraCourseCardOverrides,
  parseSpeakoraHomeCourseOrder,
  SPEAKORA_COLORS,
  type SpeakoraPublishedCourse,
} from "@/lib/speakora"
import { SpeakoraIcon } from "@/components/home/speakora/speakora-icon"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"

function mapPublishedCourse(c: Record<string, unknown>): SpeakoraPublishedCourse {
  return {
    id: String(c.id ?? ""),
    slug: String(c.slug ?? ""),
    title: String(c.title ?? ""),
    titleAr: String(c.titleAr ?? c.title ?? ""),
    titleEn: String(c.titleEn ?? c.title ?? ""),
    description: String(c.description ?? ""),
    descriptionAr: String(c.descriptionAr ?? ""),
    learningOutcomes: String(c.learningOutcomes ?? ""),
    learningOutcomesAr: String(c.learningOutcomesAr ?? ""),
    level: String(c.level ?? ""),
    ageLabel: String(c.ageLabel ?? ""),
    lessonsCount: Number(c.lessonsCount ?? 0),
    chaptersCount: Number(c.chaptersCount ?? 0),
    category: c.category as SpeakoraPublishedCourse["category"],
  }
}

export function SpeakoraCoursesSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const themeReady = themeCtx?.ready ?? true
  const coursesHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)

  const title = siteContentLocaleText(sc, locale, "courses_title", "courses_title_en")
  const viewAll = isAr
    ? sc?.categories_view_all || "عرض جميع الكورسات"
    : sc?.categories_view_all_en || "View all courses"

  const { data: apiCourses, loading } = useApi(
    async () => {
      const res = await api.getCourses({ status: "PUBLISHED", limit: 50, sort: "newest" })
      if (!res.success) return res
      return { ...res, data: normalizeApiList<Record<string, unknown>>(res.data) }
    },
    { deps: [themeReady], immediate: themeReady },
  )

  const published: SpeakoraPublishedCourse[] = normalizeApiList<Record<string, unknown>>(apiCourses).map(
    mapPublishedCourse,
  )

  const overrides = parseSpeakoraCourseCardOverrides(sc?.speakora_home_course_cards_json)
  const homepageOrder = parseSpeakoraHomeCourseOrder(sc?.speakora_home_course_order_json)
  const cards = buildSpeakoraCourseCardsFromPublished(published, overrides, isAr, homepageOrder)

  return (
    <section dir={dir} className="bg-white py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-black text-[#042C24] sm:text-3xl">{title}</h2>
          <div
            className="mx-auto mt-3 h-1 w-16 rounded-full"
            style={{ backgroundColor: SPEAKORA_COLORS.gold }}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : cards.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
            {isAr ? "لا توجد كورسات منشورة بعد." : "No published courses yet."}
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <article
                key={card.id}
                className="flex min-h-[320px] flex-col rounded-3xl p-6 text-white shadow-md"
                style={{ backgroundColor: card.color }}
              >
                <SpeakoraIcon name={card.icon} className="mb-4 h-9 w-9 shrink-0 opacity-95" />
                <h3 className="text-lg font-bold leading-snug">{card.title}</h3>
                <ul className="mt-4 flex-1 space-y-2.5 text-sm text-white/90">
                  {card.bullets.map((b, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mt-0.5 shrink-0 text-[10px] opacity-90" aria-hidden>
                        ■
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                {card.level ? (
                  <p className="mt-4 text-xs font-medium text-white/75">{card.level}</p>
                ) : null}
                <Link
                  href={card.href}
                  className="mt-6 inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-bold transition hover:bg-white/90"
                  style={{ color: card.color }}
                >
                  {isAr ? "تصفح الكورس" : "Browse course"}
                </Link>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            href={coursesHref}
            className="inline-flex min-w-[240px] items-center justify-center rounded-lg border-2 border-gray-300 bg-white px-8 py-3 text-sm font-bold text-gray-700 transition hover:border-gray-400"
          >
            {viewAll}
          </Link>
        </div>
      </div>
    </section>
  )
}
