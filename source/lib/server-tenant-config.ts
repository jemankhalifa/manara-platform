import { headers } from "next/headers"
import { DEFAULT_TENANT_THEME, type TenantThemeConfig } from "@/lib/tenant-theme"
import { mergeTenantConfig } from "@/lib/merge-tenant-config"

const FETCH_TIMEOUT_MS = 5000

function getBackendApiBase(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL
  if (envUrl) return envUrl.replace(/\/$/, "")
  return "http://localhost:5000/api"
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function fetchOnce(host: string): Promise<TenantThemeConfig | null> {
  const backendUrl = getBackendApiBase()
  const res = await fetchWithTimeout(`${backendUrl}/tenant/config`, {
    headers: {
      "X-Tenant-Host": host,
      Host: host,
    },
    cache: "no-store",
  })

  if (!res.ok) return null

  const raw = (await res.json()) as Record<string, unknown>
  if (!raw || typeof raw !== "object") return null

  return mergeTenantConfig(raw)
}

/** Fetch tenant theme config on the server using the incoming request Host header. */
export async function fetchTenantConfigServer(): Promise<TenantThemeConfig> {
  const headersList = await headers()
  const host = headersList.get("host") || "localhost:3000"

  try {
    const first = await fetchOnce(host)
    if (first) return first
  } catch {
    // retry once below
  }

  try {
    await new Promise((r) => setTimeout(r, 250))
    const second = await fetchOnce(host)
    if (second) return second
  } catch {
    // fall through to default
  }

  return DEFAULT_TENANT_THEME
}
