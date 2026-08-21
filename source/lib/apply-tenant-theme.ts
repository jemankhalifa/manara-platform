import type { TenantFullTheme, TenantThemeConfig } from "./tenant-theme"
import { isSpeakoraTenant } from "./is-speakora-tenant"
import { SPEAKORA_COLORS } from "./speakora"
import { isDnesatTenantSkinActive } from "./is-dne-sat-tenant"
import { DNESAT_COLORS } from "./dnesat"
import { FONT_NAME_TO_VARIABLE } from "./fonts"
import {
  getEffectiveThemeForMode,
  parseThemeModeSettings,
  type ThemeMode,
} from "./theme-mode"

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

/**
 * Routes where the dashboard/admin UI lives. Tenant-specific dark themes
 * (e.g. money-map) must NOT bleed into these pages — they should look like
 * the rest of the projects' admin UIs (light/default).
 */
function isAdminLikeRoute(pathname: string): boolean {
  if (!pathname) return false
  const adminPrefixes = [
    "/admin",
    "/super-admin",
    "/dashboard",
    "/teacher-dashboard",
    "/parent-dashboard",
    "/instructor-dashboard",
  ]
  return adminPrefixes.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  )
}

const MONEY_MAP_DARK_VARS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--border",
  "--input",
  "--sidebar-background",
  "--sidebar-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--surface-page-muted",
  "--surface-page",
  "--surface-page-gradient-end",
  "--surface-gradient-light",
  "--neutral-scrollbar-track",
  "--neutral-scrollbar-thumb",
  "--neutral-scrollbar-thumb-hover",
] as const

export type ApplyTenantThemeOptions = {
  mode?: ThemeMode
}

function applyThemePaletteToRoot(
  root: HTMLElement,
  primary: string,
  theme: TenantFullTheme | undefined
): void {
  root.style.setProperty("--color-primary", primary)
  root.style.setProperty("--color-primary-hover", darkenHex(primary, 8))
  root.style.setProperty("--color-primary-light", lightenHex(primary, 22))
  root.style.setProperty("--color-primary-deep", darkenHex(primary, 18))
  root.style.setProperty("--color-accent", theme?.accent_color || primary)
  root.style.setProperty("--color-primary-rgb", hexToRgb(primary))
  root.style.setProperty("--color-accent-rgb", hexToRgb(theme?.accent_color || primary))

  const hsl = hexToHslString(primary)
  root.style.setProperty("--primary", hsl)
  root.style.setProperty("--ring", hsl)
  root.style.setProperty("--sidebar-primary", hsl)
  root.style.setProperty("--sidebar-ring", hsl)
  root.style.setProperty("--chart-1", hsl)

  if (theme) {
    root.style.setProperty("--color-header-bg", theme.header_bg || "#ffffff")
    root.style.setProperty("--color-header-text", theme.header_text || "#0F172A")
    root.style.setProperty("--color-footer-bg", theme.footer_bg || "#1a1a2e")
    root.style.setProperty("--color-footer-text", theme.footer_text || "#ffffff")
    root.style.setProperty("--color-body-bg", theme.body_bg || "#ffffff")
    root.style.setProperty("--color-body-text", theme.body_text || "#0F172A")
    const buttonBg = theme.button_bg || primary
    root.style.setProperty("--color-button-bg", buttonBg)
    root.style.setProperty("--color-button-bg-hover", darkenHex(buttonBg, 8))
    root.style.setProperty("--color-button-text", theme.button_text || "#ffffff")
    root.style.setProperty("--color-link", theme.link_color || primary)
    root.style.setProperty("--color-sidebar-bg", theme.sidebar_bg || "#1a1a2e")
    root.style.setProperty("--color-sidebar-text", theme.sidebar_text || "#ffffff")
    root.style.setProperty("--color-secondary", theme.secondary_color || "#1a1a2e")
    root.style.setProperty("--color-secondary-rgb", hexToRgb(theme.secondary_color || "#1a1a2e"))

    const arFont = theme.arabic_font || "Cairo"
    const enFont = theme.english_font || "Inter"
    const arVar = FONT_NAME_TO_VARIABLE[arFont] || "--font-cairo"
    const enVar = FONT_NAME_TO_VARIABLE[enFont] || "--font-inter"
    root.style.setProperty("--font-ar", `var(${arVar})`)
    root.style.setProperty("--font-en", `var(${enVar})`)
    document.body.style.fontFamily = `var(${arVar}), var(${enVar}), sans-serif`
  }
}

