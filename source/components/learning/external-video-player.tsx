"use client"

import { useEffect, useMemo, useState } from "react"
import CustomVideoPlayer from "@/components/ui/custom-video-player"
import SelfHostedVideoPlayer from "@/components/learning/self-hosted-video-player"
import { api } from "@/hooks/use-api"
import {
  isShortOneDriveUrl,
  resolveExternalVideo,
} from "@/lib/external-video-url"

type Props = {
  videoUrl: string | null | undefined
  hlsUrl?: string | null
  hlsStatus?: string | null
  title: string
  onEnded?: () => void
  onProgress?: (currentTimeSeconds: number, durationSeconds: number) => void
  resolveRelativeUrl?: (path: string) => string
  className?: string
}

export function ExternalVideoPlayer({
  videoUrl,
  hlsUrl,
  hlsStatus,
  title,
  onEnded,
  onProgress,
  resolveRelativeUrl,
  className,
}: Props) {
  const [resolvedUrl, setResolvedUrl] = useState(String(videoUrl || "").trim())

  useEffect(() => {
    const raw = String(videoUrl || "").trim()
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
  }, [videoUrl])

  const playback = useMemo(() => {
    const raw = resolvedUrl
    if (!raw) return resolveExternalVideo(null)

    // Resolve YouTube / Drive / Vimeo first — lesson fields sometimes store
    // "Title https://youtu.be/…" which must not be treated as a relative path.
    const resolved = resolveExternalVideo(raw)
    if (resolved.mode === "youtube" || resolved.mode === "iframe") {
      return resolved
    }
    if (resolved.directSrc && /^https?:\/\//i.test(resolved.directSrc)) {
      return resolved
    }

    if (!/^https?:\/\//i.test(raw) && resolveRelativeUrl) {
      return { mode: "direct" as const, directSrc: resolveRelativeUrl(raw) }
    }

    return resolved
  }, [resolvedUrl, resolveRelativeUrl])

  const hlsStreamUrl = hlsUrl && hlsStatus === "READY" && resolveRelativeUrl ? resolveRelativeUrl(hlsUrl) : null

  if (hlsStreamUrl) {
    return (
      <SelfHostedVideoPlayer
        key={hlsStreamUrl}
        src={playback.directSrc ?? hlsStreamUrl}
        hlsSrc={hlsStreamUrl}
        hlsStatus="READY"
        title={title}
        onEnded={onEnded}
        onProgress={onProgress}
        className={className}
      />
    )
  }

  if (playback.mode === "youtube" && playback.youtubeId) {
    return (
      <CustomVideoPlayer
        key={playback.youtubeId}
        videoId={playback.youtubeId}
        title={title}
        onEnded={onEnded}
        onProgress={onProgress}
        disableQualityMenu
      />
    )
  }

  if (playback.mode === "iframe" && playback.iframeSrc) {
    return (
      <div className={`relative aspect-video w-full overflow-hidden rounded-lg bg-black ${className || ""}`}>
        <iframe
          key={playback.iframeSrc}
          src={playback.iframeSrc}
          title={title}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
      </div>
    )
  }

  if (playback.directSrc) {
    return (
      <SelfHostedVideoPlayer
        key={playback.directSrc}
        src={playback.directSrc}
        hlsSrc={hlsStreamUrl}
        hlsStatus={hlsStatus}
        title={title}
        onEnded={onEnded}
        onProgress={onProgress}
        className={className}
      />
    )
  }

  return (
    <div className="flex aspect-video w-full items-center justify-center bg-[#1a1a2e] text-white/60 text-sm">
      Unable to play this video
    </div>
  )
}
