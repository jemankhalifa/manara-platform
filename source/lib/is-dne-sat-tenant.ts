import { DNESAT_TENANT_SKIN_ENABLED } from "@/lib/dnesat"
import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isDneSatTenantHost(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  if (!h) return false
  if (h === "dnesat.com" || h.endsWith(".dnesat.com")) return true
  if (h.startsWith("dne-sat-academy.") || h.includes("dne-sat-academy.")) return true
  if (h.startsWith("dnesat.") || h.includes(".dnesat.")) return true
  const compact = h.replace(/[^a-z0-9]/g, "")
  if (compact.includes("dnesatacademy") || compact.includes("dnesat")) return true
  return false
}

export function isDneSatTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("dne sat") ||
    bn.includes("dnesat") ||
    sn.includes("dne sat") ||
    sn.includes("dnesat") ||
    blob.includes("dnesat") ||
    blob.includes("dnesatacademy")
  )
}

export function isDneSatTenant(cfg: BrandSlice, hostname?: string): boolean {
  if (hostname && isDneSatTenantHost(hostname)) return true
  return isDneSatTenantConfig(cfg)
}

/** True when the custom dnesat.com marketing skin should override public pages. */
export function isDnesatTenantSkinActive(cfg: BrandSlice, hostname?: string): boolean {
  if (!DNESAT_TENANT_SKIN_ENABLED) return false
  return isDneSatTenant(cfg, hostname)
}

/** Super-admin / API tenant row (subdomain + name). */
export function isDneSatTenantRecord(tenant: {
  subdomain?: string | null
  name?: string | null
  siteContent?: Record<string, string | undefined> | null
} | null | undefined): boolean {
  if (!tenant) return false
  const sub = String(tenant.subdomain || "").toLowerCase()
  if (sub.includes("dne-sat") || sub.includes("dnesat")) return true
  return isDneSatTenantConfig({
    business_name: tenant.name || undefined,
    siteContent: tenant.siteContent as BrandSlice["siteContent"],
  })
}
