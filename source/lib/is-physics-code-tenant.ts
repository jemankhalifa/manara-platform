import type { PageConfig, TenantThemeConfig } from "@/lib/tenant-theme"
import { isTenantPageEnabled } from "@/lib/tenant-theme"
import { getDashboardPath } from "@/lib/utils"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

/**
 * Physics Code (physics-code.e.anmka.com) uses multi-level category hub pages:
 * each category links to `/categories/:slug` so deeper subcategories appear as a list
 * before users reach course listings.
 */
export function isPhysicsCodeTenant(
  hostname: string,
  cfg?: BrandSlice & { tenantRequestHost?: string }
): boolean {
  const resolvedHost = (hostname || cfg?.tenantRequestHost || "").toLowerCase()
  if (resolvedHost.includes("physics-code")) return true
  if (cfg) {
    const bn = (cfg.business_name || "").toLowerCase()
    const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
    const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
    if (
      bn.includes("physics-code") ||
      bn.includes("physics code") ||
      sn.includes("physics-code") ||
      sn.includes("physics code") ||
      blob.includes("physicscode")
    ) {
      return true
    }
  }
  return false
}

/**
 * After login/register, Physics Code students land on the public home page instead of `/dashboard`.
 * Staff roles (admin, instructor, etc.) keep their usual dashboard paths.
 */
export function getPostAuthLandingPath(
  role?: string,
  hostname = "",
  cfg?: BrandSlice & { tenantRequestHost?: string },
): string {
  if (isPhysicsCodeTenant(hostname, cfg)) {
    const r = (role || "student").toLowerCase()
    if (r === "student") return "/"
  }
  return getDashboardPath(role)
}

/** Map generic student dashboard redirects to home on Physics Code. */
export function normalizePhysicsCodeStudentRedirect(
  redirectTo: string | null | undefined,
  role: string | undefined,
  hostname = "",
  cfg?: BrandSlice & { tenantRequestHost?: string },
): string | null {
  if (!redirectTo) return null
  if (
    isPhysicsCodeTenant(hostname, cfg) &&
    (role || "student").toLowerCase() === "student" &&
    (redirectTo === "/dashboard" || redirectTo === "/dashboard/")
  ) {
    return "/"
  }
  return redirectTo
}

/** Subcategory / category nav: hub page vs course filter. When the courses listing page is disabled, always use `/categories/:slug`. */
export function categoryBrowseHref(
  slug: string,
  useCategoryHub: boolean,
  pageConfig?: Partial<PageConfig>,
): string {
  const enc = encodeURIComponent(slug)
  const hub = useCategoryHub || !isTenantPageEnabled(pageConfig, "courses")
  return hub ? `/categories/${enc}` : `/courses?category=${enc}`
}
