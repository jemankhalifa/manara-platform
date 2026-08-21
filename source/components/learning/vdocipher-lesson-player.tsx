"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Loader2, SkipBack, SkipForward } from "lucide-react"
import { api } from "@/lib/api"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

const PLAYER_ORIGIN = "https://player.vdocipher.com"
const VDOCIPHER_API_SCRIPT = "https://player.vdocipher.com/v2/api.js"

type Props = {
  courseId: string
  lessonId: string
  onEnded?: () => void
}

declare global {
  interface Window {
    VdoPlayer?: {
      getInstance: (iframe: HTMLIFrameElement) => { video: HTMLVideoElement } | null | undefined
    }
  }
}

function loadVdocipherPlayerScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  if (window.VdoPlayer?.getInstance) return Promise.resolve()
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${VDOCIPHER_API_SCRIPT}"]`)
  if (existing) {
    return new Promise((resolve) => {
      if (window.VdoPlayer?.getInstance) {
        resolve()
        return
      }
      existing.addEventListener("load", () => resolve(), { once: true })
      setTimeout(resolve, 8000)
    })
  }
  return new Promise((resolve) => {
    const s = document.createElement("script")
    s.src = VDOCIPHER_API_SCRIPT
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => resolve()
    document.head.appendChild(s)
  })
}

export default function VdocipherLessonPlayer({
  courseId,
  lessonId,
  onEnded,
}: Props) {
  const { locale } = useI18n()
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading")
  const [message, setMessage] = useState("")
  const [iframeSrc, setIframeSrc] = useState<string | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const vdoVideoRef = useRef<HTMLVideoElement | null>(null)

  const loadOtp = useCallback(async () => {
    setPhase("loading")
    setMessage("")
    setIframeSrc(null)
    vdoVideoRef.current = null
    const res = await api.getVdocipherOtp(courseId, lessonId)
    if (!res.success || !res.data?.otp || !res.data?.playbackInfo) {
      setPhase("error")
      setMessage(res.message || (locale === "ar" ? "تعذر تحميل الفيديو" : "Could not load video"))
      return
    }
    const params = new URLSearchParams({
      otp: res.data.otp,
      playbackInfo: res.data.playbackInfo,
    })
    setIframeSrc(`${PLAYER_ORIGIN}/v2/?${params.toString()}`)
    setPhase("ready")
  }, [courseId, lessonId, locale])

  useEffect(() => {
    loadOtp()
  }, [loadOtp])

  const attachVdoPlayer = useCallback(async () => {
    const iframe = iframeRef.current
    if (!iframe) return
    await loadVdocipherPlayerScript()
    try {
      const ctor = window.VdoPlayer
      if (!ctor?.getInstance) return
      const player = ctor.getInstance(iframe)
      const v = player?.video ?? null
      vdoVideoRef.current = v
    } catch {
      vdoVideoRef.current = null
    }
  }, [])

  const skipBy = useCallback((delta: number) => {
    const v = vdoVideoRef.current
    if (!v) return
    try {
      const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : v.currentTime + Math.abs(delta) + 1
      v.currentTime = Math.max(0, Math.min(dur, (v.currentTime || 0) + delta))
    } catch {
      /* proxy element may reject in edge cases */
    }
  }, [])

  useEffect(() => {
    if (!onEnded) return
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN) return
      const d = e.data
      if (d == null || typeof d !== "object") return
      const ev = (d as { event?: string; type?: string }).event ?? (d as { type?: string }).type
      if (ev === "ended" || ev === "complete") onEnded()
    }
    window.addEventListener("message", onMsg)
    return () => window.removeEventListener("message", onMsg)
  }, [onEnded])

  const rewLabel = locale === "ar" ? "إرجاع 5 ثوانٍ" : "Rewind 5 seconds"
  const fwdLabel = locale === "ar" ? "تقديم 5 ثوانٍ" : "Forward 5 seconds"

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {phase === "loading" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-white/80">
          <Loader2 className="h-10 w-10 animate-spin" aria-hidden />
          <p className="text-sm">{locale === "ar" ? "جاري تحميل الفيديو…" : "Loading video…"}</p>
        </div>
      )}
      {phase === "error" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-6 text-center text-white/90">
          <p className="text-sm">{message}</p>
          <Button type="button" variant="secondary" className="rounded-xl" onClick={() => loadOtp()}>
            {locale === "ar" ? "إعادة المحاولة" : "Retry"}
          </Button>
        </div>
      )}
      {iframeSrc && phase === "ready" && (
        <>
          <iframe
            ref={iframeRef}
            key={iframeSrc}
            title="VdoCipher"
            src={iframeSrc}
            className="h-full w-full border-0"
            allow="encrypted-media; autoplay; fullscreen"
            allowFullScreen
            onLoad={() => {
              void attachVdoPlayer()
              setTimeout(() => void attachVdoPlayer(), 400)
              setTimeout(() => void attachVdoPlayer(), 1200)
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center gap-1 pb-3">
            <div className="pointer-events-auto flex gap-0.5 rounded-lg bg-black/60 p-0.5 backdrop-blur-sm">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-0.5 px-2 text-white hover:bg-white/15 hover:text-white"
                onClick={() => skipBy(-5)}
                title={rewLabel}
                aria-label={rewLabel}
              >
                <SkipBack className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-semibold">5s</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-0.5 px-2 text-white hover:bg-white/15 hover:text-white"
                onClick={() => skipBy(5)}
                title={fwdLabel}
                aria-label={fwdLabel}
              >
                <SkipForward className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-semibold">5s</span>
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
