import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { DEFAULT_TENANT_THEME } from "@/lib/tenant-theme"
import { siteContentLocaleText } from "@/lib/site-content-text"

const DEFAULT_LOGO = DEFAULT_TENANT_THEME.logo_url

function firstNonEmpty(...values: (string | undefined | null)[]): string {
  for (const value of values) {
    const trimmed = (value || "").trim()
    if (trimmed) return trimmed
  }
  return ""
}

type BrandingConfig = Pick<TenantThemeConfig, "logo_url" | "siteContent"> | null | undefined
type BrandingLocale = "ar" | "en" | string | null | undefined

function resolveBrandingLocale(locale?: BrandingLocale): "ar" | "en" {
  return locale === "en" ? "en" : "ar"
}

export function parseTenantLogoSizePx(
  raw: string | undefined | null,
  fallback = 44,
  min = 24,
  max = 120,
): number {
  const parsed = Number.parseInt(String(raw || "").trim(), 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

/** Navbar logo: locale override → shared override → tenant logo → default. */
export function resolveTenantNavbarLogoUrl(
  config: BrandingConfig,
  locale?: BrandingLocale,
): string {
  if (!config) return DEFAULT_LOGO
  const sc = config.siteContent || {}
  const baseLogo = (config.logo_url || DEFAULT_LOGO).trim() || DEFAULT_LOGO
  const resolvedLocale = resolveBrandingLocale(locale)
  const localeLogo = siteContentLocaleText(
    sc,
    resolvedLocale,
    "navbar_logo_url",
    "navbar_logo_url_en",
    "",
  )
  const sharedLogo = firstNonEmpty(sc.navbar_logo_url, sc.navbar_logo)
  return firstNonEmpty(localeLogo, sharedLogo, baseLogo) || DEFAULT_LOGO
}

/** Footer logo: locale footer override → shared footer → locale navbar → shared navbar. */
export function resolveTenantFooterLogoUrl(
  config: BrandingConfig,
  locale?: BrandingLocale,
): string {
  if (!config) return DEFAULT_LOGO
  const sc = config.siteContent || {}
  const resolvedLocale = resolveBrandingLocale(locale)
  const localeFooter = siteContentLocaleText(
    sc,
    resolvedLocale,
    "footer_logo_url",
    "footer_logo_url_en",
    "",
  )
  const sharedFooter = firstNonEmpty(sc.footer_logo_url, sc.footer_logo)
  const localeNavbar = siteContentLocaleText(
    sc,
    resolvedLocale,
    "navbar_logo_url",
    "navbar_logo_url_en",
    "",
  )
  const sharedNavbar = firstNonEmpty(sc.navbar_logo_url, sc.navbar_logo)
  const baseLogo = (config.logo_url || DEFAULT_LOGO).trim() || DEFAULT_LOGO
  return (
    firstNonEmpty(localeFooter, sharedFooter, localeNavbar, sharedNavbar, baseLogo) ||
    DEFAULT_LOGO
  )
}

/** Favicon: explicit favicon → navbar logo (optional fallback). */
export function resolveTenantFaviconUrl(config: BrandingConfig, fallbackToNavbar = true): string {
  if (!config) return ""
  const sc = config.siteContent || {}
  const favicon = firstNonEmpty(sc.favicon_url, sc.favicon)
  if (favicon) return favicon
  return fallbackToNavbar ? resolveTenantNavbarLogoUrl(config) : ""
}

export function hasTenantNavbarLogoOverride(
  config: BrandingConfig,
  locale?: BrandingLocale,
  strictLocale = false,
): boolean {
  if (!config) return false
  const sc = config.siteContent || {}
  const resolvedLocale = resolveBrandingLocale(locale)
  if (strictLocale) {
    const key = resolvedLocale === "en" ? "navbar_logo_url_en" : "navbar_logo_url"
    return Boolean(firstNonEmpty(sc[key]))
  }
  return Boolean(firstNonEmpty(sc.navbar_logo_url, sc.navbar_logo, sc.navbar_logo_url_en))
}

export function hasTenantFooterLogoOverride(
  config: BrandingConfig,
  locale?: BrandingLocale,
  strictLocale = false,
): boolean {
  if (!config) return false
  const sc = config.siteContent || {}
  const resolvedLocale = resolveBrandingLocale(locale)
  if (strictLocale) {
    const key = resolvedLocale === "en" ? "footer_logo_url_en" : "footer_logo_url"
    return Boolean(firstNonEmpty(sc[key]))
  }
  return Boolean(
    firstNonEmpty(sc.footer_logo_url, sc.footer_logo, sc.footer_logo_url_en),
  )
}
