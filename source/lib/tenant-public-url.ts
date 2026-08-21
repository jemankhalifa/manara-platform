/** Resolve the public hostname/URL for a tenant (custom domain or subdomain). */

export type TenantUrlParts = {
  subdomain: string
  slug?: string | null
  customDomain?: string | null
  domainStatus?: string | null
}

const BASE_DOMAIN = process.env.NEXT_PUBLIC_BASE_DOMAIN || "e.anmka.com"

export function getTenantPublicSubdomain(tenant: TenantUrlParts): string {
  if (tenant.subdomain === "default" && tenant.slug && tenant.slug !== "default") {
    return tenant.slug
  }
  return tenant.subdomain
}

export function getTenantPublicHost(
  tenant: TenantUrlParts,
  baseDomain: string = BASE_DOMAIN,
): string {
  const custom = tenant.customDomain?.trim().toLowerCase().replace(/^(https?:\/\/)/, "").replace(/\/+$/, "")
  if (custom && tenant.domainStatus === "active") return custom
  return `${getTenantPublicSubdomain(tenant)}.${baseDomain.replace(/:\d+$/, "")}`
}

export function getTenantPublicUrl(
  tenant: TenantUrlParts,
  path = "",
  protocol = "https",
  baseDomain: string = BASE_DOMAIN,
): string {
  const host = getTenantPublicHost(tenant, baseDomain)
  const cleanPath = path ? (path.startsWith("/") ? path : `/${path}`) : ""
  return `${protocol}://${host}${cleanPath}`
}

export function formatTenantPublicLabel(tenant: TenantUrlParts, baseDomain: string = BASE_DOMAIN): string {
  return getTenantPublicHost(tenant, baseDomain)
}
