import type { TenantThemeConfig } from "@/lib/tenant-theme"
import type { Locale } from "@/lib/i18n"
import { isMathapexTenantHost } from "@/lib/mathapex"

const LOCALES: Locale[] = ["ar", "en", "fr", "tr"]

function isLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale)
}

/**
 * Tenant default locale for SSR — must match first paint to avoid RTL/layout CLS.
 * Client may override from localStorage after hydration.
 */
export function resolveInitialLocale(config: TenantThemeConfig): Locale {
  const enabled = config.generalSettings?.enabled_languages ?? {
    ar: true,
    en: true,
    fr: false,
    tr: false,
  }

  const enabledLocales = LOCALES.filter((code) => {
    if (code === "ar") return enabled.ar !== false
    if (code === "en") return enabled.en !== false
    if (code === "fr") return enabled.fr === true
    if (code === "tr") return enabled.tr === true
    return false
  })

  const rawDefault = String(
    config.generalSettings?.default_language ||
      config.language ||
      (config.tenantRequestHost && isMathapexTenantHost(config.tenantRequestHost) ? "en" : "ar"),
  )
  const preferred = isLocale(rawDefault) ? rawDefault : "ar"

  if (enabledLocales.includes(preferred)) return preferred
  return enabledLocales[0] ?? "ar"
}

export function localeToDir(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr"
}
