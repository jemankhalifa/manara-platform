"use client"

import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { cn } from "@/lib/utils"

type AboutCtaHighlightProps = {
  variant?: "default" | "speakora"
  className?: string
}

/** Optional text block beside the about section CTA (e.g. "15 سنة خبرة"). Off until super admin enables the feature. */
export function AboutCtaHighlight({ variant = "default", className }: AboutCtaHighlightProps) {
  const { locale } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  if (!themeCtx?.isFeatureEnabled("about_cta_highlight")) return null

  const text = siteContentLocaleText(sc, locale, "about_cta_highlight_ar", "about_cta_highlight_en")
  if (!text.trim()) return null

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border bg-white px-4 py-2.5 text-sm font-bold shadow-sm",
        variant === "speakora"
          ? "border-gray-200 text-[#042C24]"
          : "border-[#E2E8F0] text-[#0F172A]",
        className,
      )}
    >
      {text}
    </span>
  )
}
