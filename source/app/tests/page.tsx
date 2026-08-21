"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isPastTestsTenant, isPastTestsTenantHost } from "@/lib/mathapex"
import { MathapexTestsPage } from "@/components/mathapex/mathapex-tests-page"

export default function TestsPage() {
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const [host, setHost] = useState("")

  useEffect(() => {
    if (typeof window !== "undefined") setHost(window.location.hostname)
  }, [])

  const pastTestsTenant = isPastTestsTenant(
    host,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  ) || isPastTestsTenantHost(host)

  useEffect(() => {
    if (host && themeCtx?.ready && !pastTestsTenant) {
      router.replace("/")
    }
  }, [host, themeCtx?.ready, pastTestsTenant, router])

  if (!host || (themeCtx?.ready && !pastTestsTenant)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0F172A]">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        </div>
      }
    >
      <MathapexTestsPage />
    </Suspense>
  )
}
