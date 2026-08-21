import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isDrMohamedWaleedTenantHost(hostname: string): boolean {
  return (hostname || "").toLowerCase().includes("drmohamed-waleed")
}

export function isDrMohamedWaleedTenantConfig(cfg: BrandSlice, host?: string): boolean {
  if (host && isDrMohamedWaleedTenantHost(host)) return true
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("drmohamed-waleed") ||
    bn.includes("drmohamed waleed") ||
    blob.includes("drmohamedwaleed")
  )
}

export function shouldUseDrMohamedUploadBoost(hostname?: string): boolean {
  if (typeof window === "undefined") return false
  return isDrMohamedWaleedTenantHost(hostname || window.location.hostname)
}
