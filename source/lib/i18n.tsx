"use client"

import React, { createContext, useContext, useState, useCallback, useEffect } from "react"

export type Locale = "ar" | "en" | "fr" | "tr"
export type Direction = "rtl" | "ltr"

interface I18nContextType {
  locale: Locale
  dir: Direction
  setLocale: (locale: Locale) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used within I18nProvider")
  return context
}

export function useDir() {
  const { dir } = useI18n()
  return dir
}

import { translations } from "./translations"
import { getApiBase } from "./api"
import { isManaraInstituteTenantHost } from "./is-manara-institute-tenant"
import { getManaraI18nOverride, manaraReplaceIfOffTopic } from "./manara-i18n-overrides"
import { inter, cairo } from "./fonts"

const LOCALES: Locale[] = ["ar", "en", "fr", "tr"]

function isLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale)
}

export function I18nProvider({
  children,
  initialLocale = "ar",
}: {
  children: React.ReactNode
  initialLocale?: Locale
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [enabled, setEnabled] = useState<{ ar: boolean; en: boolean; fr: boolean; tr: boolean } | null>(null)
  const [defaultLanguage, setDefaultLanguage] = useState<Locale>(initialLocale)
  const [hydrated, setHydrated] = useState(false)

  const dir: Direction = locale === "ar" ? "rtl" : "ltr"

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const saved = localStorage.getItem("locale")
    if (saved && isLocale(saved) && saved !== locale) {
      setLocaleState(saved)
    }
  }, [hydrated, locale])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = dir
    document.documentElement.style.direction = dir
    const body = document.body
    body.classList.remove(inter.className, cairo.className)
    if (locale === "ar") {
      body.classList.add(cairo.className)
    } else {
      body.classList.add(inter.className)
    }
    document.documentElement.style.fontFamily = ""
    body.style.fontFamily = ""
  }, [locale, dir])

  const setLocale = useCallback((newLocale: Locale) => {
    if (enabled && enabled[newLocale] !== true) return
    setLocaleState(newLocale)
    if (typeof window !== "undefined") {
      localStorage.setItem("locale", newLocale)
    }
  }, [enabled])

  useEffect(() => {
    if (!hydrated) return
    const headers: Record<string, string> = {}
    if (typeof window !== "undefined") headers["X-Tenant-Host"] = window.location.host

    fetch("/api/v1/tenant/config", { headers, cache: "no-store" })
      .then((r) => r.json())
      .then((cfg) => {
        const m = cfg?.generalSettings?.enabled_languages || {}
        const nextEnabled = {
          ar: m.ar !== false,
          en: m.en !== false,
          fr: m.fr === true,
          tr: m.tr === true,
        }
        setEnabled(nextEnabled)

        const def = String(cfg?.generalSettings?.default_language || cfg?.language || initialLocale) as Locale
        const nextDefault: Locale =
          def === "ar" || def === "en" || def === "fr" || def === "tr" ? def : initialLocale
        setDefaultLanguage(nextEnabled[nextDefault] ? nextDefault : (Object.entries(nextEnabled).find(([, v]) => v)?.[0] as Locale) || initialLocale)

        const saved = (localStorage.getItem("locale") as Locale | null) || null
        const savedOk = saved && isLocale(saved)
        const chosen = savedOk && nextEnabled[saved as Locale] ? (saved as Locale) : (nextEnabled[nextDefault] ? nextDefault : initialLocale)
        if (chosen !== locale) setLocaleState(chosen)
      })
      .catch(() => {
        const saved = localStorage.getItem("locale") as Locale | null
        if (saved && isLocale(saved)) {
          setLocaleState(saved)
          return
        }
        const api = getApiBase()
        fetch(`${api}/settings/public`)
          .then((r) => r.json())
          .then((json) => {
            const def = json?.data?.default_language
            const lang: Locale = def === "ar" ? "ar" : "en"
            setLocaleState(lang)
          })
          .catch(() => setLocaleState(initialLocale))
      })
  }, [hydrated, initialLocale, locale])

  const t = useCallback(
    (key: string): string => {
      const manara =
        typeof window !== "undefined" && isManaraInstituteTenantHost(window.location.hostname)
      const loc = locale === "ar" || locale === "en" ? locale : "en"
      if (manara && (loc === "ar" || loc === "en")) {
        const direct = getManaraI18nOverride(loc, key)
        if (direct) return direct
      }
      const keys = key.split(".")
      let value: any = translations[locale]
      for (const k of keys) {
        value = value?.[k]
      }
      const resolved = typeof value === "string" ? value : key
      if (manara && (loc === "ar" || loc === "en") && typeof resolved === "string") {
        return manaraReplaceIfOffTopic(resolved, loc)
      }
      return resolved
    },
    [locale]
  )

  return (
    <I18nContext.Provider value={{ locale, dir, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  )
}
