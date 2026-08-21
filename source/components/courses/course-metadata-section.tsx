"use client"

import { Calendar, Clock, Users } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type Props = {
  course: {
    minAge?: number | null
    maxAge?: number | null
    ageLabel?: string | null
    level?: string | null
    duration?: number | null
    durationMinutes?: number | null
  }
  locale: string
  levelLabel?: string
  formatDuration: (minutes: number) => string
}

export function CourseMetadataSection({ course, locale, levelLabel, formatDuration }: Props) {
  const themeCtx = useThemeConfigOptional()
  const isEnabled = (k: Parameters<NonNullable<typeof themeCtx>["isCourseFieldEnabled"]>[0]) =>
    themeCtx?.isCourseFieldEnabled(k) ?? false

  const isAr = locale === "ar"
  const minutes = Number(course.durationMinutes ?? course.duration ?? 0) || 0

  const ageText = (() => {
    if (course.ageLabel?.trim()) return course.ageLabel.trim()
    if (course.minAge != null && course.maxAge != null) {
      return isAr ? `${course.minAge}–${course.maxAge} سنة` : `Ages ${course.minAge}–${course.maxAge}`
    }
    if (course.minAge != null) return isAr ? `من ${course.minAge} سنة` : `From age ${course.minAge}`
    if (course.maxAge != null) return isAr ? `حتى ${course.maxAge} سنة` : `Up to age ${course.maxAge}`
    return null
  })()

  const items: { icon: typeof Calendar; label: string; value: string }[] = []
  if (isEnabled("age") && ageText) items.push({ icon: Users, label: isAr ? "العمر" : "Age", value: ageText })
  if (isEnabled("level") && levelLabel) items.push({ icon: Calendar, label: isAr ? "المستوى" : "Level", value: levelLabel })
  if (isEnabled("duration") && minutes > 0) {
    items.push({ icon: Clock, label: isAr ? "المدة" : "Duration", value: formatDuration(minutes) })
  }

  if (items.length === 0) return null

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4">
          <item.icon className="w-5 h-5 text-primary mb-2" />
          <p className="text-xs text-gray-500">{item.label}</p>
          <p className="font-bold text-gray-900">{item.value}</p>
        </div>
      ))}
    </div>
  )
}
