import { readFileSync } from "fs"
import { join } from "path"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import type { Locale } from "@/lib/i18n"

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return "235, 45, 60"
  return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
}

let _criticalCSS: string | null = null
function getCriticalAboveFoldCSS(): string {
  if (_criticalCSS !== null) return _criticalCSS
  try {
    _criticalCSS = readFileSync(
      join(process.cwd(), "lib/server/critical-above-fold.css"),
      "utf8",
    )
  } catch {
    _criticalCSS = ""
  }
  return _criticalCSS
}

/** Inline :root tokens + critical above-fold CSS so first paint doesn't wait on external stylesheet. */
export function buildCriticalThemeCss(
  config: TenantThemeConfig,
  _locale: Locale,
): string {
  const theme = config.theme
  const primary = theme?.primary_color || config.primary_color || "#EB2D3C"
  const bodyBg = theme?.body_bg || "#ffffff"
  const bodyText = theme?.body_text || "#0f172a"

  const tokens = `:root{--color-primary:${primary};--color-body-bg:${bodyBg};--color-body-text:${bodyText};--color-primary-rgb:${hexToRgb(primary)}}body{background-color:${bodyBg};color:${bodyText}}`
  const critical = getCriticalAboveFoldCSS()
  return critical ? `${tokens}\n${critical}` : tokens
}
