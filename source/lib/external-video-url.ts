export type ExternalVideoMode = "youtube" | "iframe" | "direct"

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  return m ? m[1] : /^[a-zA-Z0-9_-]{11}$/.test(url) ? url : null
}

export function isOneDriveOrSharePointUrl(url: string): boolean {
  const u = url.toLowerCase()
  return (
    u.includes("onedrive.live.com") ||
    u.includes("1drv.ms") ||
    u.includes("1drv.ws") ||
    u.includes("sharepoint.com") ||
    u.includes("onedrive.com")
  )
}

export function isShortOneDriveUrl(url: string): boolean {
  const u = url.toLowerCase()
  return u.includes("1drv.ms") || u.includes("1drv.ws")
}

/** Convert OneDrive / SharePoint share links to embed-friendly URLs. */
export function toOneDriveEmbedUrl(raw: string): string {
  const url = String(raw || "").trim()
  if (!url) return ""

  if (url.includes("/embed") || url.includes("embed.aspx")) return url

  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes("onedrive.live.com")) {
      const cid = parsed.searchParams.get("cid")
      const resid = parsed.searchParams.get("id") || parsed.searchParams.get("resid")
      const authkey = parsed.searchParams.get("authkey") || parsed.searchParams.get("authKey")
      if (cid && resid) {
        const embed = new URL("https://onedrive.live.com/embed")
        embed.searchParams.set("cid", cid)
        embed.searchParams.set("resid", resid)
        embed.searchParams.set("em", "2")
        if (authkey) embed.searchParams.set("authkey", authkey)
        return embed.toString()
      }
    }

    if (parsed.hostname.includes("sharepoint.com")) {
      if (url.includes(":v:") || url.includes(":i:") || url.includes(":f:")) {
        const next = new URL(url)
        if (!next.searchParams.has("embed")) next.searchParams.set("embed", "1")
        return next.toString()
      }
    }
  } catch {
    /* ignore invalid URLs */
  }

  return url
}

export function isGoogleDriveUrl(url: string): boolean {
  const u = url.toLowerCase()
  return u.includes("drive.google.com") || u.includes("docs.google.com")
}

/** Extract a Google Drive / Docs file id from common share and open link formats. */
export function extractGoogleDriveFileId(raw: string): string | null {
  const url = String(raw || "").trim()
  if (!url) return null

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /\/document\/d\/([a-zA-Z0-9_-]+)/,
    /\/presentation\/d\/([a-zA-Z0-9_-]+)/,
    /\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/,
    /\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/,
  ]

  for (const re of patterns) {
    const m = url.match(re)
    if (m?.[1]) return m[1]
  }

  try {
    const parsed = new URL(url)
    const id = parsed.searchParams.get("id")
    if (id && /^[a-zA-Z0-9_-]+$/.test(id)) return id
  } catch {
    /* ignore */
  }

  return null
}

/** Convert Google Drive share/open/uc links to the embeddable /preview URL. */
export function toGoogleDrivePreviewUrl(raw: string): string {
  const url = String(raw || "").trim()
  if (!url) return ""
  if (/\/file\/d\/[^/?#]+\/preview(?:[?#]|$)/i.test(url)) return url

  const id = extractGoogleDriveFileId(url)
  if (id) return `https://drive.google.com/file/d/${id}/preview`
  return url
}

export function toVimeoEmbedUrl(raw: string): string | null {
  const m = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  return m?.[1] ? `https://player.vimeo.com/video/${m[1]}` : null
}

/**
 * Some lesson fields store "Title https://youtu.be/…" in one string.
 * Prefer an explicit YouTube/Vimeo/Drive match first, else the first absolute URL.
 */
export function sanitizeExternalVideoInput(raw: string | null | undefined): string {
  const input = String(raw || "").trim()
  if (!input) return ""

  const ytId = extractYouTubeId(input)
  if (ytId) return `https://www.youtube.com/watch?v=${ytId}`

  const absolute = input.match(/https?:\/\/[^\s<>"']+/i)?.[0]
  if (absolute) return absolute.replace(/[),.]+$/g, "")

  return input
}

export function resolveExternalVideo(raw: string | null | undefined): {
  mode: ExternalVideoMode
  youtubeId?: string
  iframeSrc?: string
  directSrc?: string
} {
  if (!raw?.trim()) return { mode: "direct" }
  const url = sanitizeExternalVideoInput(raw)

  const ytId = extractYouTubeId(url)
  if (ytId) return { mode: "youtube", youtubeId: ytId }

  const lower = url.toLowerCase()

  if (isGoogleDriveUrl(url)) {
    return { mode: "iframe", iframeSrc: toGoogleDrivePreviewUrl(url) }
  }

  const vimeo = toVimeoEmbedUrl(url)
  if (vimeo) return { mode: "iframe", iframeSrc: vimeo }

  if (lower.includes("player.vimeo.com/video/")) {
    return { mode: "iframe", iframeSrc: url }
  }

  if (isOneDriveOrSharePointUrl(url)) {
    return { mode: "iframe", iframeSrc: toOneDriveEmbedUrl(url) }
  }

  if (/^https?:\/\//i.test(url)) {
    return { mode: "direct", directSrc: url }
  }

  return { mode: "direct", directSrc: url }
}

/** Resolve a PDF URL to an embeddable iframe src (Google Drive, OneDrive, or direct). */
export function resolvePdfEmbedUrl(raw: string | null | undefined): string {
  if (!raw?.trim()) return ""
  const url = raw.trim()

  if (isGoogleDriveUrl(url)) {
    return toGoogleDrivePreviewUrl(url)
  }
  if (isOneDriveOrSharePointUrl(url)) {
    return toOneDriveEmbedUrl(url)
  }
  return url
}

export function normalizeLessonVideoUrl(raw: string | null | undefined): string | undefined {
  const url = sanitizeExternalVideoInput(raw)
  if (!url) return undefined
  const ytId = extractYouTubeId(url)
  if (ytId) return `https://www.youtube.com/watch?v=${ytId}`
  if (isGoogleDriveUrl(url)) {
    return toGoogleDrivePreviewUrl(url) || url
  }
  const vimeo = toVimeoEmbedUrl(url)
  if (vimeo) return vimeo
  if (!/^https?:\/\//i.test(url) && /^[\w.-]+\.[a-z]{2,}/i.test(url)) {
    return `https://${url}`
  }
  return url
}

export const EXTERNAL_VIDEO_LINK_PLACEHOLDER =
  "https://drive.google.com/... أو https://onedrive.live.com/... أو https://example.com/video.mp4"
