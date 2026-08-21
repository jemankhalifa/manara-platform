"use client"

import { CheckCircle2 } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type Props = {
  outcomes?: string[] | null
  outcomesAr?: string[] | null
  locale: string
}

export function CourseLearningOutcomesSection({ outcomes, outcomesAr, locale }: Props) {
  const themeCtx = useThemeConfigOptional()
  if (themeCtx?.isCourseFieldEnabled("learning_outcomes") !== true) return null

  const isAr = locale === "ar"
  const list = (isAr ? outcomesAr : outcomes)?.length
    ? (isAr ? outcomesAr : outcomes)!
    : (isAr ? outcomes : outcomesAr) ?? []
  const items = list.filter(Boolean)
  if (items.length === 0) return null

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">
        {isAr ? "مخرجات التعلم" : "Learning outcomes"}
      </h2>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-gray-700">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-primary mt-0.5" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
