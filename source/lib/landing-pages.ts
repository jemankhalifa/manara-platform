/** Slug for the landing PAGE whose body is rendered from homepage services config. */
export const SERVICES_LANDING_PAGE_SLUG = "services"

export function isServicesLandingPageSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "")
  return normalized === SERVICES_LANDING_PAGE_SLUG
}
