"use client"

import { useState } from "react"
import { Bot } from "lucide-react"
import { useGoalsTargetsBundleAccess } from "@/hooks/use-goals-targets-bundle-access"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import SeraChatModal from "@/components/home/sera-chat-modal"

/** Floating AI chat for Goals Targets public pages (recommendations, etc.). */
export function GoalsTargetsAiChatWidget() {
  const themeCtx = useThemeConfigOptional()
  const featureEnabled = themeCtx?.isFeatureEnabled("ai_chat") ?? false
  const { isGoalsTargets, hasBundleAccess, loading } = useGoalsTargetsBundleAccess()
  const [open, setOpen] = useState(false)

  if (!featureEnabled || !isGoalsTargets || loading || !hasBundleAccess) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] end-4 z-[55] flex h-14 w-14 items-center justify-center rounded-full bg-[#102D44] text-white shadow-lg transition hover:scale-105 hover:bg-[#081827] lg:bottom-6 lg:end-6"
        aria-label="AI Assistant"
      >
        <Bot className="h-6 w-6" />
      </button>
      <SeraChatModal open={open} onOpenChange={setOpen} variant="goals-targets" />
    </>
  )
}
