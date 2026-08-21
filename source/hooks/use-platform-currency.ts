"use client"

import { useState, useEffect, useCallback } from "react"
import {
  fetchPlatformCurrency,
  formatCurrency as formatCurrencyUtil,
  getCurrencySymbol as getCurrencySymbolUtil,
  type CurrencyLocale,
} from "@/lib/currency"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  isManaraInstituteTenantConfig,
  isManaraInstituteTenantHost,
} from "@/lib/is-manara-institute-tenant"

export function usePlatformCurrency() {
  const { locale } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const [manaraHost, setManaraHost] = useState(false)

  const currencyLocale: CurrencyLocale = locale === "ar" ? "ar" : "en"
  const isManaraTenant =
    manaraHost || isManaraInstituteTenantConfig(themeCtx?.config)

  const [currency, setCurrency] = useState<string>(() =>
    typeof window !== "undefined" && isManaraInstituteTenantHost(window.location.hostname)
      ? "USD"
      : "EGP"
  )

  useEffect(() => {
    if (typeof window !== "undefined") {
      setManaraHost(isManaraInstituteTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchPlatformCurrency().then((code) => {
      if (!cancelled) setCurrency(code)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const formatOptions = { locale: currencyLocale, isManara: isManaraTenant }

  const formatCurrency = useCallback(
    (amount: number, currencyCode?: string | null) =>
      formatCurrencyUtil(amount, currencyCode ?? currency, formatOptions),
    [currency, currencyLocale, isManaraTenant]
  )

  const getCurrencySymbol = useCallback(
    (currencyCode?: string | null) =>
      getCurrencySymbolUtil(currencyCode ?? currency, formatOptions),
    [currency, currencyLocale, isManaraTenant]
  )

  return {
    currency,
    formatCurrency,
    getCurrencySymbol,
    currencyLocale,
    isManaraTenant,
  }
}
