import type { SocialMediaItem } from "@/lib/tenant-theme"

export type TenantContactAddress = {
  label?: string
  labelAr?: string
  address: string
  addressAr?: string
}

export function parseContactAddressesJson(raw: unknown): TenantContactAddress[] {
  if (!raw) return []
  let parsed: unknown = raw
  if (typeof raw === "string") {
    const t = raw.trim()
    if (!t) return []
    try {
      parsed = JSON.parse(t)
    } catch {
      return []
    }
  }
  if (!Array.isArray(parsed)) return []
  return parsed
    .map((row) => {
      if (!row || typeof row !== "object") return null
      const o = row as Record<string, unknown>
      const address = String(o.address ?? "").trim()
      if (!address) return null
      return {
        label: String(o.label ?? "").trim() || undefined,
        labelAr: String(o.labelAr ?? "").trim() || undefined,
        address,
        addressAr: String(o.addressAr ?? "").trim() || undefined,
      } satisfies TenantContactAddress
    })
    .filter((x): x is TenantContactAddress => x !== null)
}

export function buildSocialLinksFromBranding(branding: {
  socialTwitter?: string
  socialLinkedin?: string
  socialYoutube?: string
  socialFacebook?: string
  socialInstagram?: string
}): SocialMediaItem[] {
  const pairs: { platform: string; url?: string }[] = [
    { platform: "twitter", url: branding.socialTwitter },
    { platform: "linkedin", url: branding.socialLinkedin },
    { platform: "youtube", url: branding.socialYoutube },
    { platform: "facebook", url: branding.socialFacebook },
    { platform: "instagram", url: branding.socialInstagram },
  ]
  return pairs
    .map((p) => ({ platform: p.platform, url: String(p.url ?? "").trim() }))
    .filter((p) => p.url && p.url !== "#")
}

export function resolveContactAddresses(
  siteContent: Record<string, string> | undefined,
  fallbackSingle?: string
): TenantContactAddress[] {
  const fromJson = parseContactAddressesJson(siteContent?.contact_addresses_json)
  if (fromJson.length > 0) return fromJson
  const single = (fallbackSingle ?? "").trim()
  if (!single) return []
  return [{ address: single }]
}

export function displayContactAddress(
  item: TenantContactAddress,
  locale: "ar" | "en"
): string {
  if (locale === "ar") return (item.addressAr || item.address).trim()
  return (item.address || item.addressAr || "").trim()
}

export function displayContactAddressLabel(
  item: TenantContactAddress,
  locale: "ar" | "en",
  fallback: string
): string {
  if (locale === "ar") return (item.labelAr || item.label || fallback).trim()
  return (item.label || item.labelAr || fallback).trim()
}
