"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Hls from "hls.js"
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

interface SelfHostedVideoPlayerProps {
  src: string
  hlsSrc?: string | null
  hlsStatus?: string | null
  title?: string
  onEnded?: () => void
  onProgress?: (currentTimeSeconds: number, durationSeconds: number) => void
  className?: string
  progressiveQualities?: Array<{ height: number; ready: boolean; downloading?: boolean }>
  progressiveHeight?: number | null
  onProgressiveQualitySelect?: (height: number) => void | Promise<void>
  startTime?: number
}

type SettingsPanel = "main" | "speed" | "quality"

function formatQualityLabel(height: number, isAr: boolean): string {
  if (height >= 1080) return "1080p"
  if (height >= 720) return "720p"
  if (height >= 480) return "480p"
  if (height >= 360) return "360p"
  return isAr ? `${height}p` : `${height}p`
}

export default function SelfHostedVideoPlayer({
  src,
  hlsSrc,
  hlsStatus,
  title,
  onEnded,
  onProgress,
  className,
  progressiveQualities,
  progressiveHeight = null,
  onProgressiveQualitySelect,
  startTime = 0,
}: SelfHostedVideoPlayerProps) {
  const appliedStartRef = useRef(false)
  const { dir, locale, t } = useI18n()
  const isRtl = dir === "rtl"
  const isAr = locale === "ar"

  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const manualQualityRef = useRef<number | null>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const controlsTimeoutRef = useRef<NodeJS.Timeout>(undefined)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [showControls, setShowControls] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [hasStarted, setHasStarted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsPanel, setSettingsPanel] = useState<SettingsPanel>("main")
  const [qualityLevels, setQualityLevels] = useState<Array<{ index: number; height: number }>>([])
  const [currentQualityIndex, setCurrentQualityIndex] = useState(-1)

  const useHls = Boolean(hlsSrc && hlsStatus === "READY")
  const useProgressiveQualities = Boolean(progressiveQualities?.length)

  const formatTime = useCallback((seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
    return `${m}:${s.toString().padStart(2, "0")}`
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    setIsPlaying(false)
    setHasStarted(false)
    setIsLoading(true)
    setCurrentTime(0)
    setDuration(0)
    setBuffered(0)
    setQualityLevels([])
    setCurrentQualityIndex(-1)
    appliedStartRef.current = false

    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    const parseLevelHeight = (level: { height?: number; width?: number; attrs?: { RESOLUTION?: string } }, index: number): number => {
      if (level.height && level.height > 0) return level.height
      const res = level.attrs?.RESOLUTION
      if (res) {
        const parts = res.split("x")
        const h = parseInt(parts[1] ?? "", 10)
        if (Number.isFinite(h) && h > 0) return h
      }
      const fallbackHeights = [1080, 720, 480, 360]
      return fallbackHeights[index] ?? 360
    }

    const updateLevels = (hls: Hls) => {
      const levels = hls.levels.map((level, index) => ({
        index,
        height: parseLevelHeight(level, index),
      }))
      setQualityLevels(levels.length > 0 ? levels : [])
      setCurrentQualityIndex(hls.currentLevel)
    }

    if (useHls && hlsSrc && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        startLevel: -1,
        capLevelToPlayerSize: false,
        maxBufferLength: 30,
      })
      hlsRef.current = hls
      manualQualityRef.current = null
      hls.loadSource(hlsSrc)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false)
        updateLevels(hls)
      })
      hls.on(Hls.Events.LEVEL_LOADED, () => {
        updateLevels(hls)
      })
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        setCurrentQualityIndex(data.level)
        manualQualityRef.current = data.level
      })
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          console.error("HLS fatal error", data)
          video.src = src
          setIsLoading(false)
        }
      })
    } else if (useHls && hlsSrc && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = hlsSrc
      setIsLoading(false)
    } else {
      video.src = src
      setIsLoading(false)
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }
  }, [src, hlsSrc, hlsStatus, useHls, startTime])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play()
    } else {
      video.pause()
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }, [])

  const handleVolumeChange = useCallback((val: number) => {
    const video = videoRef.current
    if (!video) return
    video.volume = val
    video.muted = val === 0
    setVolume(val)
    setIsMuted(val === 0)
  }, [])

  const handleSeek = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()
      const video = videoRef.current
      if (!video || !progressRef.current || duration <= 0) return
      const rect = progressRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      let pct = Math.max(0, Math.min(1, x / rect.width))
      if (isRtl) pct = 1 - pct
      video.currentTime = pct * duration
      setCurrentTime(pct * duration)
    },
    [duration, isRtl]
  )

  const skip = useCallback(
    (seconds: number) => {
      const video = videoRef.current
      if (!video) return
      const next = Math.max(0, Math.min(duration, video.currentTime + seconds))
      video.currentTime = next
      setCurrentTime(next)
    },
    [duration]
  )

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      void containerRef.current.requestFullscreen()
      setIsFullscreen(true)
    } else {
      void document.exitFullscreen()
      setIsFullscreen(false)
    }
  }, [])

  const changePlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current
    if (!video) return
    video.playbackRate = rate
    setPlaybackRate(rate)
    setShowSettings(false)
    setSettingsPanel("main")
  }, [])

  const changeQuality = useCallback((levelIndex: number) => {
    if (useProgressiveQualities && progressiveQualities) {
      if (levelIndex < 0) return
      const level = progressiveQualities.find((q) => q.height === levelIndex)
      if (!level) return
      void onProgressiveQualitySelect?.(level.height)
      setShowSettings(false)
      setSettingsPanel("main")
      return
    }

    const hls = hlsRef.current
    const video = videoRef.current
    if (!hls || !video) return

    manualQualityRef.current = levelIndex
    setIsLoading(true)

    if (levelIndex < 0) {
      hls.currentLevel = -1
      hls.loadLevel = -1
      setCurrentQualityIndex(-1)
    } else {
      hls.loadLevel = levelIndex
      hls.nextLevel = levelIndex
      hls.currentLevel = levelIndex
      setCurrentQualityIndex(levelIndex)
      const t = video.currentTime
      if (Number.isFinite(t) && t > 0.1) {
        video.currentTime = Math.max(0, t - 0.05)
      }
    }

    window.setTimeout(() => setIsLoading(false), 600)
    setShowSettings(false)
    setSettingsPanel("main")
  }, [useProgressiveQualities, progressiveQualities, onProgressiveQualitySelect])

  const handleMouseMove = useCallback(() => {
    setShowControls(true)
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000)
    }
  }, [isPlaying])

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", handleFsChange)
    return () => document.removeEventListener("fullscreenchange", handleFsChange)
  }, [])

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0
  const currentQualityLabel = useProgressiveQualities
    ? progressiveHeight
      ? formatQualityLabel(progressiveHeight, isAr)
      : t("video.auto")
    : currentQualityIndex < 0
      ? t("video.auto")
      : formatQualityLabel(
          qualityLevels.find((l) => l.index === currentQualityIndex)?.height ?? 0,
          isAr
        )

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
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        playsInline
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true)
          setHasStarted(true)
          setIsLoading(false)
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => {
          setIsLoading(false)
          const video = videoRef.current
          if (video && startTime > 0 && !appliedStartRef.current) {
            appliedStartRef.current = true
            video.currentTime = startTime
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => {
          const el = e.currentTarget
          setCurrentTime(el.currentTime)
          if (el.buffered.length > 0 && el.duration > 0) {
            const end = el.buffered.end(el.buffered.length - 1)
            setBuffered((end / el.duration) * 100)
          }
          onProgress?.(el.currentTime, el.duration || 0)
        }}
        onEnded={onEnded}
        onError={() => setIsLoading(false)}
      />

      {hlsStatus === "PROCESSING" && (
        <div className="absolute top-3 end-3 z-40 rounded-full bg-black/60 px-3 py-1 text-xs text-white/80 backdrop-blur-sm">
          {t("video.processing")}
        </div>
      )}
      {hlsStatus === "FAILED" && (
        <div className="absolute top-3 end-3 z-40 rounded-full bg-red-900/70 px-3 py-1 text-xs text-red-200 backdrop-blur-sm">
          {isAr ? "جودة الفيديو غير متوفرة" : "HD quality unavailable"}
        </div>
      )}

      <div
        className="absolute inset-0 z-10 cursor-pointer"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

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

      <AnimatePresence>
        {(showControls || !isPlaying) && hasStarted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-0 bottom-0 z-30"
          >
            <div className="bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-3 pt-16 sm:px-5 sm:pb-4">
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
                </div>
                <span className="min-w-[42px] text-end text-xs font-medium text-white/80 tabular-nums">
                  {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      togglePlay()
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10"
                  >
                    {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" fill="currentColor" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      skip(-10)
                    }}
                    className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 sm:flex"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      skip(10)
                    }}
                    className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 sm:flex"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleMute()
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    onClick={(e) => e.stopPropagation()}
                    className="hidden h-1 w-20 cursor-pointer accent-primary sm:block"
                  />
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowSettings(!showSettings)
                        if (showSettings) setSettingsPanel("main")
                      }}
                      className="flex h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium text-white/70 hover:bg-white/10"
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
                                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10"
                              >
                                <span>{t("video.speed")}</span>
                                <span className="text-white/50">
                                  {playbackRate === 1 ? (isAr ? "عادي" : "Normal") : `${playbackRate}x`}
                                </span>
                              </button>
                              {hlsStatus === "READY" ? (
                                <button
                                  onClick={() => setSettingsPanel("quality")}
                                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10"
                                >
                                  <span>{t("video.quality")}</span>
                                  <span className="text-white/50">{currentQualityLabel}</span>
                                </button>
                              ) : (
                                <button
                                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-sm text-white/40 cursor-not-allowed"
                                >
                                  <span>{t("video.quality")}</span>
                                  <span className="text-white/50">
                                    {hlsStatus === "PROCESSING" || hlsStatus === "PENDING"
                                      ? (isAr ? "جاري التجهيز" : "Preparing…")
                                      : (isAr ? "غير متوفرة" : "Unavailable")}
                                  </span>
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
                                    "flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-white/10",
                                    playbackRate === rate ? "text-primary font-semibold" : "text-white/80"
                                  )}
                                >
                                  {rate === 1 ? (isAr ? "عادي" : "Normal") : `${rate}x`}
                                </button>
                              ))}
                            </>
                          )}
                          {settingsPanel === "quality" && (
                            <>
                              <button
                                onClick={() => setSettingsPanel("main")}
                                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-white/50 hover:bg-white/5"
                              >
                                ← {t("video.quality")}
                              </button>
                              {useProgressiveQualities ? (
                                [...(progressiveQualities ?? [])]
                                  .sort((a, b) => b.height - a.height)
                                  .map((level) => (
                                    <button
                                      key={level.height}
                                      onClick={() => changeQuality(level.height)}
                                      className={cn(
                                        "flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-white/10 disabled:cursor-wait disabled:opacity-50",
                                        progressiveHeight === level.height
                                          ? "text-primary font-semibold"
                                          : "text-white/80"
                                      )}
                                    >
                                      {formatQualityLabel(level.height, isAr)}
                                      {!level.ready && (
                                        <Loader2 className="ms-auto h-3.5 w-3.5 animate-spin opacity-70" />
                                      )}
                                    </button>
                                  ))
                              ) : (
                                <>
                              <button
                                onClick={() => changeQuality(-1)}
                                className={cn(
                                  "flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-white/10",
                                  currentQualityIndex < 0 ? "text-primary font-semibold" : "text-white/80"
                                )}
                              >
                                {t("video.auto")}
                              </button>
                              {(qualityLevels.length > 0 ? [...qualityLevels].sort((a, b) => b.height - a.height) : []).map(
                                (level) => (
                                  <button
                                    key={`${level.index}-${level.height}`}
                                    onClick={() => changeQuality(level.index)}
                                    className={cn(
                                      "flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-white/10",
                                      currentQualityIndex === level.index
                                        ? "text-primary font-semibold"
                                        : "text-white/80"
                                    )}
                                  >
                                    {formatQualityLabel(level.height, isAr)}
                                  </button>
                                )
                              )}
                                </>
                              )}
                            </>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleFullscreen()
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10"
                  >
                    {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
