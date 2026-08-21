"use client"

import { useState, useEffect, useLayoutEffect } from "react"
import { m } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, GraduationCap, BookOpen, Users, Shield, Award, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"
import { cn } from "@/lib/utils"
import { isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"
import { MANARA_HERO_FALLBACK, manaraTenantCleanCopy } from "@/lib/manara-i18n-overrides"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { heroMinHeightStyle, parseHeroMinHeightVh } from "@/lib/hero-design"

function isMoneyMapTenant(cfg: Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("money-map") ||
    bn.includes("money map") ||
    sn.includes("money-map") ||
    sn.includes("money map") ||
    blob.includes("moneymap")
  )
}

/** CMS can override via siteContent.hero_title / hero_title_en. */
const MONEY_MAP_HERO_TITLE_FALLBACK_AR =
  "أول منصة عربية متخصصة في العلوم المالية والاقتصادية برؤية تطبيقية في الوطن العربي والشرق الأوسط"

const MONEY_MAP_HERO_TITLE_FALLBACK_EN =
  "The first Arabic platform specializing in financial and economic sciences with an applied vision in the Arab world and the Middle East."

type HeroFloatingIcon = {
  src: string
  alt?: string
}

const heroFloatingIconPlacements = [
  {
    className: "-left-10 top-8 h-16 w-16 xl:-left-14 xl:top-10 xl:h-20 xl:w-20",
    animate: { y: [0, -14, 0], rotate: [-8, 5, -8] },
    duration: 5.8,
  },
  {
    className: "-right-8 top-16 h-14 w-14 xl:-right-12 xl:top-20 xl:h-[72px] xl:w-[72px]",
    animate: { y: [0, 12, 0], rotate: [7, -6, 7] },
    duration: 6.4,
  },
  {
    className: "left-8 -bottom-8 h-14 w-14 xl:left-10 xl:-bottom-10 xl:h-[72px] xl:w-[72px]",
    animate: { y: [0, -10, 0], x: [0, 6, 0], rotate: [-5, 6, -5] },
    duration: 6,
  },
  {
    className: "right-10 -bottom-10 h-16 w-16 xl:right-12 xl:-bottom-12 xl:h-20 xl:w-20",
    animate: { y: [0, 13, 0], x: [0, -5, 0], rotate: [6, -7, 6] },
    duration: 6.8,
  },
] as const

function parseHeroFloatingIcons(raw?: string): HeroFloatingIcon[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item): HeroFloatingIcon | null => {
        if (typeof item === "string") {
          const src = item.trim()
          return src ? { src } : null
        }
        if (!item || typeof item !== "object") return null
        const src = String((item as { src?: unknown }).src || "").trim()
        if (!src) return null
        const alt = String((item as { alt?: unknown }).alt || "").trim()
        return alt ? { src, alt } : { src }
      })
      .filter((item): item is HeroFloatingIcon => Boolean(item))
  } catch {
    return []
  }
}

