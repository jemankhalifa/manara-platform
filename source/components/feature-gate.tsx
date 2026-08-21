"use client"

import type { ReactNode } from "react"
import type { TenantFeatureKey } from "@/lib/tenant-theme"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type FeatureGateProps = {
  feature: TenantFeatureKey
  children: ReactNode
  fallback?: ReactNode
}

/**
 * Renders children only when the tenant has the given feature enabled in
 * `/api/v1/tenant/config` → `enabled_features`.
 */
export function FeatureGate({ feature, children, fallback = null }: FeatureGateProps) {
  const ctx = useThemeConfigOptional()
  if (!ctx) return <>{children}</>
  if (!ctx.isFeatureEnabled(feature)) return <>{fallback}</>
  return <>{children}</>
}
