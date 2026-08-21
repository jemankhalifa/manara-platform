import type { TenantThemeConfig } from "@/lib/tenant-theme"

function darkenHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16)
  const r = Math.max(0, ((num >> 16) & 255) * (1 - percent / 100))
  const g = Math.max(0, ((num >> 8) & 255) * (1 - percent / 100))
  const b = Math.max(0, (num & 255) * (1 - percent / 100))
  return (
    "#" +
    (0x1000000 + Math.round(r) * 0x10000 + Math.round(g) * 0x100 + Math.round(b))
      .toString(16)
      .slice(1)
  )
}

function lightenHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16)
  let r = (num >> 16) & 255
  let g = (num >> 8) & 255
  let b = num & 255
  r = Math.min(255, Math.round(r + ((255 - r) * percent) / 100))
  g = Math.min(255, Math.round(g + ((255 - g) * percent) / 100))
  b = Math.min(255, Math.round(b + ((255 - b) * percent) / 100))
  return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)
}

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return "235, 45, 60"
  return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
}

function hexToHslString(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return "355 82% 55%"
  const r = parseInt(result[1], 16) / 255
  const g = parseInt(result[2], 16) / 255
  const b = parseInt(result[3], 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      default:
        h = ((r - g) / d + 4) / 6
    }
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

/** Inline CSS for tenant theme variables (SSR first paint). */
export function buildTenantThemeCss(config: TenantThemeConfig): string {
  const primary = config.primary_color
  const theme = config.theme
  const secondary = theme?.secondary_color || "#1a1a2e"
  const accent = theme?.accent_color || primary
  const hsl = hexToHslString(primary)

  return `:root {
    --color-primary: ${primary};
    --color-primary-hover: ${darkenHex(primary, 8)};
    --color-primary-light: ${lightenHex(primary, 22)};
    --color-primary-deep: ${darkenHex(primary, 18)};
    --color-accent: ${accent};
    --color-secondary: ${secondary};
    --color-secondary-hover: ${darkenHex(secondary, 8)};
    --color-secondary-muted: ${lightenHex(secondary, 15)};
    --color-primary-rgb: ${hexToRgb(primary)};
    --color-secondary-rgb: ${hexToRgb(secondary)};
    --color-accent-rgb: ${hexToRgb(accent)};
    --primary: ${hsl};
    --ring: ${hsl};
    --sidebar-primary: ${hsl};
    --sidebar-ring: ${hsl};
    --chart-1: ${hsl};
  }`
}
