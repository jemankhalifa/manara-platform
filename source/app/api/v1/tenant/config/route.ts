import { NextRequest, NextResponse } from "next/server"
import { DEFAULT_TENANT_THEME } from "@/lib/tenant-theme"
import { getTenantConfigForHost, resolveTenantHostnameFromHeaders } from "@/lib/server/tenant-config"

export const dynamic = "force-dynamic"

function resolveIncomingHost(req: NextRequest): string {
  return resolveTenantHostnameFromHeaders((name) => req.headers.get(name))
}

export async function GET(req: NextRequest) {
  try {
    const host = resolveIncomingHost(req)
    const config = await getTenantConfigForHost(host)
    return NextResponse.json(config, {
      headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
    })
  } catch (error) {
    console.error("Failed to fetch tenant config from backend:", error)
  }

  return NextResponse.json(DEFAULT_TENANT_THEME, {
    headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
  })
}
