/**
 * Central platform configuration - single source of truth for:
 * - Platform name
 * - Logo
 * - Header & Footer colors (fixed)
 * - Contact info (phone, email, address)
 * - Social media links
 *
 * Values are fetched from API and can be managed from Admin Panel.
 */

import { getApiBase } from './api';

export interface PlatformBranding {
  platformName: string;
  logo: string;
  headerColor: string;
  footerColor: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  socialTwitter: string;
  socialLinkedin: string;
  socialYoutube: string;
  socialFacebook: string;
  socialInstagram: string;
}

const DEFAULTS: PlatformBranding = {
  platformName: '',
  logo: '',
  headerColor: '#FFFFFF',
  footerColor: '#1a1a2e',
  contactPhone: '',
  contactEmail: '',
  contactAddress: '',
  socialTwitter: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialFacebook: '',
  socialInstagram: '',
};

/** Fired after {@link clearBrandingCache} so hooks can refetch `/settings/branding`. */
export const BRANDING_CACHE_CLEARED_EVENT = "lms-branding-cache-cleared"

/** Dispatched to refetch tenant theme; listeners may also refetch branding. */
export const TENANT_THEME_REFRESH_EVENT = "lms-tenant-theme-refresh-requested"

/** Other tabs bump this when branding is saved so they refetch (see usePlatformBranding). */
export const BRANDING_STORAGE_REVISION_KEY = "lms_branding_revision"

export async function fetchPlatformBranding(): Promise<PlatformBranding> {
  if (typeof window === 'undefined') return DEFAULTS;
  const host = window.location.host;

  try {
    const ctrl = new AbortController();
    let id: ReturnType<typeof setTimeout>;
    id = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(`${getApiBase()}/settings/branding`, {
        signal: ctrl.signal,
        headers: { 'X-Tenant-Host': host },
        cache: 'no-store',
      });
      const json = await res.json();
      clearTimeout(id);
      if (json.success && json.data && typeof json.data === 'object') {
        const d = json.data as Record<string, string>;
        const normalized = {
          platformName:
            d.platformName || d.platform_name || DEFAULTS.platformName,
          logo: d.logo || DEFAULTS.logo,
          headerColor: d.headerColor || d.header_color || DEFAULTS.headerColor,
          footerColor: d.footerColor || d.footer_color || DEFAULTS.footerColor,
          contactPhone: d.contactPhone || d.contact_phone || DEFAULTS.contactPhone,
          contactEmail: d.contactEmail || d.contact_email || DEFAULTS.contactEmail,
          contactAddress: d.contactAddress || d.contact_address || DEFAULTS.contactAddress,
          socialTwitter: d.socialTwitter || d.social_twitter || DEFAULTS.socialTwitter,
          socialLinkedin: d.socialLinkedin || d.social_linkedin || DEFAULTS.socialLinkedin,
          socialYoutube: d.socialYoutube || d.social_youtube || DEFAULTS.socialYoutube,
          socialFacebook: d.socialFacebook || d.social_facebook || DEFAULTS.socialFacebook,
          socialInstagram: d.socialInstagram || d.social_instagram || DEFAULTS.socialInstagram,
        };
        return normalized;
      }
    } finally {
      clearTimeout(id);
    }
  } catch {
    // ignore - API timeout or unavailable
  }
  return DEFAULTS;
}

export function clearBrandingCache() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BRANDING_CACHE_CLEARED_EVENT))
  }
}

export function requestTenantThemeRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TENANT_THEME_REFRESH_EVENT))
  }
}

export function getDefaultBranding(): PlatformBranding {
  return { ...DEFAULTS };
}