export function MedexHeroSection() {
  const { locale, t, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const brochureEnabled = themeCtx?.isFeatureEnabled("brochure") ?? false
  const coursesBrowseHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)
  const { branding } = usePlatformBranding()
  const [mounted, setMounted] = useState(false)
  const [moneyMapHost, setMoneyMapHost] = useState(false)
  const [isEmbryoBloomTenant, setIsEmbryoBloomTenant] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  function readMoneyMapFromBrowser(): boolean {
    if (typeof window === "undefined") return false
    const host = window.location.hostname.toLowerCase()
    if (/money[-_.]?map/i.test(host) || host.replace(/-/g, "").includes("moneymap")) return true
    if (typeof document === "undefined") return false
    const root = document.documentElement
    if (root.getAttribute("data-tenant-appearance") === "money-map-dark") return true
    const dh = (root.getAttribute("data-tenant-host") || "").toLowerCase()
    return dh.includes("money-map")
  }

  useLayoutEffect(() => {
    setMoneyMapHost(readMoneyMapFromBrowser())
  }, [themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name])

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsEmbryoBloomTenant(window.location.hostname.includes("embryobloom-academy."))
    }
  }, [])

  useEffect(() => {
    if (typeof document === "undefined") return
    const root = document.documentElement
    const sync = () => setMoneyMapHost(readMoneyMapFromBrowser())
    const obs = new MutationObserver(sync)
    obs.observe(root, { attributes: true, attributeFilter: ["data-tenant-appearance", "data-tenant-host"] })
    return () => obs.disconnect()
  }, [])

  const moneyMapUi = isMoneyMapTenant(themeCtx?.config) || moneyMapHost

  const heroImage = sc?.hero_image
  const heroImagesJson = sc?.hero_images_json
  const heroImagePos = sc?.hero_image_position || "right"
  const heroImageSize = sc?.hero_image_size || "large"
  const heroImageRadius = sc?.hero_image_radius || "24"
  const heroBgColor = sc?.hero_bg_color
  /** Design-tab background behind the hero (distinct from hero_image / background mode). */
  const heroBgImageDesign = sc?.hero_bg_image

  const parseHeroImages = (raw?: string): string[] => {
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map((x) => String(x || "").trim()).filter(Boolean)
      return []
    } catch {
      return raw.split("\n").map((s) => s.trim()).filter(Boolean)
    }
  }
  const heroImages = parseHeroImages(heroImagesJson)
  /** Primary hero still; carousel / full-bleed can fall back to the first carousel image. */
  const effectiveHeroImage = heroImage || heroImages[0] || ""
  const isBackgroundMode = Boolean(effectiveHeroImage) && heroImagePos === "background"
  const isImageLeft = Boolean(effectiveHeroImage) && heroImagePos === "left"
  const showDefaultHeroCard = sc?.hero_show_default_card !== "false"

  const manaraTenant = isManaraInstituteTenantConfig(themeCtx?.config)
  const mh = MANARA_HERO_FALLBACK[isAr ? "ar" : "en"]
  const displayHeroBadge = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en"),
        mh.badge,
        { tenantCfg: themeCtx?.config }
      )
    : siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en")
  const displayHeroSubtitle = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en"),
        mh.subtitle,
        { tenantCfg: themeCtx?.config }
      )
    : siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en")
  const displayHeroTitle = manaraTenant
    ? manaraTenantCleanCopy(
        siteContentLocaleText(sc, locale, "hero_title", "hero_title_en"),
        mh.title,
        { tenantCfg: themeCtx?.config }
      )
    : siteContentLocaleText(sc, locale, "hero_title", "hero_title_en").trim()

  const heroLayoutRaw = (sc?.hero_layout || "default").trim()
  const heroLayout = heroLayoutRaw === "centered" || heroLayoutRaw === "fullwidth" ? heroLayoutRaw : "default"
  const isCenteredLayout = heroLayout === "centered"
  const isFullWidthLayout = heroLayout === "fullwidth"

  const heroTextAlignRaw = (sc?.hero_text_align || "").trim()
  const heroTextAlign: "left" | "center" | "right" | null =
    heroTextAlignRaw === "left" || heroTextAlignRaw === "center" || heroTextAlignRaw === "right"
      ? heroTextAlignRaw
      : null

  const heroAlignTextClass = heroTextAlign
    ? heroTextAlign === "center"
      ? "text-center"
      : heroTextAlign === "left"
        ? "text-left"
        : "text-right"
    : isCenteredLayout
      ? "text-center"
      : "text-center lg:text-start"

  const heroAlignBlockClass = heroTextAlign
    ? cn(
        "w-full max-w-3xl",
        heroTextAlign === "center" && "mx-auto",
        heroTextAlign === "right" && "ml-auto mr-0",
        heroTextAlign === "left" && "mr-auto ml-0",
      )
    : isCenteredLayout
      ? "mx-auto w-full max-w-3xl"
      : "lg:max-w-[55%]"

  const heroAlignInlineClass = heroTextAlign
    ? heroTextAlign === "center"
      ? "mx-auto"
      : heroTextAlign === "right"
        ? "ml-auto mr-0"
        : "mr-auto ml-0"
    : isCenteredLayout
      ? "mx-auto"
      : ""

  const heroAlignSubtitleMx = heroTextAlign
    ? heroTextAlign === "center"
      ? "mx-auto"
      : heroTextAlign === "right"
        ? "ml-auto mr-0"
        : "mr-auto ml-0"
    : "mx-auto lg:mx-0"

  const heroAlignCtaJustify = heroTextAlign
    ? heroTextAlign === "center"
      ? "sm:justify-center"
      : heroTextAlign === "right"
        ? "sm:justify-end"
        : "sm:justify-start"
    : isCenteredLayout
      ? "sm:justify-center"
      : "sm:justify-center lg:justify-start"

  const overlayRaw = sc?.hero_overlay_opacity
  const overlayParsed =
    overlayRaw !== undefined && overlayRaw !== "" ? Number(overlayRaw) : Number.NaN
  const overlayAlpha = Number.isFinite(overlayParsed)
    ? Math.max(0, Math.min(100, overlayParsed)) / 100
    : isBackgroundMode
      ? 0.5
      : 0
  /** Darken photographic backgrounds (full-bleed hero or design BG image). */
  const showDarkOverlayLayer =
    overlayAlpha >= 0.001 && (isBackgroundMode || Boolean(heroBgImageDesign))

  const heroMinHeightVh = parseHeroMinHeightVh(sc)

  const useCarousel = heroImagePos !== "background" && heroImages.length >= 2
  const heroFloatingIcons = parseHeroFloatingIcons(sc?.hero_floating_icons_json).slice(
    0,
    heroFloatingIconPlacements.length
  )

  const carouselMediaColClass = cn(
    heroLayout === "centered"
      ? "relative mt-10 flex w-full flex-1 flex-col items-center justify-center"
      : cn(
          "relative mt-12 hidden flex-1 flex-col items-center justify-center lg:mt-0 lg:flex",
          isFullWidthLayout ? "lg:max-w-[48%]" : "lg:max-w-[50%]",
        ),
  )

  const heroImageMediaColClass = cn(
    heroLayout === "centered"
      ? "relative mt-10 flex w-full flex-1 flex-col items-center justify-center"
      : cn(
          "relative mt-12 hidden flex-1 flex-col items-center justify-center lg:mt-0 lg:flex",
          isFullWidthLayout ? "lg:max-w-[42%]" : "lg:max-w-[43%]",
        ),
  )

  const defaultCardMediaColClass = cn(
    heroLayout === "centered"
      ? "relative mt-10 flex w-full flex-1 flex-col items-center justify-center"
      : cn(
          "relative mt-12 hidden flex-1 flex-col items-center justify-center lg:mt-0 lg:flex lg:max-w-[43%]",
        ),
  )

  const textReveal = {
    hidden: { opacity: 1, y: 0 },
    visible: { opacity: 1, y: 0 },
  }
  const stagger = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0,
        delayChildren: 0,
      },
    },
  }

  const sideCards = [
    { id: "courses", icon: GraduationCap, label: isAr ? (sc?.feature_1_title || "دورات متميزة") : (sc?.feature_1_title_en || "Premium Courses"), sub: isAr ? (sc?.feature_1_desc?.slice(0, 30) || "تعلم من الخبراء") : (sc?.feature_1_desc_en?.slice(0, 30) || "Learn from experts") },
    { id: "training", icon: BookOpen, label: isAr ? (sc?.feature_3_title || "تدريب عملي") : (sc?.feature_3_title_en || "Practical Training"), sub: isAr ? "ورش عمل وتدريب" : "Workshops & Training" },
    { id: "community", icon: Users, label: isAr ? (sc?.feature_6_title || "مجتمع تعليمي") : (sc?.feature_6_title_en || "Learning Community"), sub: isAr ? "تواصل وشارك" : "Connect & Share" },
    { id: "quality", icon: Shield, label: isAr ? (sc?.feature_2_title || "شهادات معتمدة") : (sc?.feature_2_title_en || "Certified Diplomas"), sub: isAr ? "شهادات إتمام" : "Completion Certificates" },
  ]

  const easeOutSoft = "cubic-bezier(0.25, 0.46, 0.45, 0.94)" as const

  const imgSizeClass =
    heroImageSize === "small" ? "max-w-[280px]"
      : heroImageSize === "medium" ? "max-w-[380px]"
        : heroImageSize === "full" ? "max-w-full"
          : "max-w-[480px]"

  const renderHeroCarousel = () => {
    const ITEM_H = heroImageSize === "small" ? 140 : heroImageSize === "medium" ? 168 : 196
    const GAP = 10
    const STEP = ITEM_H + GAP
    const COLS = 2
    const VISIBLE_ROWS = 2 // = 4 visible images total
    const containerH = STEP * VISIBLE_ROWS - GAP
    const rowRadius = `${Math.max(12, Math.floor(Number(heroImageRadius) * 0.7))}px`

    const normalized = [...heroImages]
    if (normalized.length % COLS !== 0) normalized.push(normalized[0])
    const rows: string[][] = []
    for (let i = 0; i < normalized.length; i += COLS) {
      rows.push(normalized.slice(i, i + COLS))
    }
    const listRows = [...rows, ...rows]
    const distance = STEP * rows.length
    const secondsPerRow = 2.8
    const duration = Math.max(8, rows.length * secondsPerRow)

    return (
      <m.div
        initial={mounted ? { opacity: 0, x: isImageLeft ? (isRtl ? 48 : -48) : (isRtl ? -48 : 48) } : false}
        animate={mounted ? { opacity: 1, x: 0 } : undefined}
        transition={{
          type: "tween",
          duration: 0.85,
          delay: 0.35,
          ease: easeOutSoft,
        }}
        className={carouselMediaColClass}
      >
        <div className="relative w-full max-w-[640px] xl:max-w-[720px]">
          <div
            className="relative overflow-hidden shadow-2xl bg-white/5 border border-white/10"
            style={{ height: `${containerH}px`, borderRadius: `${heroImageRadius}px` }}
          >
            <m.div
              className="absolute inset-x-0 top-0"
              style={{ willChange: "transform" }}
              animate={{ y: [0, -distance] }}
              transition={{ type: "tween", duration, ease: "linear", repeat: Infinity }}
            >
              <div className="flex flex-col" style={{ gap: `${GAP}px` }}>
                {listRows.map((row, rowIdx) => (
                  <div
                    key={`row-${rowIdx}`}
                    className="grid grid-cols-2 gap-1.5"
                    style={{ height: `${ITEM_H}px` }}
                  >
                    {row.map((src, colIdx) => (
                      <div
                        key={`img-${rowIdx}-${colIdx}-${src}`}
                        className="overflow-hidden border border-white/10"
                        style={{ borderRadius: rowRadius }}
                      >
                        {/* Native img: carousel media is hidden on small screens — next/image priority was harming mobile PSI */}
                        <img
                          src={src}
                          alt={isAr ? (sc?.hero_title || branding.platformName) : (sc?.hero_title_en || branding.platformName)}
                          className="h-full w-full object-cover object-center"
                          loading={rowIdx === 0 && colIdx === 0 ? "eager" : "lazy"}
                          decoding="async"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </m.div>
          </div>
        </div>
      </m.div>
    )
  }

  const renderHeroImage = () => (
    <m.div
      initial={false}
      animate={{ opacity: 1, x: 0 }}
      className={heroImageMediaColClass}
    >
      <div className={`relative w-full ${imgSizeClass}`}>
        <div
          className="relative overflow-hidden shadow-2xl"
          style={{ borderRadius: `${heroImageRadius}px` }}
        >
          {/* Native img on lg-only columns: lazy on mobile breakpoints saves bandwidth; centered hero shows media on mobile — load eagerly */}
          <img
            src={effectiveHeroImage}
            alt={isAr ? (sc?.hero_title || "") : (sc?.hero_title_en || "")}
            className="w-full h-auto object-cover"
            style={{ borderRadius: `${heroImageRadius}px` }}
            loading={heroLayout === "centered" ? "eager" : "lazy"}
            decoding="async"
          />
        </div>
        {heroFloatingIcons.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block" aria-hidden>
            {heroFloatingIcons.map((icon, index) => {
              const placement = heroFloatingIconPlacements[index]
              return (
                <m.div
                  key={`${icon.src}-${index}`}
                  className={cn("absolute rounded-2xl", placement.className)}
                  initial={mounted ? { opacity: 0, scale: 0.72 } : false}
                  animate={
                    mounted
                      ? {
                          opacity: 1,
                          scale: 1,
                          ...placement.animate,
                        }
                      : undefined
                  }
                  transition={{
                    opacity: { duration: 0.4, delay: 0.85 + index * 0.12 },
                    scale: { duration: 0.45, delay: 0.85 + index * 0.12, ease: "easeOut" },
                    y: {
                      duration: placement.duration,
                      ease: "easeInOut",
                      repeat: Infinity,
                    },
                    x: {
                      duration: placement.duration,
                      ease: "easeInOut",
                      repeat: Infinity,
                    },
                    rotate: {
                      duration: placement.duration,
                      ease: "easeInOut",
                      repeat: Infinity,
                    },
                  }}
                >
                  <img
                    src={icon.src}
                    alt={icon.alt || ""}
                    className="h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(24,114,138,0.22)]"
                    loading="lazy"
                    decoding="async"
                  />
                </m.div>
              )
            })}
          </div>
        )}
      </div>
    </m.div>
  )

  const renderDefaultCard = () => (
    <m.div
      initial={mounted ? { opacity: 0, x: isRtl ? -48 : 48 } : false}
      animate={mounted ? { opacity: 1, x: 0 } : undefined}
      transition={{
        type: "tween",
        duration: 0.85,
        delay: 0.35,
        ease: easeOutSoft,
      }}
      className={defaultCardMediaColClass}
    >
      <div className="relative w-full max-w-[480px]">
        <m.div
          className="relative rounded-3xl bg-gradient-to-br from-medex-red to-red-700 p-8 shadow-2xl shadow-red-500/20"
          initial={mounted ? { opacity: 0, scale: 0.9 } : false}
          animate={mounted ? { opacity: 1, scale: 1 } : undefined}
          transition={{ type: "tween", duration: 0.7, delay: 0.5, ease: "easeOut" }}
        >
          <div className="absolute inset-0 rounded-3xl opacity-10" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 0.5px, transparent 0)`,
            backgroundSize: "20px 20px",
          }} />
          <div className="relative space-y-6 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="font-medex text-lg font-bold">{branding.platformName}</p>
                <p className="text-sm text-white/70">{displayHeroBadge}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {sideCards.map((item, i) => (
                <m.div
                  key={item.id}
                  initial={mounted ? { opacity: 0, y: 12 } : false}
                  animate={mounted ? { opacity: 1, y: 0 } : undefined}
                  transition={{
                    type: "tween",
                    duration: 0.4,
                    delay: 0.8 + i * 0.1,
                    ease: "easeOut",
                  }}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm p-4 border border-white/10"
                >
                  <item.icon className="h-5 w-5 mb-2 text-white/80" />
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-[11px] text-white/60 mt-0.5">{item.sub}</p>
                </m.div>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-2">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-8 w-8 rounded-full border-2 border-white/30 bg-white/20 backdrop-blur-sm" />
                ))}
              </div>
              <div className="ml-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-xs text-white/60 mt-0.5">{isAr ? "موثوق من طلابنا" : "Trusted by our students"}</p>
              </div>
            </div>
          </div>
        </m.div>
        {!isEmbryoBloomTenant && (
          <m.div
            className="absolute -top-4 -right-4 rounded-2xl bg-white p-3 shadow-xl border border-gray-100"
            initial={mounted ? { opacity: 0, scale: 0.8 } : false}
            animate={mounted ? { opacity: 1, scale: 1 } : undefined}
            transition={{ type: "tween", delay: 1.2, duration: 0.5, ease: "easeOut" }}
          >
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl bg-green-50 flex items-center justify-center">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-medex-dark">{isAr ? (sc?.feature_2_title || "شهادات معتمدة") : (sc?.feature_2_title_en || "Certified Diplomas")}</p>
                <p className="text-[10px] text-gray-400">{isAr ? "عند إتمام الدورة" : "Upon Completion"}</p>
              </div>
            </div>
          </m.div>
        )}
        {!isEmbryoBloomTenant && (
          <m.div
            className="absolute -bottom-4 -left-4 rounded-2xl bg-white p-3 shadow-xl border border-gray-100"
            initial={mounted ? { opacity: 0, scale: 0.8 } : false}
            animate={mounted ? { opacity: 1, scale: 1 } : undefined}
            transition={{ type: "tween", delay: 1.4, duration: 0.5, ease: "easeOut" }}
          >
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-medex-dark">{isAr ? (sc?.feature_3_title || "تدريب عملي") : (sc?.feature_3_title_en || "Practical Training")}</p>
                <p className="text-[10px] text-gray-400">{isAr ? "دورات بإشراف خبراء" : "Expert-Led Courses"}</p>
              </div>
            </div>
          </m.div>
        )}
      </div>
    </m.div>
  )

  const sectionStyle: React.CSSProperties = {}
  if (!isBackgroundMode && heroBgImageDesign) {
    sectionStyle.backgroundImage = `url(${heroBgImageDesign})`
    sectionStyle.backgroundSize = "cover"
    sectionStyle.backgroundPosition = "center"
  }
  if (heroBgColor) sectionStyle.backgroundColor = heroBgColor

  const heroBgAlt = isAr ? (sc?.hero_title || displayHeroSubtitle) : (sc?.hero_title_en || displayHeroSubtitle)

  const textContent = (
    <m.div
      className={cn(
        "relative z-10 flex-1",
        heroAlignBlockClass,
        heroAlignTextClass,
        isBackgroundMode ? "text-white" : "",
      )}
      initial={false}
      animate="visible"
      variants={stagger}
    >
      {displayHeroBadge ? (
      <m.div
        id="mm-hero-badge"
        variants={textReveal}
        custom={0}
        animate={
          isEmbryoBloomTenant
            ? { opacity: [0.88, 1, 0.88] }
            : undefined
        }
        transition={
          isEmbryoBloomTenant
            ? { type: "tween", duration: 4.8, ease: "easeInOut", repeat: Infinity }
            : undefined
        }
        className={cn(
          "mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] sm:text-sm",
          isBackgroundMode || moneyMapUi
            ? "border-white/30 bg-white/10 !text-white text-white backdrop-blur-sm [&_svg]:!text-white [&_svg]:stroke-white"
            : "border-[var(--color-primary)]/35 bg-[color-mix(in_srgb,var(--color-primary)_14%,transparent)] text-[var(--color-primary)]",
          heroAlignInlineClass,
        )}
      >
        <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {displayHeroBadge}
      </m.div>
      ) : null}

      {displayHeroTitle ? (
      <m.h1
        id="medex-hero-heading"
        variants={textReveal}
        custom={1}
        className={cn(
          "font-medex mb-6 font-bold tracking-tight",
          moneyMapUi && !isBackgroundMode
            ? "text-[48px] leading-[1.12]"
            : "text-4xl leading-[1.1] sm:text-5xl lg:text-[3.5rem] xl:text-6xl",
          isBackgroundMode
            ? "text-white"
            : moneyMapUi
              ? "text-white"
              : "text-body-theme",
        )}
      >
        {displayHeroTitle}
      </m.h1>
      ) : null}

      {displayHeroSubtitle ? (
      <m.p
        variants={textReveal}
        custom={2}
        className={`mb-8 max-w-xl whitespace-pre-line text-base leading-relaxed sm:text-lg ${heroAlignSubtitleMx} ${
          isBackgroundMode || moneyMapUi ? "text-white" : "text-body-theme-muted"
        }`}
      >
        {displayHeroSubtitle}
      </m.p>
      ) : null}

      <m.div
        variants={textReveal}
        custom={3}
        className={cn(
          "flex flex-row flex-wrap items-center gap-3",
          heroAlignCtaJustify,
        )}
      >
        <Button
          asChild
          size="lg"
          className={`group relative h-12 w-auto shrink-0 overflow-hidden rounded-xl px-6 text-sm font-semibold shadow-lg transition sm:h-14 sm:px-8 sm:text-base ${
            isBackgroundMode
              ? "bg-white text-medex-red hover:bg-white/90 shadow-white/20"
              : "bg-medex-red text-white hover:bg-medex-red-dark shadow-red-500/25"
          } ${isEmbryoBloomTenant ? "duration-300 hover:scale-[1.03]" : ""}`}
        >
          <Link href={coursesBrowseHref} className="inline-flex items-center justify-center gap-2">
            <GraduationCap className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden />
            {isAr ? (sc?.hero_cta_primary || "ابدأ التعلم الآن") : (sc?.hero_cta_primary_en || "Start Learning Now")}
            <ArrowRight
              className={`h-4 w-4 shrink-0 transition group-hover:translate-x-0.5 sm:h-5 sm:w-5 ${isRtl ? "rotate-180 group-hover:-translate-x-0.5" : ""}`}
              aria-hidden
            />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="lg"
          className={`h-12 w-auto shrink-0 rounded-xl border-2 px-6 text-sm font-semibold transition sm:h-14 sm:px-8 sm:text-base ${
            isBackgroundMode
              ? "border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
              : "border-[var(--color-body-text)]/20 bg-transparent text-body-theme hover:bg-[color-mix(in_srgb,var(--color-body-text)_10%,transparent)]"
          } ${isEmbryoBloomTenant ? "duration-300 hover:scale-[1.03]" : ""}`}
        >
          <Link href={coursesBrowseHref} className="inline-flex items-center justify-center gap-2">
            <BookOpen className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden />
            {isAr ? (sc?.hero_cta_secondary || "تصفح الدورات") : (sc?.hero_cta_secondary_en || "Browse Courses")}
          </Link>
        </Button>
        {sc?.show_community_button !== "false" && (
          <Link
            href="/community"
            className={`inline-flex h-12 w-auto shrink-0 items-center justify-center rounded-xl border-2 px-4 text-sm font-semibold transition sm:h-auto sm:border-0 sm:bg-transparent sm:text-base sm:underline-offset-4 sm:hover:underline sm:hover:bg-transparent ${
              isBackgroundMode
                ? "border-white/20 bg-white/10 text-white sm:text-white/90"
                : moneyMapUi
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20 sm:border-0 sm:bg-transparent sm:text-white"
                  : "border-[var(--color-body-text)]/15 bg-[color-mix(in_srgb,var(--color-body-text)_8%,transparent)] text-[var(--color-link)] hover:bg-[color-mix(in_srgb,var(--color-body-text)_14%,transparent)] sm:border-0 sm:bg-transparent"
            } ${isEmbryoBloomTenant ? "duration-300 hover:scale-[1.03]" : ""}`}
          >
            <Users className="h-4 w-4 mr-1.5" />
            {isAr ? "انضم للمجتمع" : "Join Our Network"}
          </Link>
        )}
      </m.div>
      {isEmbryoBloomTenant && brochureEnabled && (
        <m.div variants={textReveal} custom={4} className={cn("mt-3 flex", heroAlignCtaJustify)}>
          <Link
            href="/brochure"
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              isBackgroundMode || moneyMapUi
                ? "border-white/30 bg-white/10 text-white hover:bg-white/20"
                : "border-medex-red/25 bg-medex-red/5 text-medex-red hover:bg-medex-red/10"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            {isAr ? "حمّل البروشور" : "Download Brochure"}
          </Link>
        </m.div>
      )}
    </m.div>
  )

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)]"
      aria-labelledby="medex-hero-heading"
      style={{
        ...sectionStyle,
        ...(heroMinHeightVh !== null ? heroMinHeightStyle(heroMinHeightVh) : {}),
      }}
    >
      {isBackgroundMode && effectiveHeroImage ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          <Image
            src={effectiveHeroImage}
            alt={heroBgAlt || (isAr ? "Hero" : "Hero")}
            fill
            priority
            fetchPriority="high"
            className="object-cover object-center"
            sizes="100vw"
            quality={82}
          />
        </div>
      ) : null}
      {showDarkOverlayLayer ? (
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{ backgroundColor: `rgba(0,0,0,${overlayAlpha})` }}
          aria-hidden
        />
      ) : null}

      <div
        className={cn(
          "relative mx-auto flex h-full flex-col px-4 pb-10 pt-6 lg:gap-16 lg:pb-20 lg:pt-12",
          heroMinHeightVh === null && "min-h-[70vh] sm:min-h-[85vh]",
          isCenteredLayout
            ? "w-full max-w-4xl flex-col items-center justify-center gap-12 text-center lg:flex-col lg:justify-center lg:gap-14"
            : isFullWidthLayout
              ? "w-full max-w-none px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10 xl:px-14"
              : "container lg:flex-row lg:items-center lg:justify-between",
          !isCenteredLayout && "lg:flex-row lg:items-center lg:justify-between",
          showDarkOverlayLayer || isBackgroundMode ? "z-[2]" : "",
        )}
      >
        {isImageLeft ? (
          isCenteredLayout ? (
            <>
              {textContent}
              {effectiveHeroImage && heroImagePos !== "background"
                ? (useCarousel ? renderHeroCarousel() : renderHeroImage())
                : !isBackgroundMode && showDefaultHeroCard && renderDefaultCard()}
            </>
          ) : (
            <>
              {useCarousel ? renderHeroCarousel() : renderHeroImage()}
              {textContent}
            </>
          )
        ) : (
          <>
            {textContent}
            {effectiveHeroImage && heroImagePos !== "background"
              ? (useCarousel ? renderHeroCarousel() : renderHeroImage())
              : !isBackgroundMode && showDefaultHeroCard && renderDefaultCard()}
          </>
        )}
      </div>
    </section>
  )
}
