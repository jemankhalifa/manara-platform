export type EventLocationMode = "PLATFORM" | "GOOGLE_MAPS" | "ONLINE" | "TEXT"

export function parseEventGalleryImages(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
  } catch {
    return []
  }
}

export function stringifyEventGalleryImages(urls: string[]): string | null {
  const list = urls.map((u) => u.trim()).filter(Boolean)
  return list.length > 0 ? JSON.stringify(list) : null
}

/** Normalize Google Maps share links for opening in a new tab. */
export function normalizeGoogleMapsUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function isGoogleMapsUrl(url: string): boolean {
  const u = url.toLowerCase()
  return (
    u.includes("google.com/maps") ||
    u.includes("maps.google.") ||
    u.includes("goo.gl/maps") ||
    u.includes("maps.app.goo.gl")
  )
}

export function locationModeLabel(mode: string, isAr: boolean): string {
  switch (mode) {
    case "PLATFORM":
      return isAr ? "موقع المنصة" : "Platform location"
    case "GOOGLE_MAPS":
      return isAr ? "رابط خرائط جوجل" : "Google Maps link"
    case "ONLINE":
      return isAr ? "أونلاين" : "Online"
    default:
      return isAr ? "نص مخصص" : "Custom text"
  }
}
