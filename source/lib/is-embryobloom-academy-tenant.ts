import type { TenantThemeConfig } from "@/lib/tenant-theme"

type BrandSlice = Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined

/** Matches embryobloom-academy.com, www, subdomains, and embryobloomacademy.com (no hyphen). */
export function isEmbryobloomAcademyHostname(hostname: string): boolean {
  const h = (hostname || "").toLowerCase().replace(/^www\./, "")
  if (h.includes("embryobloom-academy")) return true
  if (h.replace(/-/g, "").includes("embryobloomacademy")) return true
  return false
}

export function isEmbryobloomAcademyConfig(cfg: BrandSlice): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("embryobloom") ||
    sn.includes("embryobloom") ||
    blob.includes("embryobloomacademy")
  )
}
