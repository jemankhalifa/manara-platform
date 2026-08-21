/** MathApex Academy tenant helpers — mathapex-academy.e.anmka.com */

export const MATHAPEX_SUBDOMAIN = "mathapex-academy"

/** Tenants that use past-exam tests (admin + public) besides MathApex branding. */
export const PAST_TESTS_SUBDOMAINS = ["mathapex-academy", "zakaria-sakr"] as const

export const MATHAPEX_RESOURCES_SLUG = "resources"
export const MATHAPEX_FURTHER_RESOURCES_SLUG = "further-resources"
/** Homepage anchor for the platform features section (مميزات nav link). */
export const MATHAPEX_PLATFORM_FEATURES_ANCHOR = "platform-features"
/** Homepage anchor for books / further resources (مصادر إضافية nav link). */
export const MATHAPEX_FURTHER_RESOURCES_ANCHOR = "further-resources"
export const MATHAPEX_BLOG_PATH = "/blog"
export const MATHAPEX_TESTS_PATH = "/tests"
/** Homepage anchor for past tests section (الاختبارات nav link). */
export const MATHAPEX_TESTS_ANCHOR = "past-tests"

export type MathapexNavLink = {
  href: string
  labelEn: string
  labelAr: string
}

/** Extra public navbar links for MathApex Academy. */
export const MATHAPEX_RESOURCE_NAV_LINKS: MathapexNavLink[] = [
  {
    href: `/#${MATHAPEX_PLATFORM_FEATURES_ANCHOR}`,
    labelEn: "Features",
    labelAr: "مميزات",
  },
  {
    href: `/#${MATHAPEX_FURTHER_RESOURCES_ANCHOR}`,
    labelEn: "Further Resources",
    labelAr: "مصادر إضافية",
  },
  {
    href: MATHAPEX_BLOG_PATH,
    labelEn: "Blog",
    labelAr: "المدونة",
  },
]

/** Navbar link for past exam papers (MathApex only). */
export const MATHAPEX_TESTS_NAV_LINK: MathapexNavLink = {
  href: MATHAPEX_TESTS_PATH,
  labelEn: "Tests",
  labelAr: "الاختبارات",
}

export function isPastTestsTenantHost(host?: string | null): boolean {
  if (!host) return false
  const h = host.toLowerCase()
  return PAST_TESTS_SUBDOMAINS.some((sub) => h.includes(sub))
}

export function isMathapexTenantHost(host?: string | null): boolean {
  if (!host) return false
  const h = host.toLowerCase()
  return h.includes(MATHAPEX_SUBDOMAIN) || h.replace(/-/g, "").includes("mathapexacademy")
}

/** Tenants allowed to use admin/public past-exam tests (MathApex + configured subdomains). */
export function isPastTestsTenant(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null
): boolean {
  if (isPastTestsTenantHost(host)) return true
  if (isMathapexTenant(host, businessName, siteName)) return true
  const blob = `${host || ""} ${businessName || ""} ${siteName || ""}`.toLowerCase()
  return blob.includes("zakaria-sakr") || (blob.includes("zakaria") && blob.includes("sakr"))
}

export function isMathapexTenant(
  host?: string | null,
  businessName?: string | null,
  siteName?: string | null
): boolean {
  if (isMathapexTenantHost(host)) return true
  const blob = `${host || ""} ${businessName || ""} ${siteName || ""}`.toLowerCase()
  return blob.includes("mathapex") || blob.includes("math apex")
}

export function mathapexNavLabel(link: MathapexNavLink, locale: string): string {
  return locale === "ar" ? link.labelAr : link.labelEn
}

/** Smooth-scroll to a homepage section when already on `/`. */
export function handleMathapexHashNavClick(
  href: string,
  e: { preventDefault: () => void }
): boolean {
  if (typeof window === "undefined" || !href.startsWith("/#")) return false
  if (window.location.pathname !== "/") return false
  const id = href.slice(2)
  const el = document.getElementById(id)
  if (!el) return false
  e.preventDefault()
  el.scrollIntoView({ behavior: "smooth", block: "start" })
  window.history.replaceState(null, "", href)
  return true
}

/** MathApex uses content-width nav collapse (ResizeObserver), not a fixed breakpoint. */
export const MATHAPEX_NAV_CONTENT_COLLAPSE = true

/** Default locale for MathApex Academy (English); Arabic available via language switcher. */
export const MATHAPEX_DEFAULT_LOCALE = "en" as const
