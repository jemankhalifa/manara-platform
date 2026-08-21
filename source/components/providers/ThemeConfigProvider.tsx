"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import {
  DEFAULT_TENANT_THEME,
  DEFAULT_PAGE_BUILDER_CONFIG,
  DEFAULT_COURSE_FIELD_CONTROLS,
  type TenantEnabledFeatures,
  type TenantFeatureKey,
  type TenantThemeConfig,
  type CourseFieldControlKey,
} from "@/lib/tenant-theme"
import {
  resolveTenantFaviconUrl,
  resolveTenantFooterLogoUrl,
  resolveTenantNavbarLogoUrl,
} from "@/lib/tenant-branding"
import { applyStudentOnlyRegistrationForHost } from "@/lib/tenant-student-only-host"
import { applyTenantThemeToDocument } from "@/lib/apply-tenant-theme"
const ComingSoonPage = React.lazy(() =>
  import("@/components/home/coming-soon-page").then((m) => ({ default: m.ComingSoonPage }))
)
import { TENANT_THEME_REFRESH_EVENT } from "@/lib/platform-config"

export type ThemeConfigContextValue = {
  config: TenantThemeConfig
  loading: boolean
  refreshing: boolean
  ready: boolean
  error: Error | null
  refresh: () => Promise<void>
  isFeatureEnabled: (key: TenantFeatureKey) => boolean
  isCourseFieldEnabled: (key: CourseFieldControlKey) => boolean
}

export const ThemeConfigContext = createContext<ThemeConfigContextValue | null>(null)

async function fetchTenantConfig(): Promise<TenantThemeConfig> {
  const headers: Record<string, string> = {}
  if (typeof window !== "undefined") {
    headers["X-Tenant-Host"] = window.location.host
  }
  const res = await fetch("/api/v1/tenant/config", {
    cache: "no-store",
    headers,
  })
  if (!res.ok) throw new Error(`Tenant config failed: ${res.status}`)
  const data = (await res.json()) as Partial<TenantThemeConfig>
  const merged: TenantThemeConfig = {
    ...DEFAULT_TENANT_THEME,
    ...data,
    enabled_features: {
      ...DEFAULT_TENANT_THEME.enabled_features,
      ...(data.enabled_features ?? {}),
    },
    theme: {
      ...DEFAULT_TENANT_THEME.theme,
      ...(data.theme ?? {}),
    },
    siteContent: (data.siteContent ?? DEFAULT_TENANT_THEME.siteContent) as TenantThemeConfig["siteContent"],
    communityConfig: {
      ...(DEFAULT_TENANT_THEME.communityConfig ?? {}),
      ...((data.communityConfig ?? {}) as Record<string, unknown>),
    },
    pageBuilderConfig: {
      ...(DEFAULT_PAGE_BUILDER_CONFIG as any),
      ...((data.pageBuilderConfig ?? {}) as any),
    },
    sectionConfig: {
      ...DEFAULT_TENANT_THEME.sectionConfig,
      ...(data.sectionConfig ?? {}),
    },
    pageConfig: {
      ...DEFAULT_TENANT_THEME.pageConfig,
      ...(data.pageConfig ?? {}),
    },
    registrationConfig: {
      ...DEFAULT_TENANT_THEME.registrationConfig,
      ...(data.registrationConfig ?? {}),
    },
    loginConfig: {
      ...DEFAULT_TENANT_THEME.loginConfig,
      ...(data.loginConfig ?? {}),
    },
    registration_enabled: data.registration_enabled !== false,
    generalSettings: {
      ...DEFAULT_TENANT_THEME.generalSettings,
      ...(data.generalSettings ?? {}),
    },
    course_field_controls: {
      ...DEFAULT_COURSE_FIELD_CONTROLS,
      ...(data.course_field_controls ?? {}),
    },
    course_controls_allowed: data.course_controls_allowed ?? {},
    course_levels: Array.isArray(data.course_levels) ? data.course_levels : [],
    contactInquiryForms: Array.isArray(data.contactInquiryForms) ? data.contactInquiryForms : [],
    socialMedia: data.socialMedia ?? [],
    customFields: data.customFields ?? [],
    logo_url: data.logo_url ?? DEFAULT_TENANT_THEME.logo_url,
    navbar_logo_url: resolveTenantNavbarLogoUrl({
      logo_url: data.logo_url ?? DEFAULT_TENANT_THEME.logo_url,
      siteContent: (data.siteContent ?? DEFAULT_TENANT_THEME.siteContent) as Record<string, string>,
    }),
    footer_logo_url: resolveTenantFooterLogoUrl({
      logo_url: data.logo_url ?? DEFAULT_TENANT_THEME.logo_url,
      siteContent: (data.siteContent ?? DEFAULT_TENANT_THEME.siteContent) as Record<string, string>,
    }),
    favicon_url: resolveTenantFaviconUrl({
      logo_url: data.logo_url ?? DEFAULT_TENANT_THEME.logo_url,
      siteContent: (data.siteContent ?? DEFAULT_TENANT_THEME.siteContent) as Record<string, string>,
    }),
    primary_color: data.primary_color ?? DEFAULT_TENANT_THEME.primary_color,
    business_name: data.business_name ?? DEFAULT_TENANT_THEME.business_name,
    language: data.language ?? DEFAULT_TENANT_THEME.language,
    status: data.status,
    tenantRequestHost:
      typeof window !== "undefined"
        ? window.location.hostname
        : data.tenantRequestHost,
  }
  return typeof window !== "undefined"
    ? applyStudentOnlyRegistrationForHost(merged, window.location.host)
    : merged
}

