"use client"

import Image from "next/image"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { PageBuilderBlock } from "@/lib/tenant-theme"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { isTmceduTenant, TMCEDU_SUCCESS_STORIES_VIDEO } from "@/lib/tmcedu"
import { cn } from "@/lib/utils"

function pickLocalized(obj: any, locale: string, fallback?: string) {
  if (!obj || typeof obj !== "object") return fallback || ""
  const v = obj?.[locale] ?? obj?.en ?? obj?.ar
  return typeof v === "string" ? v : fallback || ""
}

function toEmbeddableUrl(raw: string): string {
  const url = String(raw || "").trim()
  if (!url) return ""
  const yt = url.match(
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  )
  if (yt?.[1]) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`
  return url
}

function isIframeUrl(url: string): boolean {
  return url.includes("youtube.com/embed/") || url.includes("player.vimeo.com/video/")
}

function resolveMediaUrl(path: string): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  if (typeof window !== "undefined") return window.location.origin + normalized
  return normalized
}

type StoryItem = { label?: string; text?: string; imageUrl?: string; videoUrl?: string }

function StoryVideo({ videoUrl, label, locale }: { videoUrl: string; label?: string; locale: string }) {
  const embedUrl = toEmbeddableUrl(videoUrl)
  const streamUrl = resolveMediaUrl(videoUrl)
  if (!embedUrl) return null

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/60 bg-black">
      {isIframeUrl(embedUrl) ? (
        <iframe
          src={embedUrl}
          title={label || (locale === "ar" ? "فيديو قصة نجاح" : "Success story video")}
          className="aspect-video w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <video src={streamUrl} controls preload="metadata" playsInline className="aspect-video w-full" />
      )}
    </div>
  )
}

export function SuccessStoriesBlock({ block }: { block: PageBuilderBlock }) {
  const { locale, dir } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const data: any = block.data || {}

  const title = pickLocalized(data.title, locale, "Success Stories")
  const subtitle = pickLocalized(
    data.subtitle,
    locale,
    "From Students to Embryologists; where learning transforms into real clinical confidence."
  )

  const legacyImageOnly = data.contentMode === "image"

  const items: StoryItem[] = Array.isArray(data.items)
    ? data.items
        .map((x: any) => ({
          label: typeof x?.label === "string" ? x.label : (typeof x?.name === "string" ? x.name : ""),
          // IMPORTANT: do not trim; preserve whitespace/newlines as entered by admin.
          text: typeof x?.text === "string" ? x.text : (typeof x?.story === "string" ? x.story : ""),
          imageUrl: typeof x?.imageUrl === "string" ? x.imageUrl : (typeof x?.image_url === "string" ? x.image_url : ""),
          videoUrl: typeof x?.videoUrl === "string" ? x.videoUrl : (typeof x?.video_url === "string" ? x.video_url : ""),
        }))
        .filter((x: StoryItem) => {
          const hasText = Boolean((x.text ?? "") !== "")
          const hasImage = Boolean((x.imageUrl || "").trim())
          const hasVideo = Boolean((x.videoUrl || "").trim())
          if (legacyImageOnly) return hasImage || hasText || hasVideo
          return hasText || hasImage || hasVideo
        })
    : []

  const speedSeconds = Math.max(1, Math.min(60, Number(data.speedSeconds || 15)))
  const cards = items.length
    ? items
    : [
        { label: locale === "ar" ? "طالب" : "Student", text: "Write the story text here..." },
        { label: locale === "ar" ? "طالب" : "Student", text: "Write the story text here..." },
        { label: locale === "ar" ? "طالب" : "Student", text: "Write the story text here..." },
      ]

  const trackRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [isEmbryobloomTenant, setIsEmbryobloomTenant] = useState(false)
  const [tmceduHost, setTmceduHost] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [offsetPx, setOffsetPx] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)
  const shouldAutoLoop = isEmbryobloomTenant && cards.length > 1
  const renderedCards = useMemo(
    () => (shouldAutoLoop ? [...cards, ...cards] : cards),
    [cards, shouldAutoLoop]
  )
  const embryoBloomSuccessSectionBg = "/Gemini_Generated_Image_2qgsur2qgsur2qgs.png"
  const configuredBackgroundImage =
    typeof data?.backgroundImageUrl === "string" && data.backgroundImageUrl.trim()
      ? data.backgroundImageUrl
      : typeof data?.background_image_url === "string" && data.background_image_url.trim()
        ? data.background_image_url
        : ""
  const firstStoryImage =
    typeof cards?.[0]?.imageUrl === "string" && cards[0].imageUrl.trim() ? cards[0].imageUrl : ""
  const embryoSuccessBgImage = isEmbryobloomTenant
    ? embryoBloomSuccessSectionBg
    : configuredBackgroundImage || firstStoryImage

  const measure = useCallback(() => {
    const track = trackRef.current
    const viewport = viewportRef.current
    if (!track || !viewport) return { trackWidth: 0, viewportWidth: 0, step: 0 }
    const trackWidth = track.scrollWidth
    const viewportWidth = viewport.clientWidth
    const firstCard = track.querySelector("article")
    const cardW = firstCard instanceof HTMLElement ? firstCard.getBoundingClientRect().width : 0
    const gap = 16 // gap-4
    const step = cardW > 0 ? cardW + gap : 0
    return { trackWidth, viewportWidth, step }
  }, [])

  const scrollToIndex = useCallback(
    (index: number) => {
      const { trackWidth, viewportWidth, step } = measure()
      if (!trackWidth || !viewportWidth || !step) return
      const cardW = Math.max(0, step - 16)
      const maxIndex = Math.max(0, cards.length - 1)
      const nextIndex = Math.max(0, Math.min(index, maxIndex))
      const maxOffset = Math.max(0, trackWidth - viewportWidth)
      const centeredOffset = nextIndex * step - (viewportWidth - cardW) / 2
      setActiveIndex(nextIndex)
      setOffsetPx(Math.max(0, Math.min(centeredOffset, maxOffset)))
    },
    [measure, cards.length],
  )

  const updateButtons = useCallback(() => {
    const { trackWidth, viewportWidth } = measure()
    const maxOffset = Math.max(0, trackWidth - viewportWidth)
    const loopWidth = shouldAutoLoop ? Math.max(0, trackWidth / 2) : 0
    if (shouldAutoLoop) {
      setCanPrev(true)
      setCanNext(loopWidth > 0)
      return
    }
    setCanPrev(activeIndex > 0)
    setCanNext(activeIndex < Math.max(0, cards.length - 1))
  }, [measure, activeIndex, cards.length, shouldAutoLoop])

  useEffect(() => {
    if (typeof window === "undefined") return
    const hostname = window.location.hostname.toLowerCase()
    const isHostMatch =
      hostname === "embryobloom-academy.e.anmka.com" ||
      hostname.includes("embryobloom-academy.")
    const businessName = String(themeCtx?.config?.business_name || "").toLowerCase()
    const isBrandMatch = businessName.includes("embryobloom")
    setIsEmbryobloomTenant(isHostMatch || isBrandMatch)
    setTmceduHost(
      hostname.includes("tmcedu-com") || hostname.replace(/-/g, "").includes("tmceducom"),
    )
  }, [themeCtx?.config?.business_name])

  const tmceduUi =
    tmceduHost ||
    isTmceduTenant(
      typeof window !== "undefined" ? window.location.hostname : "",
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name,
    )

  useEffect(() => {
    updateButtons()
    const onResize = () => scrollToIndex(activeIndex)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [updateButtons, activeIndex, scrollToIndex])

  useEffect(() => {
    if (shouldAutoLoop) return
    scrollToIndex(activeIndex)
  }, [activeIndex, scrollToIndex, shouldAutoLoop, cards.length])

  const nudge = useCallback(
    (dirSign: 1 | -1) => {
      if (shouldAutoLoop) {
        const { trackWidth, viewportWidth, step } = measure()
        if (!trackWidth || !viewportWidth || !step) return
        const loopWidth = Math.max(0, trackWidth / 2)
        setOffsetPx((prev) => {
          const next = prev + dirSign * step
          if (next < 0) return Math.max(0, loopWidth - step)
          if (next >= loopWidth) return 0
          return next
        })
        return
      }
      scrollToIndex(activeIndex + dirSign)
    },
    [measure, shouldAutoLoop, scrollToIndex, activeIndex],
  )

  useEffect(() => {
    if (!shouldAutoLoop) return
    const { trackWidth, viewportWidth, step } = measure()
    if (!trackWidth || !viewportWidth || !step) return
    const loopWidth = Math.max(0, trackWidth / 2)
    if (loopWidth <= 0) return

    // Smooth autoplay: speedSeconds means "seconds per one card step".
    const pxPerSecond = step / Math.max(1, speedSeconds)
    let raf = 0
    let lastTs = 0
    const animate = (ts: number) => {
      if (lastTs === 0) {
        lastTs = ts
        raf = window.requestAnimationFrame(animate)
        return
      }
      const dt = Math.max(0, (ts - lastTs) / 1000)
      lastTs = ts
      setOffsetPx((prev) => {
        const next = prev + pxPerSecond * dt
        return next >= loopWidth ? next - loopWidth : next
      })
      raf = window.requestAnimationFrame(animate)
    }
    raf = window.requestAnimationFrame(animate)

    return () => window.cancelAnimationFrame(raf)
  }, [shouldAutoLoop, measure, speedSeconds, cards.length])

  return (
    <section
      dir={dir}
      className="py-12 sm:py-16 bg-[var(--color-body-bg)] overflow-hidden"
      style={
        isEmbryobloomTenant && embryoSuccessBgImage
          ? {
              backgroundImage: `linear-gradient(rgba(255,255,255,0.78), rgba(255,255,255,0.78)), url("${embryoSuccessBgImage}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
    >
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div
                className="inline-flex rounded-full px-4 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--color-accent) 12%, white)",
                  color: "var(--color-accent)",
                  border: "1px solid color-mix(in srgb, var(--color-accent) 20%, white)",
                }}
              >
                {locale === "ar" ? "قصص نجاح" : "Success Stories"}
              </div>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-body-text)]">
                {title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600">
                {subtitle}
              </p>
            </div>
          </div>

          <div
            className={cn(
              "mt-8",
              tmceduUi
                ? "grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-10"
                : "relative",
            )}
            dir={tmceduUi ? "ltr" : undefined}
          >
            {tmceduUi ? (
              <div className="overflow-hidden rounded-3xl border border-slate-200/60 bg-black shadow-sm">
                <video
                  src={TMCEDU_SUCCESS_STORIES_VIDEO}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video h-full w-full object-contain"
                  aria-label={locale === "ar" ? "فيديو قصص النجاح" : "Success stories video"}
                />
              </div>
            ) : null}

            <div className={cn(tmceduUi ? "relative min-w-0" : "relative")} dir={tmceduUi ? dir : undefined}>
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-16"
              style={{ background: "linear-gradient(to right, var(--color-body-bg), transparent)" }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-16"
              style={{ background: "linear-gradient(to left, var(--color-body-bg), transparent)" }}
            />

            <div ref={viewportRef} className="overflow-hidden pb-2" dir="ltr">
              <div
                ref={trackRef}
                className="flex gap-4 w-max will-change-transform transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${-offsetPx}px, 0, 0)`,
                }}
              >
                {renderedCards.map((c, idx) => (
                  <article
                    key={`${c.label || "story"}-${idx}`}
                    className="w-[300px] sm:w-[420px] rounded-3xl border bg-white p-6 shadow-sm min-h-[320px] sm:min-h-[420px]"
                    style={{
                      borderColor: "color-mix(in srgb, var(--color-accent) 18%, #E2E8F0)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-[var(--color-body-text)]">
                        {(typeof c.label === "string" && c.label) ? c.label : (locale === "ar" ? "طالب" : "Student")}
                      </div>
                      {/* Removed decorative circle/square on the top-right per tenant request */}
                    </div>
                    {typeof c.text === "string" && c.text !== "" ? (
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                        {c.text}
                      </p>
                    ) : null}
                    {(c.imageUrl || "").trim() ? (
                      <div className="relative mt-4 h-[200px] sm:h-[260px] w-full overflow-hidden rounded-2xl bg-slate-50 border border-slate-200/60">
                        <Image
                          src={c.imageUrl || "/user-avatar.png"}
                          alt={c.label || (locale === "ar" ? "قصة نجاح" : "Success story")}
                          fill
                          className="object-contain"
                          sizes="(max-width: 640px) 268px, 388px"
                          quality={75}
                        />
                      </div>
                    ) : null}
                    {(c.videoUrl || "").trim() ? (
                      <StoryVideo videoUrl={c.videoUrl!.trim()} label={c.label} locale={locale} />
                    ) : null}
                  </article>
                ))}
              </div>
            </div>

            <div className="absolute bottom-3 right-3 flex items-center gap-2" dir="ltr">
              <button
                type="button"
                onClick={() => nudge(-1)}
                disabled={!canPrev}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                aria-label={locale === "ar" ? "السابق" : "Previous"}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => nudge(1)}
                disabled={!canNext}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                aria-label={locale === "ar" ? "التالي" : "Next"}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            </div>

            <div className={cn("text-center", tmceduUi ? "mt-8 lg:col-span-2" : "mt-5")} dir={dir}>
              <p
                className="text-sm sm:text-base font-medium text-[var(--color-body-text)]"
                dir={dir}
              >
                {locale === "ar"
                  ? "كل قصة هنا بدأت بخطوة أولى، مثل قصتك تمامًا."
                  : "Every success story here started with a first step, just like yours."}
              </p>
              <p
                className="mt-1 text-sm sm:text-base text-slate-600"
                dir={dir}
              >
                {locale === "ar"
                  ? "دليل أن التدريب الصحيح يغير كل شيء."
                  : "Proof that the right training can change everything."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

