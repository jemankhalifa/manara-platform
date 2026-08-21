"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import {
  fetchPlatformAppearance,
  applyAppearanceToDocument,
  clearAppearanceCache,
} from "@/lib/platform-appearance"

/**
 * Optional layer: applies colors from legacy backend `/settings/appearance` when
 * available (e.g. admin panel), without clobbering tenant defaults on failure.
 */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  useEffect(() => {
    const isAdminRoute =
      pathname?.startsWith("/super-admin") ||
      pathname?.startsWith("/admin") ||
      pathname?.startsWith("/dashboard") ||
      pathname?.startsWith("/instructor-dashboard") ||
      pathname?.startsWith("/teacher-dashboard")

    // Public tenant pages are themed by tenant config.
    // Skip legacy appearance overlay there to avoid immediate theme drift.
    if (!isAdminRoute) return

    let cancelled = false
    fetchPlatformAppearance()
      .then((data) => {
        if (!cancelled) applyAppearanceToDocument(data)
      })
      .catch(() => {})
    const apply = () => {
      clearAppearanceCache()
      fetchPlatformAppearance()
        .then((data) => {
          if (!cancelled) applyAppearanceToDocument(data)
        })
        .catch(() => {})
    }
    window.addEventListener("appearance-update", apply)
    return () => {
      cancelled = true
      window.removeEventListener("appearance-update", apply)
    }
  }, [pathname])

  return <>{children}</>
}
