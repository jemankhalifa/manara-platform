"use client"

import Image from "next/image"
import { TMCEDU_BRAND_LOCKUP } from "@/lib/tmcedu"
import { cn } from "@/lib/utils"

type TmceduBrandLogoProps = {
  /** Rendered height in px (width scales from aspectRatio). */
  height?: number
  /** width / height of the artwork. Default matches horizontal TMC lockup. */
  aspectRatio?: number
  /** On dark backgrounds, invert the lockup for contrast. */
  tone?: "light" | "dark"
  /** Override logo image (e.g. footer transparent PNG / auth mascot). */
  src?: string
  className?: string
  priority?: boolean
}

const DEFAULT_ASPECT = 1173 / 409

/** Technology Makers Club brand lockup (TMC logo). */
export function TmceduBrandLogo({
  height = 40,
  aspectRatio = DEFAULT_ASPECT,
  tone = "light",
  src = TMCEDU_BRAND_LOCKUP,
  className,
  priority = false,
}: TmceduBrandLogoProps) {
  const width = Math.round(height * aspectRatio)
  const intrinsicW = Math.round(1000 * aspectRatio)
  const intrinsicH = 1000

  return (
    <Image
      src={src}
      alt="Technology Makers Club — TMC"
      width={intrinsicW}
      height={intrinsicH}
      priority={priority}
      unoptimized
      className={cn(
        "h-auto w-auto max-w-none object-contain object-left",
        tone === "dark" && "brightness-0 invert",
        className,
      )}
      style={{ height: `${height}px`, width: `${width}px` }}
    />
  )
}
