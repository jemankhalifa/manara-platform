"use client"

import React from "react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import type { MarketingPageKey, PageBuilderBlock } from "@/lib/tenant-theme"
import { PageBuilderRenderer } from "@/components/page-builder/page-builder-renderer"

export function MarketingPageBuilderSlot({
  pageKey,
  children,
}: {
  pageKey: MarketingPageKey
  children: React.ReactNode
}) {
  const themeCtx = useThemeConfigOptional()
  const blocks = (themeCtx?.config?.pageBuilderConfig?.pages?.[pageKey]?.blocks || []) as PageBuilderBlock[]
  const enabledBlocks = Array.isArray(blocks) ? blocks.filter((b) => b && b.enabled !== false) : []

  if (enabledBlocks.length > 0) {
    return <PageBuilderRenderer blocks={enabledBlocks} />
  }

  return <>{children}</>
}

