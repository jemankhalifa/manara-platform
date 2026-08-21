function getDevPort(): string {
  if (typeof window !== "undefined" && window.location.port) {
    return window.location.port
  }
  return process.env.NEXT_PUBLIC_DEV_PORT || "3000"
}

function isLocalBaseDomain(domain: string): boolean {
  const d = domain.replace(/:\d+$/, "").toLowerCase()
  return d === "localhost" || d === "127.0.0.1"
}

/** Build the public URL for a tenant platform (includes :3000 in local dev). */
export function buildTenantPlatformUrl(tenant: {
  subdomain: string
  url?: string
  customDomain?: string | null
  domainStatus?: string
}): string {
  if (tenant.customDomain && tenant.domainStatus === "active") {
    const protocol = process.env.NEXT_PUBLIC_BASE_PROTOCOL || "http"
    return `${protocol}://${tenant.customDomain}`
  }

  const baseProtocol = process.env.NEXT_PUBLIC_BASE_PROTOCOL || "http"
  const baseDomain = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "localhost").replace(/:\d+$/, "")

  if (isLocalBaseDomain(baseDomain)) {
    const port = getDevPort()
    return `${baseProtocol}://${tenant.subdomain}.localhost${port ? `:${port}` : ""}`
  }

  if (typeof window !== "undefined") {
    const { protocol, port, hostname } = window.location
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${protocol}//${tenant.subdomain}.localhost${port ? `:${port}` : ""}`
    }
  }

  return `${baseProtocol}://${tenant.subdomain}.${baseDomain}`
}

/** Fix API URLs that omit the dev port on *.localhost hosts. */
export function ensureTenantPlatformUrl(url: string): string {
  try {
    const parsed = new URL(url)
    if (parsed.hostname.endsWith(".localhost") && !parsed.port) {
      parsed.port = getDevPort()
    }
    return parsed.href.replace(/\/$/, "")
  } catch {
    return url
  }
}
