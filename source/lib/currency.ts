/**
 * Platform currency - unified formatting across the site.
 * Currency is fetched from platform settings (Admin Panel > General > Currency).
 * Manara Institute: display label follows site locale (e.g. EGP → ج.م / EGP).
 */

import { getApiBase } from './api';
import {
  getManaraCurrencyLabel,
  isManaraCurrencyContext,
  resolveCurrencyLocale,
  type CurrencyLocale,
} from './manara-currency';

export type { CurrencyLocale };

export type FormatCurrencyOptions = {
  locale?: CurrencyLocale;
  isManara?: boolean;
};

export const CURRENCY_SYMBOLS: Record<string, { symbol: string; position: 'before' | 'after'; locale?: string }> = {
  USD: { symbol: '$', position: 'before' },
  SAR: { symbol: '﷼', position: 'after' },
  AED: { symbol: 'د.إ', position: 'before' },
  EGP: { symbol: 'EGP', position: 'after' },
  SDG: { symbol: 'SDG', position: 'after' },
  EUR: { symbol: '€', position: 'before' },
  GBP: { symbol: '£', position: 'before' },
};

/** Locale-aware display for codes that historically used Arabic-only glyphs. */
const LOCALE_CURRENCY_SYMBOLS: Record<string, { ar: string; en: string }> = {
  EGP: { ar: 'ج.م', en: 'EGP' },
  SDG: { ar: 'ج.س', en: 'SDG' },
};

let cachedCurrency: string | null = null;

export async function fetchPlatformCurrency(): Promise<string> {
  if (typeof window === 'undefined') return 'EGP';
  if (cachedCurrency) return cachedCurrency;

  try {
    const res = await fetch(`${getApiBase()}/settings/public`);
    const json = await res.json();
    if (json.success && json.data?.currency) {
      cachedCurrency = json.data.currency;
      return cachedCurrency;
    }
  } catch {
    // ignore
  }
  return 'EGP';
}

export function clearCurrencyCache() {
  cachedCurrency = null;
}

/** First non-empty ISO currency code from candidates (e.g. cart line, nested course). */
export function pickCurrencyCode(...sources: unknown[]): string | undefined {
  for (const src of sources) {
    if (typeof src === 'string' && src.trim()) return src.trim().toUpperCase();
  }
  return undefined;
}

/** Currency code for cart/checkout subtotal & total (matches line items when uniform). */
export function resolveCartDisplayCurrency(
  items: Array<{ currency?: string | null }>,
  platformCurrency: string
): string {
  const fallback = (platformCurrency || 'EGP').toUpperCase();
  if (!items.length) return fallback;

  const codes = items.map((item) => pickCurrencyCode(item.currency) ?? fallback);
  const first = codes[0];
  if (codes.every((code) => code === first)) return first;
  // Mixed currencies: show total in the first line's currency (not platform default).
  return pickCurrencyCode(items[0]?.currency) ?? first ?? fallback;
}

function parseFormatCurrencyArgs(
  localeOrOptions?: CurrencyLocale | FormatCurrencyOptions
): FormatCurrencyOptions {
  if (localeOrOptions === 'ar' || localeOrOptions === 'en') {
    return { locale: localeOrOptions };
  }
  return localeOrOptions ?? {};
}

export function formatCurrency(
  amount: number,
  currencyCode?: string | null,
  localeOrOptions?: CurrencyLocale | FormatCurrencyOptions
): string {
  const { locale, isManara } = parseFormatCurrencyArgs(localeOrOptions);
  const code = (currencyCode || cachedCurrency || 'EGP').toUpperCase();
  const loc = resolveCurrencyLocale(locale);
  const formatted = amount.toLocaleString(loc === 'ar' ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  if (isManara ?? isManaraCurrencyContext()) {
    const label = getManaraCurrencyLabel(code, loc);
    return `${formatted} ${label}`;
  }

  const localeSymbol = LOCALE_CURRENCY_SYMBOLS[code];
  if (localeSymbol) {
    return `${formatted} ${loc === 'ar' ? localeSymbol.ar : localeSymbol.en}`;
  }

  const config = CURRENCY_SYMBOLS[code] || CURRENCY_SYMBOLS.EGP;
  return config.position === 'before' ? `${config.symbol}${formatted}` : `${formatted} ${config.symbol}`;
}

export function getCurrencySymbol(
  currencyCode?: string,
  localeOrOptions?: CurrencyLocale | FormatCurrencyOptions
): string {
  const { locale, isManara } = parseFormatCurrencyArgs(localeOrOptions);
  const code = (currencyCode || cachedCurrency || 'EGP').toUpperCase();
  const loc = resolveCurrencyLocale(locale);
  if (isManara ?? isManaraCurrencyContext()) {
    return getManaraCurrencyLabel(code, loc);
  }
  const localeSymbol = LOCALE_CURRENCY_SYMBOLS[code];
  if (localeSymbol) return loc === 'ar' ? localeSymbol.ar : localeSymbol.en;
  return CURRENCY_SYMBOLS[code]?.symbol ?? code;
}
