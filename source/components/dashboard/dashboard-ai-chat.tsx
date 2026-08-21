"use client"

import { useEffect, useState } from "react"
import { Bot } from "lucide-react"
import { getApiBase } from "@/lib/api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useGoalsTargetsBundleAccess } from "@/hooks/use-goals-targets-bundle-access"
import { isGoalsTargetsTenant } from "@/lib/goals-targets"
import SeraChatModal from "@/components/home/sera-chat-modal"

function getTenantHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {}
  return { "X-Tenant-Host": window.location.host }
}

export default function DashboardAiChat() {
  const themeCtx = useThemeConfigOptional()
  const featureEnabled = themeCtx?.isFeatureEnabled("ai_chat") ?? false
  const tenantHost = typeof window !== "undefined" ? window.location.host : ""
  const isGoalsTargets = isGoalsTargetsTenant(
    tenantHost,
    themeCtx?.config?.business_name,
    themeCtx?.config?.siteContent?.site_name
  )
  const { hasBundleAccess, loading: bundleLoading } = useGoalsTargetsBundleAccess()
  const [platformAiEnabled, setPlatformAiEnabled] = useState(false)
  const [open, setOpen] = useState(false)

  const aiEnabled = isGoalsTargets ? featureEnabled : platformAiEnabled

  useEffect(() => {
    if (!featureEnabled || isGoalsTargets) return
    fetch(`${getApiBase()}/settings/ai-status`, { headers: getTenantHeaders() })
      .then((r) => r.json())
      .then((json) => setPlatformAiEnabled(json?.data?.enabled === true))
      .catch(() => setPlatformAiEnabled(false))
  }, [featureEnabled, isGoalsTargets])

  if (!featureEnabled || !aiEnabled) return null
  if (isGoalsTargets && (bundleLoading || !hasBundleAccess)) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 end-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30 transition hover:scale-105 hover:bg-primary-hover max-sm:bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
        aria-label="AI Assistant"
      >
        <Bot className="h-6 w-6" />
      </button>
      <SeraChatModal open={open} onOpenChange={setOpen} variant={isGoalsTargets ? "goals-targets" : "sera"} />
    </>
  )
}