function applyTenantDarkSurfaceTokens(root: HTMLElement): void {
  root.style.setProperty("--surface-page-muted", "#101827")
  root.style.setProperty("--surface-page", "#0f1729")
  root.style.setProperty("--surface-page-gradient-end", "#111827")
  root.style.setProperty("--surface-gradient-light", "#111827")
  root.style.setProperty("--neutral-scrollbar-track", "#0f1729")
  root.style.setProperty("--neutral-scrollbar-thumb", "#334155")
  root.style.setProperty("--neutral-scrollbar-thumb-hover", "#475569")
  root.style.setProperty("--background", "222 47% 11%")
  root.style.setProperty("--foreground", "0 0% 100%")
  root.style.setProperty("--card", "222 30% 14%")
  root.style.setProperty("--card-foreground", "0 0% 100%")
  root.style.setProperty("--popover", "222 30% 14%")
  root.style.setProperty("--popover-foreground", "0 0% 100%")
  root.style.setProperty("--muted", "217 33% 18%")
  root.style.setProperty("--muted-foreground", "0 0% 100%")
  root.style.setProperty("--accent", "217 33% 18%")
  root.style.setProperty("--accent-foreground", "0 0% 100%")
  root.style.setProperty("--border", "217 33% 24%")
  root.style.setProperty("--input", "217 33% 24%")
  root.style.setProperty("--sidebar-background", "222 47% 11%")
  root.style.setProperty("--sidebar-foreground", "0 0% 100%")
  root.style.setProperty("--sidebar-accent", "217 33% 18%")
  root.style.setProperty("--sidebar-accent-foreground", "0 0% 100%")
  root.style.setProperty("--sidebar-border", "217 33% 24%")
}

