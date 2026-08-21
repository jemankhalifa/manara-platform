export type LocalizedPlanText = {
  ar: string
  en?: string
}

const LOCALIZED_PREFIX = "__i18n__:"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function normalizeLocalized(parsed: unknown): LocalizedPlanText | null {
  if (!isRecord(parsed)) return null
  const ar = typeof parsed.ar === "string" ? parsed.ar.trim() : ""
  const en = typeof parsed.en === "string" ? parsed.en.trim() : ""
  if (!ar && !en) return null
  return { ar: ar || en, en: en || undefined }
}

export function parseLocalizedPlanText(raw?: string | null): LocalizedPlanText {
  const fallback = String(raw || "").trim()
  if (!fallback) return { ar: "", en: "" }

  const payload = fallback.startsWith(LOCALIZED_PREFIX)
    ? fallback.slice(LOCALIZED_PREFIX.length)
    : fallback

  try {
    const parsed = normalizeLocalized(JSON.parse(payload))
    if (parsed) return parsed
  } catch {
    // Keep plain string fallback for legacy values.
  }

  return { ar: fallback, en: "" }
}

export function serializeLocalizedPlanText(arRaw?: string | null, enRaw?: string | null): string {
  const ar = String(arRaw || "").trim()
  const en = String(enRaw || "").trim()
  if (!en) return ar
  return `${LOCALIZED_PREFIX}${JSON.stringify({ ar: ar || en, en })}`
}

export function pickLocalizedPlanText(raw: string | null | undefined, locale: "ar" | "en"): string {
  const parsed = parseLocalizedPlanText(raw)
  if (locale === "en") return parsed.en || parsed.ar
  return parsed.ar || parsed.en || ""
}
