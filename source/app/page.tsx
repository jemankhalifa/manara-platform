import { headers } from "next/headers"
import { MarketingLanding } from "@/components/landing/marketing-landing"
import { MedexHeroV2Static } from "@/components/home/medex-hero-v2-static"
import { TenantHomePage } from "@/components/home/tenant-home-page"
import { getInitialTenantConfig } from "@/lib/server/tenant-config"
import { localeToDir, resolveInitialLocale } from "@/lib/server/initial-locale"
import { isDneSatTenant } from "@/lib/is-dne-sat-tenant"

function isMainMarketingHost(hostname: string): boolean {
  const h = hostname.split(":")[0].toLowerCase()
  if (h === "localhost" || h === "127.0.0.1") return true
  const base = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com").split(":")[0].toLowerCase()
  return h === base
}

export default async function Home() {
  const host = (await headers()).get("host") || ""
  const hostname = host.split(":")[0]
  if (isMainMarketingHost(hostname)) {
    return <MarketingLanding />
  }

  const config = await getInitialTenantConfig()
  const locale = resolveInitialLocale(config)
  const homeLayout = config.siteContent?.home_layout || "1"
  const heroVisible = config.sectionConfig?.hero !== false
  const dnesatTenant = isDneSatTenant(config, hostname)
  const serverHero =
    heroVisible && homeLayout === "2" && !dnesatTenant ? (
      <MedexHeroV2Static config={config} locale={locale} dir={localeToDir(locale)} />
    ) : null

  return <TenantHomePage serverHero={serverHero} />
}
