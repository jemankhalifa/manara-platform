import { parseFooterPhones } from "@/lib/site-content-grids"

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function dedupePhones(phones: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const phone of phones) {
    const trimmed = String(phone ?? "").trim()
    if (!trimmed) continue
    const digits = normalizePhoneDigits(trimmed)
    if (!digits || seen.has(digits)) continue
    seen.add(digits)
    result.push(trimmed)
  }
  return result
}

/** Primary tenant phone for footer; legacy multi-phone JSON only when primary is unset. */
export function resolveTenantDisplayPhones(
  contactPhone: string | undefined | null,
  footerPhonesJson: string | undefined,
): string[] {
  const primary = String(contactPhone ?? "").trim()
  if (primary) return [primary]
  return dedupePhones(parseFooterPhones(footerPhonesJson))
}

export function resolveTenantContactPhone(
  tenantPhone: string | undefined | null,
  brandingPhone: string | undefined | null,
): string {
  return (tenantPhone ?? "").trim() || (brandingPhone ?? "").trim()
}
