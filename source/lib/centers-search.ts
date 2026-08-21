import { buildTenantPlatformUrl, ensureTenantPlatformUrl } from "@/lib/tenant-url"

export { buildTenantPlatformUrl, ensureTenantPlatformUrl }

export interface PublicCenter {
  id: string
  name: string
  slug: string
  subdomain: string
  description?: string | null
  address?: string | null
  logoUrl?: string | null
  url: string
}

export async function searchPublicCenters(query: string, limit = 24): Promise<PublicCenter[]> {
  const params = new URLSearchParams()
  if (query.trim()) params.set("q", query.trim())
  params.set("limit", String(limit))

  const res = await fetch(`/api/public/centers/search?${params.toString()}`, {
    cache: "no-store",
  })

  if (!res.ok) return []

  const json = await res.json()
  const centers = (json?.data?.centers ?? json?.centers ?? []) as PublicCenter[]
  return centers.map((c) => ({
    ...c,
    url: ensureTenantPlatformUrl(c.url || buildTenantPlatformUrl(c)),
  }))
}
