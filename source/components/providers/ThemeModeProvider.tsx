"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { usePathname } from "next/navigation"
import { applyTenantThemeToDocument } from "@/lib/apply-tenant-theme"
import { parseThemeModeSettings, readStoredThemeMode, writeStoredThemeMode, type ThemeMode } from "@/lib/theme-mode"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type ThemeModeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  toggleMode: () => void
  enabled: boolean
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null)

function isAdminLikeRoute(pathname: string): boolean {
  const adminPrefixes = [
    "/admin",
    "/super-admin",
    "/dashboard",
    "/teacher-dashboard",
    "/parent-dashboard",
    "/instructor-dashboard",
  ]
  return adminPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/"))
}

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const themeCtx = useThemeConfigOptional()
  const config = themeCtx?.config
  const pathname = usePathname() || ""
  const enabled = config?.enabled_features?.theme_toggle === true
  const themeModeSettings = parseThemeModeSettings(config?.theme ?? {})
  const defaultMode: ThemeMode =
    themeModeSettings.default_mode === "dark" ? "dark" : "light"

  const [mode, setModeState] = useState<ThemeMode>(defaultMode)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setHydrated(true)
      return
    }
    const host = typeof window !== "undefined" ? window.location.host : ""
    const stored = readStoredThemeMode(host)
    setModeState(stored ?? defaultMode)
    setHydrated(true)
  }, [enabled, defaultMode])

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next)
      if (typeof window !== "undefined" && enabled) {
        writeStoredThemeMode(window.location.host, next)
      }
    },
    [enabled]
  )

  const toggleMode = useCallback(() => {
    setMode(mode === "dark" ? "light" : "dark")
  }, [mode, setMode])

  const effectiveMode: ThemeMode =
    !enabled || isAdminLikeRoute(pathname) ? "light" : mode

  useEffect(() => {
    if (!config || !hydrated) return
    applyTenantThemeToDocument(config, { mode: effectiveMode })
  }, [config, effectiveMode, hydrated, pathname])

  const value = useMemo<ThemeModeContextValue>(
    () => ({
      mode: effectiveMode,
      setMode,
      toggleMode,
      enabled: enabled && !isAdminLikeRoute(pathname),
    }),
    [effectiveMode, setMode, toggleMode, enabled, pathname]
  )

  return (
    <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>
  )
}

export function useThemeMode(): ThemeModeContextValue {
  const ctx = useContext(ThemeModeContext)
  if (!ctx) {
    return {
      mode: "light",
      setMode: () => {},
      toggleMode: () => {},
      enabled: false,
    }
  }
  return ctx
}
