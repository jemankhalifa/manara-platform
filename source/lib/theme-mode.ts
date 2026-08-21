import type { TenantFullTheme, TenantThemeModeSettings } from "./tenant-theme"

export type ThemeMode = "light" | "dark"

const STORAGE_PREFIX = "tenant-theme-mode:"

function darkenHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16)
  if (Number.isNaN(num)) return hex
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
  if (Number.isNaN(num)) return hex
  let r = (num >> 16) & 255
  let g = (num >> 8) & 255
  let b = num & 255
  r = Math.min(255, Math.round(r + ((255 - r) * percent) / 100))
  g = Math.min(255, Math.round(g + ((255 - g) * percent) / 100))
  b = Math.min(255, Math.round(b + ((255 - b) * percent) / 100))
  return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)
}

/** localStorage key scoped per tenant host */
export function getThemeModeStorageKey(host: string): string {
  return `${STORAGE_PREFIX}${(host || "default").toLowerCase()}`
}

export function readStoredThemeMode(host: string): ThemeMode | null {
  if (typeof window === "undefined") return null
  try {
    const v = localStorage.getItem(getThemeModeStorageKey(host))
    return v === "dark" || v === "light" ? v : null
  } catch {
    return null
  }
}

export function writeStoredThemeMode(host: string, mode: ThemeMode): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(getThemeModeStorageKey(host), mode)
  } catch {
    /* ignore quota / private mode */
  }
}

/** Auto-generate a dark palette from the tenant light theme */
export function generateDarkThemeFromLight(light: TenantFullTheme): TenantFullTheme {
  const primary = light.primary_color || "#EB2D3C"
  const secondary = light.secondary_color || "#1a1a2e"
  return {
    ...light,
    primary_color: primary,
    secondary_color: secondary,
    accent_color: light.accent_color || primary,
    header_bg: darkenHex(light.header_bg || "#ffffff", 85) || "#111827",
    header_text: "#ffffff",
    footer_bg: darkenHex(light.footer_bg || secondary, 20) || "#0b1220",
    footer_text: "#ffffff",
    body_bg: "#0f1729",
    body_text: "#f1f5f9",
    button_bg: light.button_bg || primary,
    button_text: light.button_text || "#ffffff",
    link_color: lightenHex(light.link_color || primary, 15),
    sidebar_bg: darkenHex(light.sidebar_bg || secondary, 10) || "#111827",
    sidebar_text: "#ffffff",
  }
}

export function resolveDarkTheme(
  light: TenantFullTheme,
  settings?: TenantThemeModeSettings | null
): TenantFullTheme {
  if (settings?.auto_generate_dark !== false) {
    const generated = generateDarkThemeFromLight(light)
    if (settings?.dark && Object.keys(settings.dark).length > 0) {
      return { ...generated, ...settings.dark }
    }
    return generated
  }
  return { ...generateDarkThemeFromLight(light), ...(settings?.dark || {}) }
}

export function getEffectiveThemeForMode(
  light: TenantFullTheme,
  mode: ThemeMode,
  settings?: TenantThemeModeSettings | null
): TenantFullTheme {
  if (mode === "light") return light
  return resolveDarkTheme(light, settings)
}

export function parseThemeModeSettings(theme: TenantFullTheme & { theme_mode?: TenantThemeModeSettings }): TenantThemeModeSettings {
  return theme.theme_mode ?? { auto_generate_dark: true, default_mode: "light" }
}