export function applyTenantThemeToDocument(
  config: TenantThemeConfig,
  options?: ApplyTenantThemeOptions
): void {
  if (typeof document === "undefined") return
  const root = document.documentElement
  const lightTheme = config.theme
  const themeModeSettings = parseThemeModeSettings(lightTheme)
  const userMode = options?.mode
  const themeToggleEnabled = config.enabled_features?.theme_toggle === true
  const primary = config.primary_color
  const tenantHost =
    typeof window !== "undefined" ? window.location.host.toLowerCase() : ""
  const tenantBusinessName = (config.business_name || "").toLowerCase().trim()
  const pathname =
    typeof window !== "undefined" ? window.location.pathname : ""
  const isMoneyMapTenant =
    tenantHost.includes("money-map.e.anmka.com") ||
    tenantBusinessName.includes("money map")
  const isEmbryobloomTenant =
    tenantHost.includes("embryobloom-academy.e.anmka.com") ||
    tenantBusinessName.includes("embryobloom")
  const isSpeakoraPublic =
    isSpeakoraTenant(config, tenantHost) && !isAdminLikeRoute(pathname)
  const isDnesatPublic =
    isDnesatTenantSkinActive(config, tenantHost) && !isAdminLikeRoute(pathname)
  const isAdminRoute = isAdminLikeRoute(pathname)
  const applyMoneyMapDark = isMoneyMapTenant && !isAdminRoute
  const applyEmbryobloomPublicUx = isEmbryobloomTenant && !isAdminRoute

  const effectiveMode: ThemeMode =
    !isAdminRoute && themeToggleEnabled && userMode === "dark" ? "dark" : "light"
  const theme =
    effectiveMode === "dark" && lightTheme
      ? getEffectiveThemeForMode(lightTheme, "dark", themeModeSettings)
      : lightTheme
  const effectivePrimary = theme?.primary_color || primary

  root.setAttribute("data-tenant-host", tenantHost || "unknown")
  root.setAttribute(
    "data-tenant-appearance",
    applyMoneyMapDark ? "money-map-dark" : "default"
  )
  root.setAttribute(
    "data-tenant-ux-mode",
    applyEmbryobloomPublicUx ? "embryobloom-clean" : "default"
  )
  root.setAttribute("data-theme-mode", effectiveMode)
  root.setAttribute("data-theme-toggle-enabled", themeToggleEnabled ? "true" : "false")

  applyThemePaletteToRoot(root, effectivePrimary, theme)

  if (effectiveMode === "dark" && !applyMoneyMapDark && !isAdminRoute) {
    applyTenantDarkSurfaceTokens(root)
  } else if (effectiveMode === "light" && themeToggleEnabled) {
    for (const v of MONEY_MAP_DARK_VARS) {
      root.style.removeProperty(v)
    }
  }

  if (applyMoneyMapDark) {
    // Money Map tenant on public pages: enforce dark surface tokens while keeping tenant brand color.
    root.style.setProperty("--color-body-bg", "#0f1729")
    root.style.setProperty("--color-body-text", "#ffffff")
    root.style.setProperty("--color-header-bg", theme?.header_bg || "#111827")
    root.style.setProperty("--color-header-text", "#ffffff")
    root.style.setProperty("--color-footer-bg", theme?.footer_bg || "#0b1220")
    root.style.setProperty("--color-footer-text", "#ffffff")
    root.style.setProperty("--color-button-text", "#ffffff")
    root.style.setProperty("--color-sidebar-text", "#ffffff")
    applyTenantDarkSurfaceTokens(root)
  } else if (isSpeakoraPublic) {
    root.style.setProperty("--color-primary", SPEAKORA_COLORS.emerald)
    root.style.setProperty("--color-body-bg", "#ffffff")
    root.style.setProperty("--color-body-text", SPEAKORA_COLORS.forest)
    root.style.setProperty("--color-header-bg", "#ffffff")
    root.style.setProperty("--color-header-text", SPEAKORA_COLORS.forest)
    root.style.setProperty("--color-footer-bg", SPEAKORA_COLORS.footer)
    root.style.setProperty("--color-footer-text", "#ffffff")
    root.style.setProperty("--color-button-bg", SPEAKORA_COLORS.emerald)
    root.style.setProperty("--color-button-text", "#ffffff")
    root.style.setProperty("--color-link", SPEAKORA_COLORS.emerald)
  } else if (isDnesatPublic) {
    root.style.setProperty("--color-primary", DNESAT_COLORS.primary)
    root.style.setProperty("--color-body-bg", DNESAT_COLORS.white)
    root.style.setProperty("--color-body-text", DNESAT_COLORS.heading)
    root.style.setProperty("--color-header-bg", DNESAT_COLORS.white)
    root.style.setProperty("--color-header-text", DNESAT_COLORS.dark)
    root.style.setProperty("--color-footer-bg", DNESAT_COLORS.dark)
    root.style.setProperty("--color-footer-text", "#ffffff")
    root.style.setProperty("--color-button-bg", DNESAT_COLORS.accent)
    root.style.setProperty("--color-button-text", "#ffffff")
    root.style.setProperty("--color-link", DNESAT_COLORS.primary)
  } else if (isAdminRoute) {
    // Admin UI stays light/readable even when the tenant public site uses dark canvas + light copy.
    root.style.setProperty("--color-body-text", "#0F172A")
  } else if (isMoneyMapTenant) {
    // Money Map tenant on admin/dashboard routes: roll back any dark vars left over
    // from a previous public-page navigation so the admin UI is light like other tenants.
    for (const v of MONEY_MAP_DARK_VARS) {
      root.style.removeProperty(v)
    }
    if ((theme?.body_bg ?? "").toLowerCase() === "#0f172a" || !theme?.body_bg) {
      root.style.setProperty("--color-body-bg", "#ffffff")
      root.style.setProperty("--color-body-text", "#0F172A")
    }
    if ((theme?.header_bg ?? "").toLowerCase() === "#111827" || !theme?.header_bg) {
      root.style.setProperty("--color-header-bg", "#ffffff")
      root.style.setProperty("--color-header-text", "#0F172A")
    }
  }
}
