"use client"

import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type Props = {
  courseDetails?: string | null
  courseDetailsAr?: string | null
  locale: string
}

export function CourseDetailsSection({ courseDetails, courseDetailsAr, locale }: Props) {
  const themeCtx = useThemeConfigOptional()
  if (themeCtx?.isCourseFieldEnabled("details") !== true) return null

  const isAr = locale === "ar"
  const text = (isAr ? courseDetailsAr : courseDetails)?.trim() || (isAr ? courseDetails : courseDetailsAr)?.trim()
  if (!text) return null

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-3">
        {isAr ? "تفاصيل الدورة" : "Course details"}
      </h2>
      <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">{text}</div>
    </section>
  )
}
