import { isManaraInstituteTenantHost } from "@/lib/is-manara-institute-tenant"

export type CurrencyLocale = "ar" | "en"

/** Locale-specific currency labels for Manara Institute (ISO code → display). */
export const MANARA_CURRENCY_LABELS: Record<string, { ar: string; en: string }> = {
  EGP: { ar: "ج.م", en: "EGP" },
  SDG: { ar: "ج.س", en: "SDG" },
  USD: { ar: "دولار", en: "USD" },
  SAR: { ar: "ر.س", en: "SAR" },
  AED: { ar: "د.إ", en: "AED" },
  EUR: { ar: "يورو", en: "EUR" },
  GBP: { ar: "جنيه إسترليني", en: "GBP" },
}

export function resolveCurrencyLocale(explicit?: CurrencyLocale): CurrencyLocale {
  if (explicit === "ar" || explicit === "en") return explicit
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang?.toLowerCase()
    if (lang === "ar") return "ar"
  }
  return "en"
}

export function isManaraCurrencyContext(hostname?: string): boolean {
  if (hostname) return isManaraInstituteTenantHost(hostname)
  if (typeof window !== "undefined") {
    return isManaraInstituteTenantHost(window.location.hostname)
  }
  return false
}

export function getManaraCurrencyLabel(
  currencyCode: string,
  locale?: CurrencyLocale
): string {
  const code = (currencyCode || "USD").toUpperCase()
  const loc = resolveCurrencyLocale(locale)
  const entry = MANARA_CURRENCY_LABELS[code]
  if (!entry) return code
  return loc === "ar" ? entry.ar : entry.en
}

export function getCourseCurrencyOptionLabel(
  value: string,
  locale: CurrencyLocale,
  isManara: boolean,
  fallbackLabel: string
): string {
  if (!isManara) return fallbackLabel
  const code = value.toUpperCase()
  const ar = MANARA_CURRENCY_LABELS[code]?.ar ?? code
  const en = MANARA_CURRENCY_LABELS[code]?.en ?? code
  return locale === "ar" ? `${code} — ${ar}` : `${code} — ${en}`
}
