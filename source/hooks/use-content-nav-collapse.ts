"use client"

import { useCallback, useEffect, useRef, useState, type RefObject } from "react"

export type NavCollapseMode = "full" | "compact" | "dense" | "menu"

type Options = {
  enabled: boolean
  /** Extra px buffer so collapse happens before overlap. */
  bufferPx?: number
  /** Measure row without trimmable items (e.g. About Us). */
  compactMeasureRef?: RefObject<HTMLElement | null>
  /** Measure row without About + tighter link padding (fits ~1079px). */
  denseMeasureRef?: RefObject<HTMLElement | null>
  /** Live logo/brand block — always visible, used to subtract fixed width. */
  logoRef?: RefObject<HTMLElement | null>
  /** Hidden clone of desktop actions (theme, language, auth). */
  actionsMeasureRef?: RefObject<HTMLElement | null>
  /** Gap between logo block and nav links in the left cluster. */
  rowGapPx?: number
}

/**
 * Collapse nav when measured link width exceeds the space left in the header row.
 * MathApex: full → compact (hide About) → dense (tighter links) → hamburger menu.
 */
export function useContentNavCollapse(
  fullMeasureRef: RefObject<HTMLElement | null>,
  {
    enabled,
    bufferPx = 0,
    compactMeasureRef,
    denseMeasureRef,
    logoRef,
    actionsMeasureRef,
    rowGapPx = 8,
  }: Options,
  deps: ReadonlyArray<unknown> = [],
) {
  const containerRef = useRef<HTMLElement | null>(null)
  const [mode, setMode] = useState<NavCollapseMode>("full")
  const [ready, setReady] = useState(!enabled)
  const [thresholdPx, setThresholdPx] = useState<number | null>(null)
  const rafRef = useRef<number | null>(null)

  const evaluate = useCallback(() => {
    if (!enabled) {
      setMode("full")
      setReady(true)
      setThresholdPx(null)
      return
    }

    const container = containerRef.current
    const fullMeasure = fullMeasureRef.current
    if (!container || !fullMeasure) return

    const containerWidth = Math.floor(container.getBoundingClientRect().width)
    const logoWidth = logoRef?.current
      ? Math.ceil(logoRef.current.getBoundingClientRect().width)
      : 0
    const actionsWidth = actionsMeasureRef?.current
      ? Math.ceil(actionsMeasureRef.current.scrollWidth)
      : 0
    const availableForNav = containerWidth - logoWidth - actionsWidth - rowGapPx - bufferPx

    const fullNavWidth = Math.ceil(fullMeasure.scrollWidth)
    const compactMeasure = compactMeasureRef?.current
    const compactNavWidth = compactMeasure ? Math.ceil(compactMeasure.scrollWidth) : fullNavWidth
    const denseMeasure = denseMeasureRef?.current
    const denseNavWidth = denseMeasure ? Math.ceil(denseMeasure.scrollWidth) : compactNavWidth

    setThresholdPx(fullNavWidth + logoWidth + actionsWidth + rowGapPx)

    if (fullNavWidth <= availableForNav) {
      setMode("full")
      setReady(true)
      return
    }

    if (compactMeasure && compactNavWidth <= availableForNav) {
      setMode("compact")
      setReady(true)
      return
    }

    if (denseMeasure && denseNavWidth <= availableForNav) {
      setMode("dense")
      setReady(true)
      return
    }

    setMode("menu")
    setReady(true)
  }, [
    enabled,
    bufferPx,
    rowGapPx,
    fullMeasureRef,
    compactMeasureRef,
    denseMeasureRef,
    logoRef,
    actionsMeasureRef,
    ...deps,
  ])

  const scheduleEvaluate = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      evaluate()
    })
  }, [evaluate])

  useEffect(() => {
    if (!enabled) return

    scheduleEvaluate()
    const container = containerRef.current
    const fullMeasure = fullMeasureRef.current
    const compactMeasure = compactMeasureRef?.current
    const denseMeasure = denseMeasureRef?.current
    const logo = logoRef?.current
    const actionsMeasure = actionsMeasureRef?.current
    const ro = new ResizeObserver(() => scheduleEvaluate())
    if (container) ro.observe(container)
    if (fullMeasure) ro.observe(fullMeasure)
    if (compactMeasure) ro.observe(compactMeasure)
    if (denseMeasure) ro.observe(denseMeasure)
    if (logo) ro.observe(logo)
    if (actionsMeasure) ro.observe(actionsMeasure)
    window.addEventListener("resize", scheduleEvaluate)
    window.visualViewport?.addEventListener("resize", scheduleEvaluate)

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      ro.disconnect()
      window.removeEventListener("resize", scheduleEvaluate)
      window.visualViewport?.removeEventListener("resize", scheduleEvaluate)
    }
  }, [
    enabled,
    scheduleEvaluate,
    fullMeasureRef,
    compactMeasureRef,
    denseMeasureRef,
    logoRef,
    actionsMeasureRef,
  ])

  const collapsed = enabled ? mode === "menu" : false

  return {
    containerRef,
    mode: enabled ? mode : "full",
    collapsed,
    hideAbout: enabled && (mode === "compact" || mode === "dense"),
    dense: enabled && mode === "dense",
    ready,
    thresholdPx,
  }
}
