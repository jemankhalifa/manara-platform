"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import SelfHostedVideoPlayer from "@/components/learning/self-hosted-video-player"
import CustomVideoPlayer from "@/components/ui/custom-video-player"
import api, { getApiBase } from "@/lib/api"

type QualityRow = { height: number; ready: boolean; downloading?: boolean }

interface YouTubeQualityPlayerProps {
  videoId: string
  courseId: string
  lessonId: string
  title?: string
  hlsUrl?: string | null
  hlsStatus?: string | null
  onEnded?: () => void
  onProgress?: (currentTimeSeconds: number, durationSeconds: number) => void
}

function buildStreamUrl(videoId: string, height: number, courseId: string, lessonId: string): string {
  const token = typeof window !== "undefined" ? localStorage.getItem("lms_token") : null
  const params = new URLSearchParams({
    height: String(height),
    courseId,
    lessonId,
  })
  if (token) params.set("token", token)
  return `${getApiBase()}/video/youtube/${videoId}/stream?${params.toString()}`
}

function getFullUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  if (typeof window !== "undefined") return window.location.origin + normalized
  return normalized
}

export default function YouTubeQualityPlayer({
  videoId,
  courseId,
  lessonId,
  title,
  hlsUrl,
  hlsStatus,
  onEnded,
  onProgress,
}: YouTubeQualityPlayerProps) {
  const hlsStreamUrl = hlsUrl && hlsStatus === "READY" ? getFullUrl(hlsUrl) : null
  const [qualities, setQualities] = useState<QualityRow[]>([])
  const [activeHeight, setActiveHeight] = useState<number | null>(null)
  const [streamSrc, setStreamSrc] = useState<string>("")
  const [resumeAt, setResumeAt] = useState(0)
  const [useEmbed, setUseEmbed] = useState(false)
  const [bootstrapping, setBootstrapping] = useState(true)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const videoTimeRef = useRef(0)

  const refreshQualities = useCallback(async () => {
    const res = await api.getYouTubeQualities(videoId, courseId, lessonId)
    if (!res.success || !res.data?.qualities) return null
    setQualities(res.data.qualities)
    return res.data.qualities as QualityRow[]
  }, [videoId, courseId, lessonId])

  const waitForQuality = useCallback(
    async (height: number, maxAttempts = 120) => {
      for (let i = 0; i < maxAttempts; i++) {
        const rows = (await refreshQualities()) ?? []
        const row = rows.find((q) => q.height === height)
        if (row?.ready) return true
        await new Promise((r) => setTimeout(r, 2000))
      }
      return false
    },
    [refreshQualities]
  )

  const applyStream = useCallback(
    (height: number) => {
      setActiveHeight(height)
      setStreamSrc(buildStreamUrl(videoId, height, courseId, lessonId))
    },
    [videoId, courseId, lessonId]
  )

  const ensurePlayingQuality = useCallback(
    async (height: number) => {
      let rows = qualities
      if (!rows.length) {
        rows = (await refreshQualities()) ?? []
      }

      const existing = rows.find((q) => q.height === height)
      if (existing?.ready) {
        applyStream(height)
        return
      }

      await api.prepareYouTubeQuality(videoId, height, courseId, lessonId)
      const ready = await waitForQuality(height)
      if (ready) {
        applyStream(height)
      }
    },
    [qualities, refreshQualities, applyStream, videoId, courseId, lessonId, waitForQuality]
  )

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      try {
        const rows = (await refreshQualities()) ?? []
        if (cancelled) return

        const readyRows = rows.filter((q) => q.ready).sort((a, b) => b.height - a.height)
        const initialHeight = readyRows[0]?.height ?? 480

        if (readyRows.length > 0) {
          applyStream(readyRows[0].height)
        } else {
          await api.prepareYouTubeQuality(videoId, initialHeight, courseId, lessonId)
          const ready = await waitForQuality(initialHeight)
          if (cancelled) return
          if (ready) applyStream(initialHeight)
          else setUseEmbed(true)
        }

        if (!cancelled) {
          for (const height of [1080, 720, 480, 360]) {
            if (height !== (readyRows[0]?.height ?? initialHeight)) {
              void api.prepareYouTubeQuality(videoId, height, courseId, lessonId)
            }
          }
        }
      } catch {
        if (!cancelled) setUseEmbed(true)
      } finally {
        if (!cancelled) setBootstrapping(false)
      }
    }

    void bootstrap()

    pollRef.current = setInterval(() => {
      void refreshQualities()
    }, 5000)

    return () => {
      cancelled = true
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [videoId, courseId, lessonId, refreshQualities, applyStream, waitForQuality])

  const handleProgressiveSelect = useCallback(
    async (height: number) => {
      if (height === activeHeight) return
      setResumeAt(videoTimeRef.current)
      await ensurePlayingQuality(height)
    },
    [activeHeight, ensurePlayingQuality]
  )

  if (hlsStreamUrl) {
    return (
      <SelfHostedVideoPlayer
        key={hlsStreamUrl}
        src={hlsStreamUrl}
        hlsSrc={hlsStreamUrl}
        hlsStatus="READY"
        title={title}
        onEnded={onEnded}
        onProgress={onProgress}
      />
    )
  }

  if (useEmbed) {
    return (
      <CustomVideoPlayer
        videoId={videoId}
        title={title}
        onEnded={onEnded}
        onProgress={onProgress}
        disableQualityMenu
      />
    )
  }

  if (bootstrapping && !streamSrc) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-[#0a0a0a] text-sm text-white/70">
        Loading video…
      </div>
    )
  }

  return (
    <div data-youtube-quality-player={videoId}>
      <SelfHostedVideoPlayer
        src={streamSrc}
        title={title}
        startTime={resumeAt}
        onEnded={onEnded}
        onProgress={(current, duration) => {
          videoTimeRef.current = current
          onProgress?.(current, duration)
        }}
        progressiveQualities={qualities}
        progressiveHeight={activeHeight}
        onProgressiveQualitySelect={handleProgressiveSelect}
      />
    </div>
  )
}
