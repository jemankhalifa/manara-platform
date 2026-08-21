import { headers } from "next/headers"
import { DEFAULT_PAGE_BUILDER_CONFIG, DEFAULT_TENANT_THEME, type TenantThemeConfig } from "@/lib/tenant-theme"
import { applyStudentOnlyRegistrationForHost } from "@/lib/tenant-student-only-host"
import { isMathapexTenantHost } from "@/lib/mathapex"
import {
  resolveTenantFaviconUrl,
  resolveTenantFooterLogoUrl,
  resolveTenantNavbarLogoUrl,
} from "@/lib/tenant-branding"

/** Strip port and first comma-separated host (e.g. X-Forwarded-Host lists). */
function stripHostPort(value: string): string {
  return value.split(",")[0].trim().replace(/:\d+$/, "")
}

/**
 * Resolves which hostname should drive tenant lookup for `/api/v1/tenant/config`.
 * Some reverse proxies set `x-forwarded-host` to the apex (e.anmka.com) while `host`
 * still carries the tenant vhost (money-map.e.anmka.com). Preferring the tenant
 * subdomain avoids loading the default tenant config on tenant sites.
 */
export function resolveTenantHostnameFromHeaders(
  getHeader: (name: string) => string | null | undefined
): string {
  const explicit = getHeader("x-tenant-host")
  if (explicit) return stripHostPort(explicit).toLowerCase()

  const host = stripHostPort(getHeader("host") || "")
  const forwarded = stripHostPort(getHeader("x-forwarded-host") || "")
  const base = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com")
    .toLowerCase()
    .replace(/:\d+$/, "")
  const baseLabels = base.split(".").filter(Boolean).length

  const labelCount = (h: string) => h.toLowerCase().split(".").filter(Boolean).length
  const hostLower = host.toLowerCase()
  const hostLooksLikeTenantSubdomain =
    host &&
    labelCount(host) > baseLabels &&
    hostLower.endsWith("." + base)

  if (hostLooksLikeTenantSubdomain) return hostLower
  if (forwarded) return forwarded.toLowerCase()
  return (hostLower || forwarded.toLowerCase()).replace(/^\.+/, "")
}

function getBackendUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL
  if (envUrl) return envUrl
  return "https://e.anmka.com/api"
}

function buildConfig(raw: Record<string, unknown>): TenantThemeConfig {
  const logoUrl = (raw.logo_url as string) || DEFAULT_TENANT_THEME.logo_url
  const siteContent = ((raw.siteContent as TenantThemeConfig["siteContent"]) ??
    DEFAULT_TENANT_THEME.siteContent)
  const partial = { logo_url: logoUrl, siteContent }

  return {
    logo_url: logoUrl,
    navbar_logo_url: resolveTenantNavbarLogoUrl(partial),
    footer_logo_url: resolveTenantFooterLogoUrl(partial),
    favicon_url: resolveTenantFaviconUrl(partial),
    primary_color: (raw.primary_color as string) || DEFAULT_TENANT_THEME.primary_color,
    business_name: (raw.business_name as string) || DEFAULT_TENANT_THEME.business_name,
    enabled_features: {
      ...DEFAULT_TENANT_THEME.enabled_features,
      ...((raw.enabled_features as object) || {}),
    },
    theme: {
      ...DEFAULT_TENANT_THEME.theme,
      ...((raw.theme as object) || {}),
    },
    language: (raw.language as string) || DEFAULT_TENANT_THEME.language,
    socialMedia: (raw.socialMedia as TenantThemeConfig["socialMedia"]) || [],
    whatsapp: raw.whatsapp as string | undefined,
    address: raw.address as string | undefined,
    contactPhone: raw.contactPhone as string | undefined,
    contactEmail: raw.contactEmail as string | undefined,
    siteContent: siteContent,
    communityConfig: {
      ...(DEFAULT_TENANT_THEME.communityConfig || {}),
      ...(((raw.communityConfig as object) || {}) as object),
    },
    pageBuilderConfig: {
      ...(DEFAULT_PAGE_BUILDER_CONFIG as object),
      ...(((raw.pageBuilderConfig as object) || {}) as object),
    } as any,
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
    registration_enabled: raw.registration_enabled !== false,
    customFields: (raw.customFields as TenantThemeConfig["customFields"]) || [],
    generalSettings: {
      ...DEFAULT_TENANT_THEME.generalSettings,
      ...((raw.generalSettings as object) || {}),
    },
    course_field_controls: {
      ...DEFAULT_TENANT_THEME.course_field_controls,
      ...((raw.course_field_controls as object) || {}),
    },
    course_controls_allowed: {
      ...(DEFAULT_TENANT_THEME.course_controls_allowed || {}),
      ...((raw.course_controls_allowed as object) || {}),
    },
    course_levels: Array.isArray(raw.course_levels)
      ? (raw.course_levels as TenantThemeConfig["course_levels"])
      : [],
    contactInquiryForms: Array.isArray(raw.contactInquiryForms)
      ? (raw.contactInquiryForms as TenantThemeConfig["contactInquiryForms"])
      : [],
    description: raw.description as string | undefined,
    status: (raw.status as string) || "ACTIVE",
  }
}

export async function getTenantConfigForHost(host: string): Promise<TenantThemeConfig> {
  const backendUrl = getBackendUrl()
  const res = await fetch(`${backendUrl}/tenant/config`, {
    headers: {
      "X-Tenant-Host": host,
    },
    next: { revalidate: 0 },
  })

  if (res.ok) {
    const data = await res.json()
    if (data.success !== false) {
      const raw = data.data || data
      return applyStudentOnlyRegistrationForHost(
        {
          ...buildConfig(raw),
          tenantRequestHost: host,
          generalSettings: {
            ...DEFAULT_TENANT_THEME.generalSettings,
            ...((raw.generalSettings as object) || {}),
            ...(isMathapexTenantHost(host)
              ? { default_language: "en" as const, enabled_languages: { ar: true, en: true, fr: false, tr: false } }
              : {}),
          },
        },
        host
      )
    }
  }

  if (res.status === 403) {
    const errData = await res.json().catch(() => null)
    const isInactive =
      errData?.message?.toLowerCase().includes("inactive") ||
      errData?.message?.includes("غير نشطة")
    if (isInactive) {
      return applyStudentOnlyRegistrationForHost(
        { ...DEFAULT_TENANT_THEME, status: "INACTIVE", tenantRequestHost: host },
        host
      )
    }
  }

  return applyStudentOnlyRegistrationForHost(
    {
      ...DEFAULT_TENANT_THEME,
      tenantRequestHost: host,
      ...(isMathapexTenantHost(host)
        ? {
            language: "en",
            generalSettings: {
              ...DEFAULT_TENANT_THEME.generalSettings,
              default_language: "en",
              enabled_languages: { ar: true, en: true, fr: false, tr: false },
            },
          }
        : {}),
    },
    host
  )
}

export async function getInitialTenantConfig(): Promise<TenantThemeConfig> {
  try {
    const h = await headers()
    const host = resolveTenantHostnameFromHeaders((name) => h.get(name))
    if (!host) return DEFAULT_TENANT_THEME
    return await getTenantConfigForHost(host)
  } catch (error) {
    console.error("Failed to resolve initial tenant config:", error)
    return DEFAULT_TENANT_THEME
  }
}
