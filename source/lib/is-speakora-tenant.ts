import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

export function isSpeakoraTenantHost(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  if (h.startsWith("speakora.") || h === "speakora.e.anmka.com") return true
  if (/^speakora[.-]/.test(h) || h.includes(".speakora.")) return true
  return false
}

export function isSpeakoraTenantConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return bn.includes("speakora") || sn.includes("speakora") || blob.includes("speakora")
}

export function isSpeakoraTenant(cfg: BrandSlice, hostname?: string): boolean {
  if (hostname && isSpeakoraTenantHost(hostname)) return true
  return isSpeakoraTenantConfig(cfg)
}

/** Super-admin / API tenant row (subdomain + name). */
export function isSpeakoraTenantRecord(tenant: {
  subdomain?: string | null
  name?: string | null
  siteContent?: Record<string, string | undefined> | null
} | null | undefined): boolean {
  if (!tenant) return false
  const sub = String(tenant.subdomain || "").toLowerCase()
  if (sub.includes("speakora")) return true
  return isSpeakoraTenantConfig({
    business_name: tenant.name || undefined,
    siteContent: tenant.siteContent as BrandSlice["siteContent"],
  })
}
