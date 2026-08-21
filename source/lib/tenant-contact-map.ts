export type TenantContactMap = {
  lat: number
  lng: number
  zoom: number
}

export function parseContactMapFromSiteContent(
  siteContent?: Record<string, string> | null
): TenantContactMap | null {
  if (!siteContent) return null
  const lat = Number.parseFloat(String(siteContent.contact_map_lat ?? ""))
  const lng = Number.parseFloat(String(siteContent.contact_map_lng ?? ""))
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  const zoomRaw = Number.parseInt(String(siteContent.contact_map_zoom ?? "15"), 10)
  const zoom = Number.isFinite(zoomRaw) ? Math.min(20, Math.max(1, zoomRaw)) : 15
  return { lat, lng, zoom }
}

/** OpenStreetMap embed URL with marker (no API key). */
export function buildOsmEmbedUrl(map: TenantContactMap): string {
  const pad = 0.012
  const bbox = `${map.lng - pad},${map.lat - pad},${map.lng + pad},${map.lat + pad}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${map.lat}%2C${map.lng}`
}

export function buildGoogleMapsDirectionsUrl(map: TenantContactMap): string {
  return `https://www.google.com/maps/search/?api=1&query=${map.lat},${map.lng}`
}
