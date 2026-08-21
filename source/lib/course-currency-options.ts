import type { CurrencyLocale } from "@/lib/currency"
import { getCourseCurrencyOptionLabel } from "@/lib/manara-currency"

/** Codes supported by `lib/currency` CURRENCY_SYMBOLS (aligned with admin general settings + EUR/GBP). */
export const COURSE_CURRENCY_OPTIONS = [
  { value: "USD", label: "USD ($)" },
  { value: "SAR", label: "SAR (﷼)" },
  { value: "AED", label: "AED (د.إ)" },
  { value: "EGP", label: "EGP (ج.م)" },
  { value: "SDG", label: "SDG (ج.س)" },
  { value: "EUR", label: "EUR (€)" },
  { value: "GBP", label: "GBP (£)" },
] as const

export function getCourseCurrencySelectOptions(
  locale: CurrencyLocale,
  isManara: boolean
): { value: string; label: string }[] {
  return COURSE_CURRENCY_OPTIONS.map((opt) => ({
    value: opt.value,
    label: getCourseCurrencyOptionLabel(opt.value, locale, isManara, opt.label),
  }))
}
