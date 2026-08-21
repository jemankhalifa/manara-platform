export type SiteContentMap = Record<string, string | undefined> | null | undefined

/**
 * Resolve CMS copy from siteContent. When a key exists in siteContent (including
 * an explicit empty string from the admin panel), that value is used and
 * placeholders are not shown.
 */
export function siteContentText(
  sc: SiteContentMap,
  key: string,
  fallback = ""
): string {
  if (sc != null && Object.prototype.hasOwnProperty.call(sc, key)) {
    const value = sc[key]
    return value == null ? "" : String(value)
  }
  return fallback
}

/** Locale-aware CMS text with optional cross-locale fallback. */
export function siteContentLocaleText(
  sc: SiteContentMap,
  locale: "ar" | "en",
  arKey: string,
  enKey: string,
  fallback = ""
): string {
  const primaryKey = locale === "ar" ? arKey : enKey
  const secondaryKey = locale === "ar" ? enKey : arKey

  if (sc != null) {
    if (Object.prototype.hasOwnProperty.call(sc, primaryKey)) {
      const value = sc[primaryKey]
      return value == null ? "" : String(value)
    }
    if (Object.prototype.hasOwnProperty.call(sc, secondaryKey)) {
      const value = sc[secondaryKey]
      return value == null ? "" : String(value)
    }
  }

  return fallback
}

/** Locale-only CMS text — never falls back to the other language. */
export function siteContentLocaleTextStrict(
  sc: SiteContentMap,
  locale: "ar" | "en",
  arKey: string,
  enKey: string
): string {
  const key = locale === "ar" ? arKey : enKey
  return siteContentText(sc, key, "").trim()
}

/** Split CMS textarea copy into paragraphs; empty string in admin clears all blocks. */
export function siteContentParagraphs(
  sc: SiteContentMap,
  locale: "ar" | "en",
  arKey: string,
  enKey: string,
  fallbackParagraphs: string[] = []
): string[] {
  const primaryKey = locale === "ar" ? arKey : enKey
  const secondaryKey = locale === "ar" ? enKey : arKey
  const configured =
    sc != null &&
    (Object.prototype.hasOwnProperty.call(sc, primaryKey) ||
      Object.prototype.hasOwnProperty.call(sc, secondaryKey))

  const text = siteContentLocaleText(sc, locale, arKey, enKey, "")
  if (configured) {
    if (!text.trim()) return []
    return text.split(/\n\n+/).map((p) => p.trim()).filter(Boolean)
  }

  return fallbackParagraphs.filter(Boolean)
}
