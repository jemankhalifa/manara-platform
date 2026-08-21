"use client"

import { useEffect, useState } from "react"
import api from "@/lib/api"
import type { CourseLevelOption } from "@/lib/tenant-theme"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

export function useCourseLevels(enabled = true) {
  const themeCtx = useThemeConfigOptional()
  const [levels, setLevels] = useState<CourseLevelOption[]>(
    themeCtx?.config?.course_levels ?? []
  )

  useEffect(() => {
    if (!enabled) {
      setLevels([])
      return
    }
    const fromTheme = themeCtx?.config?.course_levels
    if (fromTheme?.length) {
      setLevels(fromTheme)
      return
    }
    let cancelled = false
    api.getCourseLevels().then((res) => {
      if (cancelled) return
      const list = res.success && Array.isArray(res.data) ? res.data : []
      setLevels(list)
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [enabled, themeCtx?.config?.course_levels])

  return levels
}
