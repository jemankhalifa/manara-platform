"use client"

import { useEffect } from "react"
import { useThemeConfig } from "@/components/providers/ThemeConfigProvider"
import { useI18n, type Locale } from "@/lib/i18n"

const LOCALE_USER_SET_KEY = "locale_user_set"

/** Keeps UI locale aligned with tenant config unless the user chose a language. */
export function TenantLocaleSync() {
  const { config } = useThemeConfig()
  const { applyTenantLocale } = useI18n()

  useEffect(() => {
    if (typeof window === "undefined") return
    if (localStorage.getItem(LOCALE_USER_SET_KEY) === "1") return
    const locale: Locale = config.language === "ar" ? "ar" : "en"
    applyTenantLocale(locale)
  }, [config.language, applyTenantLocale])

  return null
}
