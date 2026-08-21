import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isAresTenantHost(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  if (h.startsWith("ares.") || h === "ares.e.anmka.com") return true
  if (/^ares[.-]/.test(h) || h.includes(".ares.")) return true
  return false
}

export function isAresTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return bn === "ares" || bn.includes("ares") || sn.includes("ares") || blob.includes("ares")
}

export function isAresTenant(
  cfg: BrandSlice,
  hostname?: string,
): boolean {
  if (hostname && isAresTenantHost(hostname)) return true
  return isAresTenantConfig(cfg)
}
