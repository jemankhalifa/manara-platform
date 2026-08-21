import type { CSSProperties } from "react"

function applyVerticalSpacing(
  style: CSSProperties,
  value: string | undefined,
  edge: "top" | "bottom"
) {
  if (value === undefined || value === "") return
  const n = Number(value)
  if (Number.isNaN(n)) return
  if (n >= 0) {
    if (edge === "top") style.paddingTop = `${n}px`
    else style.paddingBottom = `${n}px`
  } else {
    if (edge === "top") style.marginTop = `${n}px`
    else style.marginBottom = `${n}px`
  }
}

/** Site content keys from the visual editor: `${sectionId}_bg_color`, `${sectionId}_bg_image`, etc. */
export function sectionSurfaceStyle(
  siteContent: Record<string, string | undefined> | undefined,
  sectionId: string
): CSSProperties {
  if (!siteContent) return {}
  const style: CSSProperties = {}
  const bg = siteContent[`${sectionId}_bg_color`]
  const bgImage = siteContent[`${sectionId}_bg_image`]
  if (bgImage) {
    style.backgroundImage = `url(${bgImage})`
    style.backgroundSize = "cover"
    style.backgroundPosition = "center"
    style.backgroundRepeat = "no-repeat"
  }
  if (bg) style.backgroundColor = bg
  applyVerticalSpacing(style, siteContent[`${sectionId}_padding_top`], "top")
  applyVerticalSpacing(style, siteContent[`${sectionId}_padding_bottom`], "bottom")
  return style
}
