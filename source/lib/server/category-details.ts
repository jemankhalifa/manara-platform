import { headers } from "next/headers"
import { resolveTenantHostnameFromHeaders } from "@/lib/server/tenant-config"
import type {
  CategoryDetailsResponse,
  CategoryDetailsSSR,
} from "@/lib/category-details-types"

function getPublicApiBase(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL
  if (envUrl) return envUrl.replace(/\/+$/, "")
  return "https://e.anmka.com/api"
}

/** Server-side category tree for RSC (avoids client waterfall on /categories/[slug]). */
export async function getCategoryDetailsForSlug(slug: string): Promise<CategoryDetailsSSR> {
  const trimmed = (slug || "").trim()
  if (!trimmed) return { kind: "not-found" }

  try {
    const h = await headers()
    const host = resolveTenantHostnameFromHeaders((name) => h.get(name))
    if (!host) return { kind: "client-fetch" }

    const base = getPublicApiBase()
    const enc = encodeURIComponent(trimmed)
    const res = await fetch(`${base}/categories/${enc}?service=platform`, {
      headers: { "X-Tenant-Host": host },
      next: { revalidate: 30 },
    })

    if (res.status === 404) return { kind: "not-found" }

    let json: { success?: boolean; data?: CategoryDetailsResponse } | null = null
    try {
      json = (await res.json()) as { success?: boolean; data?: CategoryDetailsResponse }
    } catch {
      return { kind: "client-fetch" }
    }

    if (!res.ok || json.success === false || !json.data?.category) {
      return res.status >= 400 && res.status < 500 ? { kind: "not-found" } : { kind: "client-fetch" }
    }

    const payload = json.data
    const leafWithMissingCourses =
      (payload.subcategories?.length ?? 0) === 0 &&
      (payload.courses?.length ?? 0) === 0 &&
      (payload.category?.publishedCoursesCount ?? 0) > 0
    if (leafWithMissingCourses) {
      return { kind: "client-fetch" }
    }

    return { kind: "data", payload }
  } catch {
    return { kind: "client-fetch" }
  }
}
