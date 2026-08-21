import type { CourseLevelOption } from "@/lib/tenant-theme"

export function getCourseLevelLabel(
  slug: string | null | undefined,
  levels: CourseLevelOption[] | undefined,
  locale: "ar" | "en" = "en"
): string {
  if (!slug) return ""
  const row = levels?.find((l) => l.slug === slug)
  if (!row) return slug
  if (locale === "ar" && row.nameAr?.trim()) return row.nameAr.trim()
  return row.name
}

export function buildCourseLevelLabelMap(
  levels: CourseLevelOption[] | undefined,
  locale: "ar" | "en" = "en"
): Record<string, string> {
  const map: Record<string, string> = {}
  for (const level of levels ?? []) {
    map[level.slug] =
      locale === "ar" && level.nameAr?.trim() ? level.nameAr.trim() : level.name
  }
  return map
}

export function slugifyCourseLevel(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\w\u0600-\u06FF-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}
