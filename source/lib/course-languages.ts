/** ISO-ish codes stored comma-separated on Course.language (EmbryoBloom). */
export const COURSE_LANGUAGE_OPTIONS = [
  { code: "ar", labelAr: "العربية", labelEn: "Arabic" },
  { code: "en", labelAr: "الإنجليزية", labelEn: "English" },
  { code: "fr", labelAr: "الفرنسية", labelEn: "French" },
] as const

export type CourseLanguageCode = (typeof COURSE_LANGUAGE_OPTIONS)[number]["code"]

const ORDER = COURSE_LANGUAGE_OPTIONS.map((o) => o.code)

function sortCodes(codes: string[]): string[] {
  return [...new Set(codes.map((c) => c.trim().toLowerCase()).filter(Boolean))].sort(
    (a, b) => ORDER.indexOf(a as CourseLanguageCode) - ORDER.indexOf(b as CourseLanguageCode)
  )
}

/** Parse stored value: "ar,en" or legacy single "ar". */
export function parseCourseLanguageCodes(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return ["ar"]
  const parts = raw
    .split(/[,;/|]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  const known = parts.filter((p) => ORDER.includes(p as CourseLanguageCode))
  if (known.length) return sortCodes(known)
  return sortCodes([parts[0] || "ar"])
}

export function serializeCourseLanguageCodes(codes: string[]): string {
  const sorted = sortCodes(codes)
  return sorted.length ? sorted.join(",") : "ar"
}

export function formatCourseLanguagesDisplay(raw: string | null | undefined, localeIsAr: boolean): string {
  const codes = parseCourseLanguageCodes(raw)
  const labels = codes.map((code) => {
    const opt = COURSE_LANGUAGE_OPTIONS.find((o) => o.code === code)
    if (opt) return localeIsAr ? opt.labelAr : opt.labelEn
    return code.toUpperCase()
  })
  return labels.join(localeIsAr ? " · " : " · ")
}

export function formatCourseUpdatedLabel(raw: string | null | undefined, localeIsAr: boolean): string {
  if (!raw?.trim()) return "—"
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleDateString(localeIsAr ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}
