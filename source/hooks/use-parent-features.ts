"use client"

import { useEffect, useMemo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { filterParentNav, isParentFeatureEnabled, type ParentFeatureKey } from "@/lib/parent-features"

const PATH_FEATURE_MAP: Record<string, ParentFeatureKey> = {
  "/parent-dashboard/progress": "parent_progress",
  "/parent-dashboard/grades": "parent_grades",
  "/parent-dashboard/attendance": "parent_attendance",
  "/parent-dashboard/certificates": "parent_certificates",
  "/parent-dashboard/payments": "parent_payments",
  "/parent-dashboard/classes": "parent_upcoming_classes",
  "/parent-dashboard/notifications": "parent_notifications",
  "/parent-dashboard/reports": "parent_reports",
  "/parent-dashboard/messages": "parent_messages",
  "/parent-dashboard/support": "parent_whatsapp",
}

export function useParentFeatures() {
  const ctx = useThemeConfigOptional()
  const features = ctx?.config.enabled_features

  const navItems = useMemo(() => filterParentNav(features), [features])

  const isEnabled = (key: ParentFeatureKey) => isParentFeatureEnabled(features, key)

  return { navItems, isEnabled, features, ready: ctx?.ready ?? true }
}

export function useParentFeatureGuard(requiredFeature?: ParentFeatureKey) {
  const router = useRouter()
  const pathname = usePathname()
  const { isEnabled, ready } = useParentFeatures()

  const feature =
    requiredFeature ??
    PATH_FEATURE_MAP[pathname] ??
    (pathname === "/parent-dashboard" || pathname.startsWith("/parent-dashboard/children") || pathname.startsWith("/parent-dashboard/settings")
      ? "parent_dashboard"
      : undefined)

  useEffect(() => {
    if (!ready || !feature) return
    if (!isEnabled("parent_dashboard")) {
      router.replace("/")
      return
    }
    if (!isEnabled(feature)) {
      router.replace("/parent-dashboard")
    }
  }, [ready, feature, isEnabled, router])

  return { isEnabled, ready, feature }
}
