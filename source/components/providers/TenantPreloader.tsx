"use client"

import { usePathname } from "next/navigation"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

function isPublicRoute(pathname: string | null): boolean {
  if (!pathname) return true
  return !(
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/instructor-dashboard") ||
    pathname.startsWith("/teacher-dashboard")
  )
}

export function TenantPreloader({ children }: { children: React.ReactNode }) {
  const themeCtx = useThemeConfigOptional()
  const pathname = usePathname()
  const isPublic = isPublicRoute(pathname)

  if (!themeCtx) return <>{children}</>

  // Only block when tenant config is genuinely unavailable — never hide SSR content
  // during background refresh or the brief startup window (was delaying LCP ~1s+).
  const shouldBlock = isPublic && !themeCtx.ready

  if (!shouldBlock) return <>{children}</>

  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-full border-2 border-gray-200 border-t-gray-500 animate-spin" />
        <div className="h-2 w-40 rounded bg-gray-100 animate-pulse" />
      </div>
    </div>
  )
}
