"use client"

import { useEffect, useRef, useState, useMemo, useCallback, type CSSProperties } from "react"
import { cn } from "@/lib/utils"

export interface WatermarkOverlayProps {
  /** Text to repeat (e.g. user email) */
  text: string
  /** Opacity of each label (0.15–0.25 recommended) */
  opacity?: number
  /** Rotation in degrees (default -45) */
  rotationDeg?: number
  variant?: "dark" | "light"
  /** Stacking order: keep below controls (e.g. z-30) */
  zIndex?: number
  className?: string
  /** Grid density; default 3×3 covers corners, center, and mids */
  gridCols?: number
  gridRows?: number
}

/**
 * Repeating diagonal watermark grid with tamper re-mount via MutationObserver.
 * pointer-events: none — does not block video controls or clicks beneath.
 */
export default function WatermarkOverlay({
  text,
  opacity = 0.2,
  rotationDeg = -45,
  variant = "dark",
  zIndex = 25,
  className,
  gridCols = 3,
  gridRows = 3,
}: WatermarkOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [guardKey, setGuardKey] = useState(0)

  const cells = useMemo(() => {
    const out: number[] = []
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        out.push(r * gridCols + c)
      }
    }
    return out
  }, [gridCols, gridRows])

  const bumpIfRemoved = useCallback(() => {
    const el = rootRef.current
    if (!el?.parentElement) return
    const parent = el.parentElement
    if (!parent.querySelector("[data-wm-root]")) {
      setGuardKey((k) => k + 1)
    }
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el?.parentElement) return
    const parent = el.parentElement
    const obs = new MutationObserver(() => {
      requestAnimationFrame(bumpIfRemoved)
    })
    obs.observe(parent, { childList: true, subtree: false })
    return () => obs.disconnect()
  }, [bumpIfRemoved, guardKey])

  const isLight = variant === "light"
  /** Normal compositing — overlay/multiply made labels disappear on dark video / white PDF. */
  const labelStyle: CSSProperties = {
    opacity: isLight ? opacity : Math.min(0.55, opacity + 0.22),
    fontSize: "clamp(12px, 2.4vw, 16px)",
    fontWeight: 600,
    transform: `rotate(${rotationDeg}deg)`,
    maxWidth: "min(90%, 280px)",
    textAlign: "center",
    lineHeight: 1.2,
    wordBreak: "break-all",
    color: isLight ? "rgba(51, 65, 85, 0.72)" : "rgba(255, 255, 255, 0.95)",
    textShadow: isLight
      ? "0 0 8px rgba(255,255,255,0.95), 0 1px 2px rgba(255,255,255,0.9)"
      : "0 0 6px rgba(0,0,0,1), 0 0 14px rgba(0,0,0,0.85), 0 1px 2px rgba(0,0,0,1)",
  }

  return (
    <div
      key={guardKey}
      ref={rootRef}
      data-wm-root=""
      className={cn(
        "_w9m_q4p7 pointer-events-none absolute inset-0 select-none overflow-hidden",
        className
      )}
      style={{ zIndex }}
      aria-hidden
    >
      <div
        className="_w9m_k3n8 grid h-full w-full"
        style={{
          gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridRows}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((i) => (
          <div
            key={i}
            className="_w9m_z2r1 flex items-center justify-center overflow-visible p-1"
          >
            <span className="_w9m_t8v5 block" style={labelStyle}>
              {text}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
