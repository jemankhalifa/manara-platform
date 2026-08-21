"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import GlobalPlansCardsSection from "@/components/subscriptions/global-plans-cards-section"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isTenantPageEnabled } from "@/lib/tenant-theme"

export default function PlansPage() {
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const themeReady = themeCtx?.ready ?? true
  const plansAllowed = isTenantPageEnabled(themeCtx?.config?.pageConfig, "plans") && (themeCtx?.isFeatureEnabled("subscriptions") ?? false)

  useEffect(() => {
    if (themeReady && !plansAllowed) router.replace("/")
  }, [themeReady, plansAllowed, router])

  if (themeReady && !plansAllowed) return null

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <GlobalPlansCardsSection />
      <Footer />
    </main>
  )
}

