"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

export function useGamificationAdminGuard() {
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("gamification") ?? false

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  return { enabled, loading: themeCtx?.loading ?? true }
}
