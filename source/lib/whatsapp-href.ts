/**
 * Build a safe WhatsApp href from a tenant-config value (digits, local number, or official WhatsApp URLs).
 */

const WA_HOSTS = new Set([
  "wa.me",
  "api.whatsapp.com",
  "www.whatsapp.com",
  /** Channel / directory links, e.g. https://whatsapp.com/channel/0029... */
  "whatsapp.com",
])

function normalizeDigitsForWaMe(raw: string, defaultCountryCode = "20"): string {
  const digits = String(raw || "").replace(/\D/g, "")
  if (!digits) return ""
  if (!digits.startsWith("0")) return digits
  return `${defaultCountryCode}${digits.replace(/^0+/, "")}`
}

function isAllowedWhatsAppHttpUrl(url: URL): boolean {
  if (url.protocol !== "https:") return false
  const host = url.hostname.toLowerCase()
  return WA_HOSTS.has(host)
}

/**
 * Returns `https://wa.me/...` or an allowed https WhatsApp URL, or "" if invalid / empty.
 */
export function resolveWhatsAppHref(raw: string | undefined, defaultCountryCode = "20"): string {
  const s = String(raw ?? "").trim()
  if (!s) return ""

  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s)
      if (!isAllowedWhatsAppHttpUrl(u)) return ""
      return u.toString()
    } catch {
      return ""
    }
  }

  const digits = normalizeDigitsForWaMe(s, defaultCountryCode)
  if (!digits) return ""
  return `https://wa.me/${digits}`
}