export function ThemeConfigProvider({
  children,
  initialConfig,
}: {
  children: React.ReactNode
  initialConfig?: TenantThemeConfig
}) {
  const [config, setConfig] = useState<TenantThemeConfig>(initialConfig ?? DEFAULT_TENANT_THEME)
  const [loading, setLoading] = useState(!initialConfig)
  const [refreshing, setRefreshing] = useState(false)
  const [ready, setReady] = useState(Boolean(initialConfig))
  const [error, setError] = useState<Error | null>(null)
  const clientConfigSyncOnceRef = useRef(false)
  const lastVisibilityRefreshAtRef = useRef(0)

  const runRefresh = useCallback(async (background = false) => {
    if (background) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const next = await fetchTenantConfig()
      setConfig(next)
      if (next.enabled_features?.theme_toggle !== true) {
        applyTenantThemeToDocument(next)
      }
      setReady(true)
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)))
      // Keep the last known-good config to avoid flashing another tenant brand.
      setReady(true)
    } finally {
      if (background) setRefreshing(false)
      else setLoading(false)
    }
  }, [])

  const refresh = useCallback(async () => {
    await runRefresh(false)
  }, [runRefresh])

  useEffect(() => {
    const initial = initialConfig ?? DEFAULT_TENANT_THEME
    if (initial.enabled_features?.theme_toggle !== true) {
      applyTenantThemeToDocument(initial)
    }
    // If server already provided tenant config, keep it as the initial source of truth.
    // Avoid immediate client re-fetch to prevent instant config drift/flicker.
    if (initialConfig) {
      setReady(true)
      setLoading(false)
      return
    }
    void runRefresh(false)
  }, [initialConfig, runRefresh])

  // SSR can resolve the wrong tenant (proxy headers) or data may change after save — one background sync per session.
  // Re-running on every `initialConfig` reference change (e.g. RSC layout refresh) duplicated `/tenant/config` work.
  useEffect(() => {
    if (!initialConfig) return
    if (clientConfigSyncOnceRef.current) return
    clientConfigSyncOnceRef.current = true
    let cancelled = false
    const id = requestAnimationFrame(() => {
      if (!cancelled) void runRefresh(true)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(id)
    }
  }, [initialConfig, runRefresh])

  useEffect(() => {
    const onRefresh = () => {
      void runRefresh(true)
    }
    window.addEventListener(TENANT_THEME_REFRESH_EVENT, onRefresh)
    return () => window.removeEventListener(TENANT_THEME_REFRESH_EVENT, onRefresh)
  }, [runRefresh])

  // After super-admin saves on another tab, picking this tab up again should reload tenant config.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return
      const path = window.location.pathname
      if (path.startsWith("/super-admin") || path.startsWith("/admin")) return
      const now = Date.now()
      if (now - lastVisibilityRefreshAtRef.current < 4000) return
      lastVisibilityRefreshAtRef.current = now
      void runRefresh(true)
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [runRefresh])

  const pathname = usePathname()

  // Re-apply tenant theme on route changes so per-route overrides
  // (e.g. money-map dark on public pages, light on admin pages) stay in sync
  // with client-side navigation. When theme_toggle is on, ThemeModeProvider owns apply.
  useEffect(() => {
    if (config.enabled_features?.theme_toggle === true) return
    applyTenantThemeToDocument(config)
  }, [pathname, config])

  const isFeatureEnabled = useCallback(
    (key: TenantFeatureKey) => {
      const f = config.enabled_features as TenantEnabledFeatures
      return f[key] === true
    },
    [config.enabled_features]
  )

  const isCourseFieldEnabled = useCallback(
    (key: CourseFieldControlKey) => {
      return config.course_field_controls?.[key] === true
    },
    [config.course_field_controls]
  )

  const value = useMemo<ThemeConfigContextValue>(
    () => ({
      config,
      loading,
      refreshing,
      ready,
      error,
      refresh,
      isFeatureEnabled,
      isCourseFieldEnabled,
    }),
    [config, loading, refreshing, ready, error, refresh, isFeatureEnabled, isCourseFieldEnabled]
  )

  const isAdminRoute = pathname?.startsWith("/super-admin") || pathname?.startsWith("/admin") || pathname?.startsWith("/dashboard")
  const isInactiveTenant = !loading && config.status && config.status !== "ACTIVE" && !isAdminRoute

  return (
    <ThemeConfigContext.Provider value={value}>
      {isInactiveTenant ? (
        <React.Suspense fallback={null}>
          <ComingSoonPage />
        </React.Suspense>
      ) : children}
    </ThemeConfigContext.Provider>
  )
}

export function useThemeConfig(): ThemeConfigContextValue {
  const ctx = useContext(ThemeConfigContext)
  if (!ctx) {
    throw new Error("useThemeConfig must be used within ThemeConfigProvider")
  }
  return ctx
}

/** Safe for optional usage outside provider (returns defaults). */
export function useThemeConfigOptional(): ThemeConfigContextValue | null {
  return useContext(ThemeConfigContext)
}

/** Safe when context is partial (e.g. editor preview) or tenant config fetch failed. */
export function resolveCourseFieldEnabled(
  ctx: ThemeConfigContextValue | null | undefined,
  key: CourseFieldControlKey
): boolean {
  if (typeof ctx?.isCourseFieldEnabled === "function") {
    return ctx.isCourseFieldEnabled(key)
  }
  return ctx?.config?.course_field_controls?.[key] === true
}
