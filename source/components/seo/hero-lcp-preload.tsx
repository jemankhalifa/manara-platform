import { getInitialTenantConfig } from "@/lib/server/tenant-config"
import { buildHeroLcpPreloadHref } from "@/lib/hero-lcp"
import { headers } from "next/headers"

/**
 * Preloads the tenant homepage hero image for layout v2 (MedexHeroSectionV2).
 * Rendered in <head> so the LCP image competes for bandwidth before JS hydration.
 * Only on `/` — avoids 400/unused preload on login and other routes.
 */
export async function HeroLcpPreload() {
  try {
    const pathname = (await headers()).get("x-pathname") || ""
    if (pathname && pathname !== "/") return null

    const config = await getInitialTenantConfig()
    const homeLayout = config.siteContent?.home_layout || "1"
    const heroVisible = config.sectionConfig?.hero !== false
    if (!heroVisible || homeLayout !== "2") return null

    const heroImage = (config.siteContent?.hero_image || "").trim()
    if (!heroImage) return null

    const href = buildHeroLcpPreloadHref(heroImage)
    if (!href) return null

    return (
      <link
        rel="preload"
        as="image"
        href={href}
        // @ts-expect-error fetchPriority is valid on link in modern browsers
        fetchPriority="high"
      />
    )
  } catch {
    return null
  }
}
