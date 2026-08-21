import React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { getBodyFontClassName, getLayoutFontVariableClasses } from "@/lib/layout-fonts"
import { HeroLcpPreload } from "@/components/seo/hero-lcp-preload"
import { buildCriticalThemeCss } from "@/lib/server/critical-theme-css"
import { localeToDir, resolveInitialLocale } from "@/lib/server/initial-locale"
import { I18nProvider } from "@/lib/i18n"
import { StoreProvider } from "@/lib/store"
import { ThemeConfigProvider } from "@/components/providers/ThemeConfigProvider"
import { ThemeModeProvider } from "@/components/providers/ThemeModeProvider"
import { TenantPreloader } from "@/components/providers/TenantPreloader"
import { AppearanceProvider } from "@/components/providers/AppearanceProvider"
import { MotionProvider } from "@/components/providers/MotionProvider"
import { GlobalToast } from "@/components/ui/global-toast"
import { MobileBottomNavClient } from "@/components/ui/mobile-bottom-nav-client"
import { StickyWhatsappButton } from "@/components/layout/sticky-whatsapp-button"
import { getInitialTenantConfig } from "@/lib/server/tenant-config"
import { resolveTenantFaviconUrl } from "@/lib/tenant-branding"
import { getGoalsTargetsSeo } from "@/lib/goals-targets"
import { resolveImageUrl } from "@/lib/utils"

const DEFAULT_METADATA: Metadata = {
  title: "Educational Platform - Courses & Community",
  description:
    "An integrated educational platform offering professional courses and learning content.",
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const config = await getInitialTenantConfig()
    const seo = getGoalsTargetsSeo(
      config.tenantRequestHost,
      config.business_name,
      config.siteContent?.site_name,
      config.language,
    )
    const faviconUrl = resolveTenantFaviconUrl(config)
    const icons = faviconUrl
      ? { icon: resolveImageUrl(faviconUrl, "") || faviconUrl }
      : undefined
    if (seo) return { ...seo, ...(icons ? { icons } : {}) }
    if (icons) {
      return { ...DEFAULT_METADATA, icons }
    }
  } catch {
    /* fallback */
  }
  return DEFAULT_METADATA
}

/** Tenant theme uses request Host / forwarded headers — must not be statically baked. */
export const dynamic = "force-dynamic"

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const initialTenantConfig = await getInitialTenantConfig()
  const initialLocale = resolveInitialLocale(initialTenantConfig)
  const initialDir = localeToDir(initialLocale)
  const fontVariables = getLayoutFontVariableClasses(initialTenantConfig, initialLocale)
  const bodyFontClass = getBodyFontClassName(initialTenantConfig, initialLocale)
  const criticalThemeCss = buildCriticalThemeCss(initialTenantConfig, initialLocale)

  return (
    <html lang={initialLocale} dir={initialDir} suppressHydrationWarning className={fontVariables}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: criticalThemeCss }} />
        <HeroLcpPreload />
      </head>
      <body className={`${bodyFontClass} antialiased`} suppressHydrationWarning>
        <I18nProvider initialLocale={initialLocale}>
          <StoreProvider>
            <MotionProvider>
              <ThemeConfigProvider initialConfig={initialTenantConfig}>
                <ThemeModeProvider>
                  <TenantPreloader>
                    <AppearanceProvider>
                      {children}
                    <GlobalToast />
                    <StickyWhatsappButton />
                      <MobileBottomNavClient />
                    </AppearanceProvider>
                  </TenantPreloader>
                </ThemeModeProvider>
              </ThemeConfigProvider>
            </MotionProvider>
          </StoreProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
