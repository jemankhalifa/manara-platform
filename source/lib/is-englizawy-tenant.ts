import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export const ENGLIZAWY_BRAND_COLOR = "#b94b7a"

export function isEnglizawyTenantHost(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  if (h.startsWith("englizawy.") || h === "englizawy.e.anmka.com") return true
  if (/^englizawy[.-]/.test(h) || h.includes(".englizawy.")) return true
  return false
}

export function isEnglizawyTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("englizawy") ||
    bn.includes("englizy") ||
    sn.includes("englizawy") ||
    sn.includes("englizy") ||
    blob.includes("englizawy") ||
    blob.includes("englizy")
  )
}

export function isEnglizawyTenant(
  cfg: BrandSlice,
  hostname?: string,
): boolean {
  if (hostname && isEnglizawyTenantHost(hostname)) return true
  return isEnglizawyTenantConfig(cfg)
}
