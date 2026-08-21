"use client"

import { useCallback } from "react"
import { useI18n } from "@/lib/i18n"
import { getAdminTranslation, type AdminLang } from "@/lib/admin-i18n"

/**
 * Admin panel i18n — use `t("courses.title")` or `tx("عربي", "English")` for inline strings.
 */
export function useAdminI18n() {
  const { locale, dir, setLocale } = useI18n()
  const lang: AdminLang = locale === "ar" ? "ar" : "en"
  const isAr = lang === "ar"

  const t = useCallback((key: string) => getAdminTranslation(lang, key), [lang])

  const tx = useCallback((ar: string, en: string) => (isAr ? ar : en), [isAr])

  return { locale, dir, setLocale, lang, isAr, t, tx }
}
