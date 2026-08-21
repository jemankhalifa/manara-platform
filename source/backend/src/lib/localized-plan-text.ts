/**
 * Plan names/descriptions may be stored as `__i18n__:{"ar":"...","en":"..."}`.
 * Mirrors the frontend helper in `lib/localized-plan-text.ts`.
 */
const LOCALIZED_PREFIX = '__i18n__:';

export interface LocalizedPlanText {
  ar: string;
  en?: string;
}

function normalizeLocalized(parsed: unknown): LocalizedPlanText | null {
  if (typeof parsed !== 'object' || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  const ar = typeof record.ar === 'string' ? record.ar.trim() : '';
  const en = typeof record.en === 'string' ? record.en.trim() : '';
  if (!ar && !en) return null;
  return { ar: ar || en, en: en || undefined };
}

export function parseLocalizedPlanText(raw?: string | null): LocalizedPlanText {
  const fallback = String(raw || '').trim();
  if (!fallback) return { ar: '', en: '' };

  const payload = fallback.startsWith(LOCALIZED_PREFIX)
    ? fallback.slice(LOCALIZED_PREFIX.length)
    : fallback;

  try {
    const parsed = normalizeLocalized(JSON.parse(payload));
    if (parsed) return parsed;
  } catch {
    // Legacy plain-string values.
  }

  return { ar: fallback, en: '' };
}

export function pickLocalizedPlanText(
  raw: string | null | undefined,
  locale: 'ar' | 'en' = 'ar'
): string {
  const parsed = parseLocalizedPlanText(raw);
  if (locale === 'en') return parsed.en || parsed.ar;
  return parsed.ar || parsed.en || '';
}
