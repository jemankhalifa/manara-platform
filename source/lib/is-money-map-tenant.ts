import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

/** Tenant branding matches Money Map (subdomain may differ in dev). */
export function isMoneyMapTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("money-map") ||
    bn.includes("money map") ||
    sn.includes("money-map") ||
    sn.includes("money map") ||
    blob.includes("moneymap")
  )
}

export function isMoneyMapTenantHost(hostname: string): boolean {
  return (hostname || "").toLowerCase().includes("money-map")
}
