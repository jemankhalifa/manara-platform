"use client"

import { useMemo } from "react"
import { m } from "framer-motion"
import { ArrowLeft, GraduationCap } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleTextStrict } from "@/lib/site-content-text"
import { MathapexCourseCard } from "@/components/mathapex/mathapex-course-card"
import { mapApiCourseToMathapexItem } from "@/components/mathapex/mathapex-course-types"
import {
  mathapexBtnPrimary,
  mathapexContainer,
  mathapexHeading,
  mathapexSection,
  mathapexSubheading,
} from "@/lib/mathapex-theme"

export function MathapexCoursesSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const { data: apiCourses, loading } = useApi(() =>
    api.getCourses({ limit: 6, sort: "popular", status: "PUBLISHED" })
  )
  const { data: subscriptionStatus } = useApi(() => api.getMySubscriptionStatus(), { immediate: true })
  const hasGlobalAccess = Boolean((subscriptionStatus as { hasGlobal?: boolean })?.hasGlobal)

  const courses = useMemo(() => {
    if (!apiCourses || !Array.isArray(apiCourses)) return []
    return apiCourses.map((c) => mapApiCourseToMathapexItem(c as Record<string, unknown>))
  }, [apiCourses])

  const coursesHeading =
    siteContentLocaleTextStrict(sc, locale, "courses_title", "courses_title_en") ||
    (isAr ? "الكورسات المتاحة" : "Available courses")
  const coursesSubtitle =
    siteContentLocaleTextStrict(sc, locale, "courses_subtitle", "courses_subtitle_en") ||
    (isAr
      ? "استكشف مجموعة واسعة من الدورات في الرياضيات تناسب جميع الأنظمة التعليمية"
      : "Explore a wide range of math courses for every curriculum")

  return (
    <section className={`${mathapexSection} bg-neutral-50 py-16 sm:py-20 lg:py-24`}>
      <div className={`${mathapexContainer} relative`}>
        <div className="mb-12 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end lg:mb-14">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
          >
            <h2 className={`${mathapexHeading} mb-3`}>
              {coursesHeading}
            </h2>
            {coursesSubtitle ? (
              <p className={`max-w-2xl ${mathapexSubheading}`}>{coursesSubtitle}</p>
            ) : null}
          </m.div>

          <m.div
            initial={{ opacity: 0, x: isAr ? -20 : 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Button asChild className={`group h-12 px-7 text-sm ${mathapexBtnPrimary}`}>
              <Link href="/courses" className="flex items-center gap-2">
                {isAr ? "عرض جميع الدورات" : "View all courses"}
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              </Link>
            </Button>
          </m.div>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            <div className="col-span-full flex justify-center py-16">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-medex-red border-t-transparent" />
            </div>
          ) : courses.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white py-16 text-center">
              <GraduationCap className="mb-4 h-10 w-10 text-neutral-400" />
              <p className="text-lg font-semibold text-black">
                {isAr ? "لا توجد دورات متاحة حالياً" : "No courses available yet"}
              </p>
            </div>
          ) : (
            courses.map((course, i) => (
              <m.div
                key={course.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
              >
                <MathapexCourseCard course={course} hasGlobalAccess={hasGlobalAccess} />
              </m.div>
            ))
          )}
        </div>

        {courses.length > 0 ? (
          <m.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mt-10 text-center text-sm text-neutral-500"
          >
            {isAr ? `عرض ${courses.length} دورة متاحة` : `Showing ${courses.length} available courses`}
          </m.p>
        ) : null}
      </div>
    </section>
  )
}
