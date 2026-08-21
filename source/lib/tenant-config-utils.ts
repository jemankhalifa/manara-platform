import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { DEFAULT_TENANT_THEME } from "@/lib/tenant-theme"
import { mergeTenantConfig } from "@/lib/merge-tenant-config"

/** True when config matches the platform fallback (SSR miss or unknown host). */
export function isPlatformDefaultConfig(config: TenantThemeConfig): boolean {
  return (
    config.business_name === DEFAULT_TENANT_THEME.business_name &&
    config.logo_url === DEFAULT_TENANT_THEME.logo_url &&
    !config.contactEmail &&
    !config.description
  )
}

function countSiteContentOverrides(config: TenantThemeConfig): number {
  return Object.keys(config.siteContent).filter(
    (key) =>
      config.siteContent[key] &&
      config.siteContent[key] !== DEFAULT_TENANT_THEME.siteContent[key]
  ).length
}

/** Merge incoming API config without dropping richer SSR / prior tenant data. */
export function preferRicherTenantConfig(
  current: TenantThemeConfig,
  incoming: TenantThemeConfig
): TenantThemeConfig {
  const currentIsTenant = !isPlatformDefaultConfig(current)
  const incomingIsDefault = isPlatformDefaultConfig(incoming)

  if (currentIsTenant && incomingIsDefault) {
    return current
  }

  const merged = mergeTenantConfig(incoming as unknown as Record<string, unknown>)
  const siteContent = { ...merged.siteContent }

  for (const [key, value] of Object.entries(current.siteContent)) {
    if (!value) continue
    const defaultVal = DEFAULT_TENANT_THEME.siteContent[key]
    const mergedVal = merged.siteContent[key]
    if (value !== defaultVal && (!mergedVal || mergedVal === defaultVal)) {
      siteContent[key] = value
    }
  }

  const currentRichness = countSiteContentOverrides(current)
  const mergedRichness = countSiteContentOverrides({ ...merged, siteContent })

  if (currentRichness > mergedRichness && currentIsTenant) {
    return {
      ...merged,
      siteContent,
      business_name: current.business_name || merged.business_name,
      primary_color: current.primary_color || merged.primary_color,
      contactEmail: current.contactEmail ?? merged.contactEmail,
      contactPhone: current.contactPhone ?? merged.contactPhone,
      logo_url: current.logo_url || merged.logo_url,
    }
  }

  return { ...merged, siteContent }
}
