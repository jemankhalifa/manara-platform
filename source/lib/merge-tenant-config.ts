import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { DEFAULT_TENANT_THEME } from "@/lib/tenant-theme"

/** Merge raw tenant config API payload with defaults. */
export function mergeTenantConfig(raw: Record<string, unknown>): TenantThemeConfig {
  const rawTheme = (raw.theme as Record<string, unknown> | undefined) || {}
  const primaryColor =
    (raw.primary_color as string) ||
    (rawTheme.primary_color as string) ||
    DEFAULT_TENANT_THEME.primary_color
  const mergedTheme = {
    ...DEFAULT_TENANT_THEME.theme,
    ...rawTheme,
  }
  const usesCustomPrimary =
    primaryColor.toLowerCase() !== DEFAULT_TENANT_THEME.primary_color.toLowerCase()
  const defaultAccent = DEFAULT_TENANT_THEME.theme.accent_color.toLowerCase()
  const pickBrandColor = (value: string | undefined) => {
    if (!value) return primaryColor
    if (usesCustomPrimary && value.toLowerCase() === defaultAccent) return primaryColor
    return value
  }

  return {
    logo_url: (raw.logo_url as string) || DEFAULT_TENANT_THEME.logo_url,
    primary_color: primaryColor,
    business_name: (raw.business_name as string) || DEFAULT_TENANT_THEME.business_name,
    enabled_features: {
      ...DEFAULT_TENANT_THEME.enabled_features,
      ...((raw.enabled_features as object) || {}),
    },
    theme: {
      ...mergedTheme,
      primary_color: (rawTheme.primary_color as string) || primaryColor,
      accent_color: pickBrandColor(rawTheme.accent_color as string | undefined),
      button_bg: pickBrandColor(rawTheme.button_bg as string | undefined),
      link_color: pickBrandColor(rawTheme.link_color as string | undefined),
    },
    language: (raw.language as string) || DEFAULT_TENANT_THEME.language,
    socialMedia: (raw.socialMedia as TenantThemeConfig["socialMedia"]) || [],
    whatsapp: raw.whatsapp as string | undefined,
    address: raw.address as string | undefined,
    contactPhone: raw.contactPhone as string | undefined,
    contactEmail: raw.contactEmail as string | undefined,
    siteContent: {
      ...DEFAULT_TENANT_THEME.siteContent,
      ...((raw.siteContent as object) || {}),
    },
    sectionConfig: {
      ...DEFAULT_TENANT_THEME.sectionConfig,
      ...((raw.sectionConfig as object) || {}),
    },
    pageConfig: {
      ...DEFAULT_TENANT_THEME.pageConfig,
      ...((raw.pageConfig as object) || {}),
    },
    registrationConfig: {
      ...DEFAULT_TENANT_THEME.registrationConfig,
      ...((raw.registrationConfig as object) || {}),
    },
    loginConfig: {
      ...DEFAULT_TENANT_THEME.loginConfig,
      ...((raw.loginConfig as object) || {}),
    },
    customFields: (raw.customFields as TenantThemeConfig["customFields"]) || [],
    generalSettings: {
      ...DEFAULT_TENANT_THEME.generalSettings,
      ...((raw.generalSettings as object) || {}),
    },
    description: raw.description as string | undefined,
    status: (raw.status as string) || "ACTIVE",
  }
}
