"use client"

import { useMemo } from "react"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"

type BundleAccessResponse = {
  hasAccess?: boolean
  accessType?: "guest" | "trial" | "subscription" | "expired_trial" | "admin"
  trialEndsAt?: string | null
}

/** Goals Targets: server-side bundle access (trial or paid subscription). */
export function useGoalsTargetsBundleAccess() {
  const themeCtx = useThemeConfigOptional()
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const isGoalsTargets = useMemo(
    () =>
      isGoalsTargetsTenant(
        tenantHost,
        themeCtx?.config?.business_name,
        themeCtx?.config?.siteContent?.site_name
      ),
    [tenantHost, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name]
  )

  const { data, loading } = useApi<BundleAccessResponse>(
    () => api.getPublicRecommendations({ limit: 1 }),
    { immediate: isGoalsTargets, deps: [isGoalsTargets] }
  )

  return {
    isGoalsTargets,
    hasBundleAccess: Boolean(data?.hasAccess),
    accessType: data?.accessType ?? "guest",
    trialEndsAt: data?.trialEndsAt ?? null,
    loading: isGoalsTargets && loading,
  }
}
