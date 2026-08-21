"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipForward,
  SkipBack,
  Settings,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useI18n } from "@/lib/i18n"

interface CustomVideoPlayerProps {
  videoId: string
  title?: string
  onEnded?: () => void
  onProgress?: (currentTimeSeconds: number, durationSeconds: number) => void
  className?: string
  disableQualityMenu?: boolean
}

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady: (() => void) | undefined
  }
}

let apiLoaded = false
let apiReady = false
const readyCallbacks: (() => void)[] = []

const YT_QUALITY_LABELS: Record<string, { en: string; ar: string }> = {
  auto: { en: "Auto", ar: "تلقائي" },
  hd1080: { en: "1080p", ar: "1080p" },
  hd720: { en: "720p", ar: "720p" },
  large: { en: "480p", ar: "480p" },
  medium: { en: "360p", ar: "360p" },
  small: { en: "240p", ar: "240p" },
  tiny: { en: "144p", ar: "144p" },
}

const YT_QUALITY_ORDER = ["auto", "hd1080", "hd720", "large", "medium", "small", "tiny"]

/** Full menu when YouTube embed API only reports `auto` (common before/during playback). */
const YT_QUALITY_MENU = ["auto", "hd1080", "hd720", "large", "medium", "small", "tiny"]

/** Scale YouTube iframe to fill the mount (display only — quality uses `vq` in playerVars). */
function fitYoutubeIframeToMount(player: { getIframe?: () => HTMLIFrameElement }) {
  try {
    const iframe = player.getIframe?.()
    if (!iframe) return
    iframe.removeAttribute("width")
    iframe.removeAttribute("height")
    iframe.style.position = "absolute"
    iframe.style.top = "50%"
    iframe.style.left = "50%"
    iframe.style.width = "100%"
    iframe.style.height = "100%"
    iframe.style.minWidth = "100%"
    iframe.style.minHeight = "100%"
    iframe.style.transform = "translate(-50%, -50%)"
    iframe.style.border = "0"
  } catch {
    /* noop */
  }
}

function getMountPlayerSize(mount: HTMLElement): { w: number; h: number } {
  const rect = mount.getBoundingClientRect()
  return {
    w: Math.round(Math.max(rect.width, 640)),
    h: Math.round(Math.max(rect.height, 360)),
  }
}

function mergeYouTubeQualities(reported: string[]): string[] {
  const unique = new Set(reported.filter(Boolean))
  const hasManualLevels = [...unique].some((q) => q !== "auto")
  if (hasManualLevels) {
    return YT_QUALITY_ORDER.filter((q) => unique.has(q))
  }
  return YT_QUALITY_MENU
}

function readYouTubeQualities(player: { getAvailableQualityLevels?: () => string[]; getPlaybackQuality?: () => string }) {
  const reported: string[] = player.getAvailableQualityLevels?.() ?? []
  const qualities = mergeYouTubeQualities(reported)
  const active = player.getPlaybackQuality?.() ?? "auto"
  return { qualities, active }
}

function formatYtQualityLabel(level: string, isAr: boolean): string {
  const labels = YT_QUALITY_LABELS[level]
  if (labels) return isAr ? labels.ar : labels.en
  return level
}

function loadYouTubeAPI() {
  if (apiReady) return Promise.resolve()
  if (apiLoaded) {
    return new Promise<void>((resolve) => {
      readyCallbacks.push(resolve)
    })
  }
  apiLoaded = true
  return new Promise<void>((resolve) => {
    readyCallbacks.push(resolve)
    const tag = document.createElement("script")
    tag.src = "https://www.youtube.com/iframe_api"
    const firstScript = document.getElementsByTagName("script")[0]
    firstScript?.parentNode?.insertBefore(tag, firstScript)
    window.onYouTubeIframeAPIReady = () => {
      apiReady = true
      readyCallbacks.forEach((cb) => cb())
      readyCallbacks.length = 0
    }
  })
}

