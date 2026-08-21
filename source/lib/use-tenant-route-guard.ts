"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isTenantPageEnabled, type PageConfig, type TenantFeatureKey } from "@/lib/tenant-theme"

/**
 * Redirects when the current tenant has disabled a public page (and optional feature).
 * Uses only the loaded tenant config — safe for multi-tenant SaaS; no cross-tenant side effects.
 */
export function useTenantRouteGuard(
  pageKey: keyof PageConfig,
  featureKey?: TenantFeatureKey,
  redirectTo = "/",
) {
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const ready = themeCtx?.ready ?? true
  const pageOk = isTenantPageEnabled(themeCtx?.config?.pageConfig, pageKey)
  const featureOk = featureKey ? (themeCtx?.isFeatureEnabled(featureKey) ?? true) : true
  const allowed = pageOk && featureOk

  useEffect(() => {
    if (ready && !allowed) router.replace(redirectTo)
  }, [ready, allowed, router, redirectTo])

  return { ready, allowed }
}
