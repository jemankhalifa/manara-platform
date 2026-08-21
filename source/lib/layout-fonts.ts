import type { TenantThemeConfig } from "@/lib/tenant-theme"
import type { Locale } from "@/lib/i18n"
import { FONT_NAME_TO_VARIABLE } from "@/lib/fonts"
import {
  inter,
  cairo,
  spaceGrotesk,
  montserrat,
  tajawal,
  notoSansArabic,
  ibmPlexSansArabic,
  almarai,
  changa,
  readexPro,
  poppins,
  roboto,
  openSans,
  lato,
  nunito,
  raleway,
  outfit,
} from "@/lib/fonts"

const FONT_INSTANCES_BY_VAR: Record<string, { variable: string; className: string }> = {
  "--font-inter": { variable: inter.variable, className: inter.className },
  "--font-cairo": { variable: cairo.variable, className: cairo.className },
  "--font-space-grotesk": { variable: spaceGrotesk.variable, className: spaceGrotesk.className },
  "--font-montserrat": { variable: montserrat.variable, className: montserrat.className },
  "--font-tajawal": { variable: tajawal.variable, className: tajawal.className },
  "--font-noto-sans-arabic": { variable: notoSansArabic.variable, className: notoSansArabic.className },
  "--font-ibm-plex-sans-arabic": { variable: ibmPlexSansArabic.variable, className: ibmPlexSansArabic.className },
  "--font-almarai": { variable: almarai.variable, className: almarai.className },
  "--font-changa": { variable: changa.variable, className: changa.className },
  "--font-readex-pro": { variable: readexPro.variable, className: readexPro.className },
  "--font-poppins": { variable: poppins.variable, className: poppins.className },
  "--font-roboto": { variable: roboto.variable, className: roboto.className },
  "--font-open-sans": { variable: openSans.variable, className: openSans.className },
  "--font-lato": { variable: lato.variable, className: lato.className },
  "--font-nunito": { variable: nunito.variable, className: nunito.className },
  "--font-raleway": { variable: raleway.variable, className: raleway.className },
  "--font-outfit": { variable: outfit.variable, className: outfit.className },
}

/**
 * Returns only the Next.js font CSS variable classes needed for this tenant.
 * Avoids loading 17 font stylesheets on every page when only 1–2 are used.
 */
export function getLayoutFontVariableClasses(
  config?: Pick<TenantThemeConfig, "theme" | "generalSettings"> | null,
  initialLocale: Locale = "ar",
): string {
  const theme = config?.theme
  const arFont = theme?.arabic_font || "Cairo"
  const enFont = theme?.english_font || "Inter"
  const enabled = config?.generalSettings?.enabled_languages

  const cssVars = new Set<string>([
    FONT_NAME_TO_VARIABLE[arFont] || "--font-cairo",
    FONT_NAME_TO_VARIABLE[enFont] || "--font-inter",
  ])

  const multiLang =
    (enabled?.ar !== false && enabled?.en !== false) ||
    enabled == null

  if (multiLang) {
    cssVars.add("--font-cairo")
    cssVars.add("--font-inter")
  } else if (initialLocale === "ar") {
    cssVars.add("--font-cairo")
  } else {
    cssVars.add("--font-inter")
  }

  return Array.from(cssVars)
    .map((v) => FONT_INSTANCES_BY_VAR[v]?.variable)
    .filter(Boolean)
    .join(" ")
}

export function getBodyFontClassName(
  config?: Pick<TenantThemeConfig, "theme"> | null,
  initialLocale: Locale = "ar",
): string {
  const theme = config?.theme
  if (initialLocale === "ar") {
    const arVar = FONT_NAME_TO_VARIABLE[theme?.arabic_font || "Cairo"] || "--font-cairo"
    return FONT_INSTANCES_BY_VAR[arVar]?.className || cairo.className
  }
  const enVar = FONT_NAME_TO_VARIABLE[theme?.english_font || "Inter"] || "--font-inter"
  return FONT_INSTANCES_BY_VAR[enVar]?.className || inter.className
}
