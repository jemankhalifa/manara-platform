/** True for Centary marketing site (localhost root / base domain), not tenant subdomains. */
export function isMainMarketingHost(hostname: string): boolean {
  const h = hostname.split(":")[0].toLowerCase()
  if (h === "localhost" || h === "127.0.0.1") return true
  const base = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com").split(":")[0].toLowerCase()
  return h === base
}

/** True when the host is a tenant subdomain (e.g. elite.localhost). */
export function isTenantSubdomainHost(hostname: string): boolean {
  const h = hostname.split(":")[0].toLowerCase()
  if (h === "localhost" || h === "127.0.0.1") return false
  if (h.endsWith(".localhost")) return true
  const base = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com").split(":")[0].toLowerCase()
  if (h === base) return false
  if (h.endsWith(`.${base}`)) return true
  return false
}
