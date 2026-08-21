"use client"

import { useEffect, useMemo, useState } from "react"
import { Play } from "lucide-react"
import CustomVideoPlayer from "@/components/ui/custom-video-player"
import { api } from "@/hooks/use-api"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import {
  extractYouTubeId,
  isShortOneDriveUrl,
  resolveExternalVideo,
} from "@/lib/external-video-url"

function resolveVideoSrc(url: string): string {
  const resolved = toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
  if (resolved.startsWith("http://") || resolved.startsWith("https://") || resolved.startsWith("/")) {
    return resolved
  }
  return `/${resolved.replace(/^\/+/, "")}`
}

export function MathapexPreviewVideo({
  url,
  poster,
  className = "",
}: {
  url?: string
  poster?: string
  className?: string
}) {
  const [playing, setPlaying] = useState(false)
  const [resolvedUrl, setResolvedUrl] = useState(String(url || "").trim())
  const trimmed = url?.trim()

  useEffect(() => {
    const raw = String(url || "").trim()
    if (!raw) {
      setResolvedUrl("")
      return
    }
    if (!isShortOneDriveUrl(raw)) {
      setResolvedUrl(raw)
      return
    }
    let cancelled = false
    api
      .resolveVideoUrl(raw)
      .then((res) => {
        if (cancelled) return
        const expanded = (res?.data as { url?: string } | undefined)?.url
        setResolvedUrl(expanded?.trim() || raw)
      })
      .catch(() => {
        if (!cancelled) setResolvedUrl(raw)
      })
    return () => {
      cancelled = true
    }
  }, [url])

  const playback = useMemo(() => {
    if (!resolvedUrl) return resolveExternalVideo(null)
    const resolved = resolveExternalVideo(resolvedUrl)
    if (resolved.mode === "youtube" || resolved.mode === "iframe") {
      return resolved
    }
    if (resolved.directSrc && /^https?:\/\//i.test(resolved.directSrc)) {
      return resolved
    }
    if (!/^https?:\/\//i.test(resolvedUrl)) {
      return { mode: "direct" as const, directSrc: resolveVideoSrc(resolvedUrl) }
    }
    return resolved
  }, [resolvedUrl])

  if (!trimmed) return null

  const ytId = extractYouTubeId(resolvedUrl || trimmed)
  const posterSrc =
    poster || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : undefined)

  if (playing) {
    if (playback.mode === "youtube" && playback.youtubeId) {
      return (
        <div className={`overflow-hidden rounded-xl bg-black ${className}`}>
          <CustomVideoPlayer videoId={playback.youtubeId} title="" disableQualityMenu />
        </div>
      )
    }
    if (playback.mode === "iframe" && playback.iframeSrc) {
      return (
        <iframe
          src={playback.iframeSrc}
          title="Video"
          className={`aspect-video w-full rounded-xl bg-black ${className}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )
    }
    return (
      <video
        src={playback.directSrc ? resolveVideoSrc(playback.directSrc) : resolveVideoSrc(trimmed)}
        controls
        autoPlay
        playsInline
        className={`aspect-video w-full rounded-xl bg-black object-contain ${className}`}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={`group relative aspect-video w-full overflow-hidden rounded-xl bg-[#111827] ${className}`}
      aria-label="Play video"
    >
      {posterSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={posterSrc} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center bg-[#243044] text-sm text-white/50">Video</div>
      )}
      <div className="absolute inset-0 bg-black/25 transition group-hover:bg-black/40" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-lg transition group-hover:scale-105">
          <Play className="ms-0.5 h-6 w-6 text-medex-red" fill="currentColor" />
        </span>
      </span>
    </button>
  )
}
