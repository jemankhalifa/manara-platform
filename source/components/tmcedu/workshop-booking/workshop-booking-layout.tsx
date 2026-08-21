"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isTmceduTenant, isTmceduTenantHost, TMCEDU_COLORS } from "@/lib/tmcedu"

type WorkshopBookingLayoutProps = {
  children: ReactNode
  className?: string
}

export function WorkshopBookingLayout({ children, className }: WorkshopBookingLayoutProps) {
  const router = useRouter()
  const { dir } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const [tmceduHost, setTmceduHost] = useState(false)

  const tmceduTenant =
    tmceduHost ||
    isTmceduTenant(
      themeCtx?.config?.tenantRequestHost,
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )

  useEffect(() => {
    if (typeof window !== "undefined") {
      setTmceduHost(isTmceduTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!tmceduTenant) {
      router.replace("/")
    }
  }, [themeCtx, themeCtx?.loading, tmceduTenant, router])

  if (!themeCtx || themeCtx.loading || !tmceduTenant) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#eef6fc" }}>
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: TMCEDU_COLORS.cyan }} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" dir={dir} style={{ backgroundColor: "#eef6fc" }}>
      <Navbar />
      <main className={`flex-1 ${className ?? ""}`}>{children}</main>
      <Footer />
    </div>
  )
}