export default function CustomVideoPlayer({
  videoId,
  title,
  onEnded,
  onProgress,
  className,
  disableQualityMenu = false,
}: CustomVideoPlayerProps) {
  const { dir, locale, t } = useI18n()
  const isRtl = dir === "rtl"
  const isAr = locale === "ar"
  const containerRef = useRef<HTMLDivElement>(null)
  const playerMountRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<any>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const controlsTimeoutRef = useRef<NodeJS.Timeout>(undefined)
  const animFrameRef = useRef<number>(undefined)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(80)
  const [currentTime, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [showControls, setShowControls] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [hasStarted, setHasStarted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsPanel, setSettingsPanel] = useState<"main" | "speed" | "quality">("main")
  const [showVolume, setShowVolume] = useState(false)
  const [availableQualities, setAvailableQualities] = useState<string[]>(YT_QUALITY_MENU)
  const [currentQuality, setCurrentQuality] = useState("auto")
  const [qualityRevision, setQualityRevision] = useState(0)
  const refreshYtQualitiesRef = useRef<(() => void) | null>(null)
  const preferredQualityRef = useRef("auto")
  const resumeAtRef = useRef(0)
  const shouldPlayRef = useRef(false)
  const lastVideoIdRef = useRef(videoId)

  const formatTime = useCallback((seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
    return `${m}:${s.toString().padStart(2, "0")}`
  }, [])

  useEffect(() => {
    let cancelled = false
    let createdPlayer: any = null

    stopProgressUpdate()
    const videoChanged = lastVideoIdRef.current !== videoId
    if (videoChanged) {
      lastVideoIdRef.current = videoId
      preferredQualityRef.current = "auto"
      resumeAtRef.current = 0
      shouldPlayRef.current = false
      setCurrentQuality("auto")
    }
    setIsPlaying(false)
    if (!videoChanged && resumeAtRef.current <= 0) {
      setHasStarted(false)
    }
    setIsLoading(true)
    if (videoChanged) {
      setCurrent(0)
      setDuration(0)
      setBuffered(0)
    }
    setShowControls(true)
    setShowSettings(false)
    setSettingsPanel("main")
    setShowVolume(false)
    if (videoChanged) {
      setAvailableQualities(YT_QUALITY_MENU)
    }
    refreshYtQualitiesRef.current = null
    playerRef.current = null

    const teardown = () => {
      stopProgressUpdate()
      if (createdPlayer) {
        try {
          createdPlayer.destroy()
        } catch {
          /* already destroyed */
        }
        createdPlayer = null
      }
      playerRef.current = null
      const mount = playerMountRef.current
      if (mount) {
        mount.replaceChildren()
      }
    }

    const initPlayer = async () => {
      await loadYouTubeAPI()
      if (cancelled || !window.YT?.Player) return

      const mount = playerMountRef.current
      if (!mount) return

      const mountId = `yt-player-${videoId}`
      mount.replaceChildren()
      const target = document.createElement("div")
      target.id = mountId
      target.className = "pointer-events-none h-full w-full"
      mount.appendChild(target)

      const quality = preferredQualityRef.current
      const { w: playerW, h: playerH } = getMountPlayerSize(mount)
      const resumeAt = resumeAtRef.current
      const shouldPlay = shouldPlayRef.current

      createdPlayer = new window.YT.Player(mountId, {
        videoId,
        width: playerW,
        height: playerH,
        playerVars: {
          controls: 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          iv_load_policy: 3,
          fs: 0,
          disablekb: 1,
          playsinline: 1,
          origin: window.location.origin,
          cc_load_policy: 0,
          autohide: 1,
          loop: 0,
          autoplay: 0,
          mute: 0,
          ...(quality !== "auto" ? { vq: quality } : {}),
        },
        events: {
          onReady: (e: any) => {
            if (cancelled) {
              try {
                e.target.destroy()
              } catch {
                /* noop */
              }
              return
            }
            playerRef.current = e.target
            setDuration(e.target.getDuration())
            e.target.setVolume(volume)
            fitYoutubeIframeToMount(e.target)
            if (quality !== "auto") {
              try {
                e.target.setPlaybackQuality(quality)
              } catch {
                /* noop */
              }
            }
            const refreshQualities = () => {
              if (cancelled || !playerRef.current) return
              try {
                const { qualities, active } = readYouTubeQualities(playerRef.current)
                setAvailableQualities(qualities)
                if (active && active !== "unknown") setCurrentQuality(active)
              } catch {
                setAvailableQualities(YT_QUALITY_MENU)
              }
            }
            refreshYtQualitiesRef.current = refreshQualities
            refreshQualities()
            if (resumeAt > 0) {
              e.target.seekTo(resumeAt, true)
              setCurrent(resumeAt)
              if (shouldPlay) {
                e.target.playVideo()
              } else {
                setIsLoading(false)
              }
            } else {
              setIsLoading(false)
            }
            window.setTimeout(refreshQualities, 1200)
          },
          onPlaybackQualityChange: (e: any) => {
            if (cancelled) return
            const q = e?.data
            if (q && typeof q === "string") setCurrentQuality(q)
          },
          onStateChange: (e: any) => {
            if (cancelled) return
            const state = e.data
            if (state === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true)
              setHasStarted(true)
              setIsLoading(false)
              startProgressUpdate()
              if (quality !== "auto") {
                try {
                  e.target.setPlaybackQuality(quality)
                } catch {
                  /* noop */
                }
              }
              fitYoutubeIframeToMount(e.target)
              refreshYtQualitiesRef.current?.()
              window.setTimeout(() => refreshYtQualitiesRef.current?.(), 800)
            } else if (state === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false)
              stopProgressUpdate()
            } else if (state === window.YT.PlayerState.ENDED) {
              setIsPlaying(false)
              stopProgressUpdate()
              onEnded?.()
            } else if (state === window.YT.PlayerState.BUFFERING) {
              setIsLoading(true)
              if (quality !== "auto") {
                try {
                  e.target.setPlaybackQuality(quality)
                } catch {
                  /* noop */
                }
              }
            }
            if (state !== window.YT.PlayerState.BUFFERING) {
              setIsLoading(false)
            }
          },
        },
      })

      if (cancelled && createdPlayer) {
        try {
          createdPlayer.destroy()
        } catch {
          /* noop */
        }
        createdPlayer = null
      }
    }

    void initPlayer()

    return () => {
      cancelled = true
      teardown()
    }
  }, [videoId, qualityRevision])

  const startProgressUpdate = useCallback(() => {
    let lastProgressSentAt = 0
    let lastQualityCheckAt = 0
    const update = () => {
      if (playerRef.current?.getCurrentTime) {
        const t = playerRef.current.getCurrentTime()
        setCurrent(t)
        const loaded = playerRef.current.getVideoLoadedFraction?.() ?? 0
        setBuffered(loaded * 100)

        const now = Date.now()
        if (onProgress && now - lastProgressSentAt >= 3000) {
          lastProgressSentAt = now
          try { onProgress(t, duration || 0) } catch {}
        }
        if (now - lastQualityCheckAt >= 4000) {
          lastQualityCheckAt = now
          refreshYtQualitiesRef.current?.()
        }
      }
      animFrameRef.current = requestAnimationFrame(update)
    }
    update()
  }, [onProgress, duration])

  const stopProgressUpdate = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
  }, [])

  const togglePlay = useCallback(() => {
    if (!playerRef.current) return
    if (isPlaying) {
      playerRef.current.pauseVideo()
    } else {
      playerRef.current.playVideo()
    }
  }, [isPlaying])

  const toggleMute = useCallback(() => {
    if (!playerRef.current) return
    if (isMuted) {
      playerRef.current.unMute()
      playerRef.current.setVolume(volume)
      setIsMuted(false)
    } else {
      playerRef.current.mute()
      setIsMuted(true)
    }
  }, [isMuted, volume])

  const handleVolumeChange = useCallback((val: number) => {
    if (!playerRef.current) return
    setVolume(val)
    playerRef.current.setVolume(val)
    if (val === 0) {
      playerRef.current.mute()
      setIsMuted(true)
    } else {
      playerRef.current.unMute()
      setIsMuted(false)
    }
  }, [])

  const handleSeek = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()
      if (!progressRef.current || !playerRef.current || duration <= 0) return
      const rect = progressRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      let pct = Math.max(0, Math.min(1, x / rect.width))
      if (isRtl) pct = 1 - pct
      playerRef.current.seekTo(pct * duration, true)
      setCurrent(pct * duration)
    },
    [duration, isRtl]
  )

  const skip = useCallback(
    (seconds: number) => {
      if (!playerRef.current) return
      const newTime = Math.max(0, Math.min(duration, currentTime + seconds))
      playerRef.current.seekTo(newTime, true)
      setCurrent(newTime)
    },
    [currentTime, duration]
  )

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }, [])

  const changePlaybackRate = useCallback((rate: number) => {
    if (!playerRef.current) return
    playerRef.current.setPlaybackRate(rate)
    setPlaybackRate(rate)
    setShowSettings(false)
    setSettingsPanel("main")
  }, [])

  const changeQuality = useCallback((level: string) => {
    if (!playerRef.current) return
    const player = playerRef.current
    const ct = player.getCurrentTime()
    const wasPlaying = isPlaying
    preferredQualityRef.current = level
    setCurrentQuality(level)
    setIsLoading(true)
    setShowSettings(false)
    setSettingsPanel("main")
    const q = level === "auto" ? "default" : level
    player.loadVideoById({ videoId, startSeconds: ct, suggestedQuality: q })
    if (!wasPlaying) {
      const check = () => {
        try { if (player.getPlayerState() === window.YT.PlayerState.PLAYING) player.pauseVideo() } catch {}
      }
      setTimeout(check, 150)
      setTimeout(check, 500)
    }
  }, [videoId, isPlaying])

  const handleMouseMove = useCallback(() => {
    setShowControls(true)
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000)
    }
  }, [isPlaying])

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener("fullscreenchange", handleFsChange)
    return () => document.removeEventListener("fullscreenchange", handleFsChange)
  }, [])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault()
          togglePlay()
          break
        case "ArrowRight":
          e.preventDefault()
          skip(10)
          break
        case "ArrowLeft":
          e.preventDefault()
          skip(-10)
          break
        case "m":
          e.preventDefault()
          toggleMute()
          break
        case "f":
          e.preventDefault()
          toggleFullscreen()
          break
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [togglePlay, skip, toggleMute, toggleFullscreen])

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative w-full overflow-hidden bg-[#0a0a0a]",
        isFullscreen ? "fixed inset-0 z-[9999]" : "aspect-video",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* YouTube iframe (hidden controls + branding) — mount shell owned by React; YT replaces children imperatively */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          ref={playerMountRef}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[115%] w-[115%] -translate-x-1/2 -translate-y-1/2 [&_iframe]:absolute [&_iframe]:left-1/2 [&_iframe]:top-1/2 [&_iframe]:h-full [&_iframe]:min-h-full [&_iframe]:w-full [&_iframe]:min-w-full [&_iframe]:-translate-x-1/2 [&_iframe]:-translate-y-1/2 [&_iframe]:border-0"
        />
      </div>

      {/* Permanent covers to hide any YouTube watermark / branding */}
      <div className="absolute bottom-0 inset-x-0 h-[60px] z-[5] pointer-events-none" style={{ background: "linear-gradient(to top, #0a0a0a 30%, transparent 100%)" }} />
      <div className="absolute top-0 inset-x-0 h-[50px] z-[5] pointer-events-none" style={{ background: "linear-gradient(to bottom, #0a0a0a 20%, transparent 100%)" }} />

      {/* Click to play/pause overlay — blocks all interactions with YouTube iframe */}
      <div
        className="absolute inset-0 z-10 cursor-pointer"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

      {/* Loading spinner */}
      <AnimatePresence>
        {isLoading && hasStarted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20"
          >
            <Loader2 className="h-12 w-12 animate-spin text-white/80" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Initial play button overlay */}
      <AnimatePresence>
        {!hasStarted && !isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-gradient-to-t from-black/80 via-black/40 to-black/30 cursor-pointer"
            onClick={togglePlay}
          >
            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-primary shadow-2xl shadow-primary/40 sm:h-24 sm:w-24"
            >
              <Play className="h-8 w-8 text-white sm:h-10 sm:w-10" fill="currentColor" />
            </motion.div>
            {title && (
              <p className="max-w-md px-4 text-center text-base font-semibold text-white/90 sm:text-lg">
                {title}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls overlay */}
      <AnimatePresence>
        {(showControls || !isPlaying) && hasStarted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-0 bottom-0 z-30"
          >
            {/* Gradient background */}
            <div className="bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-3 pt-16 sm:px-5 sm:pb-4">
              {/* Progress bar */}
              <div className="mb-3 flex items-center gap-3">
                <span className="min-w-[42px] text-xs font-medium text-white/80 tabular-nums">
                  {formatTime(currentTime)}
                </span>
                <div
                  ref={progressRef}
                  className="group/progress relative h-1.5 flex-1 cursor-pointer rounded-full bg-white/20 transition-all hover:h-2.5"
                  onClick={handleSeek}
                >
                  <div
                    className="absolute inset-y-0 start-0 rounded-full bg-white/20"
                    style={{ width: `${buffered}%` }}
                  />
                  <div
                    className="absolute inset-y-0 start-0 rounded-full bg-primary"
                    style={{ width: `${progressPct}%` }}
                  />
                  <div
                    className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-primary opacity-0 shadow-lg transition-opacity group-hover/progress:opacity-100"
                    style={{ insetInlineStart: `calc(${progressPct}% - 8px)` }}
                  />
                </div>
                <span className="min-w-[42px] text-end text-xs font-medium text-white/80 tabular-nums">
                  {formatTime(duration)}
                </span>
              </div>

              {/* Control buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); togglePlay() }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" fill="currentColor" />}
                  </button>

                  <button
                    onClick={(e) => { e.stopPropagation(); skip(-10) }}
                    className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:flex"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  <button
                    onClick={(e) => { e.stopPropagation(); skip(10) }}
                    className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:flex"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>

                  {/* Volume */}
                  <div
                    className="relative flex items-center"
                    onMouseEnter={() => setShowVolume(true)}
                    onMouseLeave={() => setShowVolume(false)}
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleMute() }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </button>
                    <AnimatePresence>
                      {showVolume && (
                        <motion.div
                          initial={{ width: 0, opacity: 0 }}
                          animate={{ width: 80, opacity: 1 }}
                          exit={{ width: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="hidden overflow-hidden sm:block"
                        >
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={isMuted ? 0 : volume}
                            onChange={(e) => handleVolumeChange(Number(e.target.value))}
                            onClick={(e) => e.stopPropagation()}
                            className="h-1 w-full cursor-pointer accent-primary"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {title && (
                    <span className="ms-2 hidden max-w-[200px] truncate text-sm font-medium text-white/70 lg:inline">
                      {title}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                  {/* Playback speed */}
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowSettings(!showSettings)
                        if (showSettings) setSettingsPanel("main")
                      }}
                      className="flex h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Settings className="h-4 w-4" />
                      <span className="hidden sm:inline">{playbackRate}x</span>
                    </button>
                    <AnimatePresence>
                      {showSettings && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute bottom-full end-0 mb-2 min-w-[180px] overflow-hidden rounded-xl border border-white/10 bg-[#1a1a2e]/95 py-1 shadow-2xl backdrop-blur-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {settingsPanel === "main" && (
                            <>
                              <button
                                onClick={() => setSettingsPanel("speed")}
                                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10"
                              >
                                <span>{t("video.speed")}</span>
                                <span className="text-white/50">{playbackRate === 1 ? (isAr ? "عادي" : "Normal") : `${playbackRate}x`}</span>
                              </button>
                              {!disableQualityMenu && availableQualities.length > 0 && (
                                <button
                                  onClick={() => setSettingsPanel("quality")}
                                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10"
                                >
                                  <span>{t("video.quality")}</span>
                                  <span className="text-white/50">{formatYtQualityLabel(currentQuality, isAr)}</span>
                                </button>
                              )}
                            </>
                          )}
                          {settingsPanel === "speed" && (
                            <>
                              <button
                                onClick={() => setSettingsPanel("main")}
                                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-white/50 hover:bg-white/5"
                              >
                                ← {t("video.speed")}
                              </button>
                              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                                <button
                                  key={rate}
                                  onClick={() => changePlaybackRate(rate)}
                                  className={cn(
                                    "flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-white/10",
                                    playbackRate === rate ? "text-primary font-semibold" : "text-white/80"
                                  )}
                                >
                                  {rate === 1 ? (isAr ? "عادي" : "Normal") : `${rate}x`}
                                </button>
                              ))}
                            </>
                          )}
                          {!disableQualityMenu && settingsPanel === "quality" && (
                            <>
                              <button
                                onClick={() => setSettingsPanel("main")}
                                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-white/50 hover:bg-white/5"
                              >
                                ← {t("video.quality")}
                              </button>
                              {availableQualities.map((level) => (
                                <button
                                  key={level}
                                  onClick={() => changeQuality(level)}
                                  className={cn(
                                    "flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-white/10",
                                    currentQuality === level ? "text-primary font-semibold" : "text-white/80"
                                  )}
                                >
                                  {formatYtQualityLabel(level, isAr)}
                                </button>
                              ))}
                            </>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    onClick={(e) => { e.stopPropagation(); toggleFullscreen() }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center play/pause feedback */}
      <AnimatePresence>
        {hasStarted && showControls && !isPlaying && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
              <Play className="h-7 w-7 text-white" fill="currentColor" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
