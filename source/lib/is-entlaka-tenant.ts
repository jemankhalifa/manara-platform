import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isEntlakaTenantHost(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  return h.includes("entlaka")
}

export function isEntlakaTenantConfig(cfg: BrandSlice, host?: string): boolean {
  if (host && isEntlakaTenantHost(host)) return true
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("entlaka") ||
    bn.includes("انطلاقة") ||
    sn.includes("entlaka") ||
    sn.includes("انطلاقة") ||
    blob.includes("entlaka") ||
    blob.includes("انطلاقة")
  )
}

export function isEntlakaTenant(cfg: BrandSlice, hostname?: string): boolean {
  if (hostname && isEntlakaTenantHost(hostname)) return true
  return isEntlakaTenantConfig(cfg, hostname)
}

export const ENTLAKA_BRAND_TERMS = ["انطلاقة", "Entlaka"] as const
