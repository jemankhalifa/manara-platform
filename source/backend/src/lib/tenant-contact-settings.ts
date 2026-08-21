export type TenantContactAddress = {
  label?: string
  labelAr?: string
  address: string
  addressAr?: string
}

export const SOCIAL_BRANDING_SETTING_KEYS = [
  'socialTwitter',
  'socialLinkedin',
  'socialYoutube',
  'socialFacebook',
  'socialInstagram',
] as const

const SOCIAL_BRANDING_KEYS: { platform: string; key: string }[] = [
  { platform: 'twitter', key: 'socialTwitter' },
  { platform: 'linkedin', key: 'socialLinkedin' },
  { platform: 'youtube', key: 'socialYoutube' },
  { platform: 'facebook', key: 'socialFacebook' },
  { platform: 'instagram', key: 'socialInstagram' },
]

export function buildSocialMediaFromBrandingInput(
  input: Record<string, string>
): { platform: string; url: string }[] {
  const items: { platform: string; url: string }[] = []
  for (const { platform, key } of SOCIAL_BRANDING_KEYS) {
    const url = String(input[key] ?? '').trim()
    if (!url || url === '#') continue
    items.push({ platform, url })
  }
  return items
}

export function parseContactAddressesJson(raw: unknown): TenantContactAddress[] {
  if (!raw) return []
  let parsed: unknown = raw
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) return []
    try {
      parsed = JSON.parse(t)
    } catch {
      return []
    }
  }
  if (!Array.isArray(parsed)) return []
  const rows: TenantContactAddress[] = []
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const address = String(o.address ?? '').trim()
    if (!address) continue
    const entry: TenantContactAddress = { address }
    const label = String(o.label ?? '').trim()
    const labelAr = String(o.labelAr ?? '').trim()
    const addressAr = String(o.addressAr ?? '').trim()
    if (label) entry.label = label
    if (labelAr) entry.labelAr = labelAr
    if (addressAr) entry.addressAr = addressAr
    rows.push(entry)
  }
  return rows
}

export function serializeContactAddresses(addresses: TenantContactAddress[]): string {
  const cleaned = addresses
    .map((a) => ({
      label: (a.label ?? '').trim(),
      labelAr: (a.labelAr ?? '').trim(),
      address: a.address.trim(),
      addressAr: (a.addressAr ?? '').trim(),
    }))
    .filter((a) => a.address)
  return JSON.stringify(cleaned)
}
