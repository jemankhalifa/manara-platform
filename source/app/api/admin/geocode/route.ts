import { NextRequest, NextResponse } from "next/server"

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim()
  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] })
  }

  try {
    const url = new URL(NOMINATIM_URL)
    url.searchParams.set("format", "json")
    url.searchParams.set("q", q)
    url.searchParams.set("limit", "6")
    url.searchParams.set("addressdetails", "0")

    const res = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "AnmkaEduPlatform/1.0 (contact-map geocode)",
      },
      next: { revalidate: 3600 },
    })

    if (!res.ok) {
      return NextResponse.json({ results: [], error: "Geocode failed" }, { status: 502 })
    }

    const data = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>
    const results = data
      .map((row) => {
        const lat = Number.parseFloat(String(row.lat ?? ""))
        const lng = Number.parseFloat(String(row.lon ?? ""))
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
        return {
          lat,
          lng,
          label: String(row.display_name ?? "").trim(),
        }
      })
      .filter((x): x is { lat: number; lng: number; label: string } => x !== null && Boolean(x.label))

    return NextResponse.json({ results })
  } catch {
    return NextResponse.json({ results: [], error: "Geocode unavailable" }, { status: 500 })
  }
}
