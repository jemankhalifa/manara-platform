"use client"

import Link from "next/link"
import Image from "next/image"
import { m } from "framer-motion"
import { ArrowLeft, CalendarDays, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { heroMinHeightStyle, parseHeroMinHeightVh, parseHeroWaveConfig } from "@/lib/hero-design"
import { HeroWaveSeparator } from "@/components/home/hero-wave-separator"
import {
  TMCEDU_COLORS,
  TMCEDU_HERO_TITLE_GRADIENT,
  splitTmceduHeroTitle,
} from "@/lib/tmcedu"
import { cn, resolveImageUrl } from "@/lib/utils"
import { getCoursesBrowseHref, isTenantPageEnabled } from "@/lib/tenant-theme"
import { TmceduHeroSocialProof } from "@/components/home/tmcedu/tmcedu-hero-social-proof"

const textReveal = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] as const },
  }),
}

export function TmceduHeroSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const theme = themeCtx?.config?.theme
  const primary = theme?.button_bg || theme?.primary_color || TMCEDU_COLORS.cyan
  const coursesHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)
  const communityEnabled =
    (themeCtx?.isFeatureEnabled("community") ?? false) &&
    isTenantPageEnabled(themeCtx?.config?.pageConfig, "community")

  const title = siteContentLocaleText(sc, locale, "hero_title", "hero_title_en")
  const highlight = siteContentLocaleText(
    sc,
    locale,
    "hero_title_highlight",
    "hero_title_highlight_en",
  )
  const subtitle = siteContentLocaleText(sc, locale, "hero_subtitle", "hero_subtitle_en")
  const ctaPrimary = siteContentLocaleText(sc, locale, "hero_cta_primary", "hero_cta_primary_en")
  const ctaSecondary = siteContentLocaleText(sc, locale, "hero_cta_secondary", "hero_cta_secondary_en")

  const textAlign = (sc?.hero_text_align || "left").trim().toLowerCase()
  const centered = textAlign === "center"
  const heroMinHeightVh = parseHeroMinHeightVh(sc)

  const heroImage = resolveImageUrl(
    (sc?.hero_bg_image || sc?.hero_image || "").trim(),
    "",
  )

  const overlayRaw = sc?.hero_overlay_opacity
  const overlayParsed =
    overlayRaw !== undefined && overlayRaw !== "" ? Number(overlayRaw) : Number.NaN
  const overlayAlpha = Number.isFinite(overlayParsed)
    ? Math.max(0, Math.min(100, overlayParsed)) / 100
    : heroImage
      ? 0.55
      : 0
  const showDarkOverlay = Boolean(heroImage) && overlayAlpha >= 0.001

  const { lead, accent } = splitTmceduHeroTitle(title, highlight || undefined)

  /** Block sits on the physical left; Arabic stays RTL-aligned inside a width-fit column. */
  const contentDir = isAr ? "rtl" : "ltr"
  const contentTextAlign = centered ? "text-center" : isAr ? "text-right" : "text-left"
  const contentCtaAlign = centered ? "justify-center" : isAr ? "justify-end" : "justify-start"
  const accentLineAlign = centered ? "mx-auto" : isAr ? "ms-auto" : "me-auto"
  const waveFill = theme?.body_bg || "var(--color-body-bg, #ffffff)"
  const heroWave = parseHeroWaveConfig(sc, waveFill)

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)]"
      aria-labelledby="tmcedu-hero-heading"
    >
      <div
        className={cn(
          "relative w-full",
          heroMinHeightVh === null
            ? "pb-12 sm:pb-16 lg:pb-8 min-h-[520px] sm:min-h-[560px] lg:min-h-[620px]"
            : "pb-6 sm:pb-8",
        )}
        style={heroMinHeightStyle(heroMinHeightVh)}
      >
        {heroImage ? (
          <>
            <Image
              src={heroImage}
              alt=""
              fill
              unoptimized
              className="object-cover object-center"
              sizes="100vw"
              priority
            />
            {showDarkOverlay ? (
              <div
                className="pointer-events-none absolute inset-0 z-[1]"
                style={{ backgroundColor: `rgba(0,0,0,${overlayAlpha})` }}
                aria-hidden
              />
            ) : null}
          </>
        ) : (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: TMCEDU_COLORS.navy }}
          />
        )}

        <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_12%_18%,rgba(33,174,230,0.22),transparent_42%)]" />

        <div
          className={cn(
            "container relative z-10 mx-auto px-4 sm:px-6 lg:px-8",
            isAr && !centered && "ps-2 sm:ps-3 lg:ps-4",
            heroMinHeightVh === null ? "py-12 sm:py-14 lg:py-16" : "py-6 sm:py-8",
          )}
        >
          <div
            className={cn(
              "flex w-full",
              centered ? "justify-center" : "justify-start",
              isAr && !centered && "-ms-2 sm:-ms-3 lg:-ms-4",
            )}
            dir="ltr"
          >
            <m.div
              initial="hidden"
              animate="visible"
              dir={contentDir}
              className={cn(
                "text-white",
                centered
                  ? "w-full max-w-3xl lg:max-w-[min(48rem,46vw)]"
                  : isAr
                    ? "w-fit max-w-[min(36rem,92vw)] sm:max-w-[min(40rem,58vw)] lg:max-w-[min(38rem,36vw)]"
                    : "w-full max-w-3xl lg:max-w-[min(48rem,46vw)]",
                contentTextAlign,
              )}
            >
              <m.h1
                id="tmcedu-hero-heading"
                variants={textReveal}
                custom={0}
                className="space-y-2 text-3xl font-black leading-[1.18] tracking-tight sm:space-y-3 sm:text-4xl sm:leading-[1.2] lg:space-y-2 lg:text-[clamp(1.875rem,0.75rem+1.65vw,2.75rem)] lg:leading-[1.15] xl:leading-[1.18]"
              >
                {lead ? <span className="block text-white">{lead}</span> : null}
                {accent ? (
                  <span
                    className="block bg-clip-text text-transparent"
                    style={{ backgroundImage: TMCEDU_HERO_TITLE_GRADIENT }}
                  >
                    {accent}
                  </span>
                ) : lead ? null : (
                  <span className="text-white">{title}</span>
                )}
              </m.h1>

              {accent ? (
                <m.div
                  variants={textReveal}
                  custom={0.5}
                  className={cn("mt-4 h-1 w-24 rounded-full lg:mt-[clamp(1rem,0.5rem+0.6vw,1.25rem)]", accentLineAlign)}
                  style={{ backgroundImage: TMCEDU_HERO_TITLE_GRADIENT }}
                  aria-hidden
                />
              ) : null}

              {subtitle ? (
                <m.p
                  variants={textReveal}
                  custom={1}
                  className={cn(
                    "mt-5 text-base leading-[1.45] text-white/88 sm:mt-6 sm:text-lg sm:leading-[1.5] lg:mt-5 lg:text-[clamp(0.9375rem,0.55rem+0.5vw,1.125rem)] lg:leading-[1.4]",
                    isAr ? "max-w-[min(34rem,90vw)]" : "max-w-xl lg:max-w-[min(32rem,38vw)]",
                  )}
                >
                  {subtitle}
                </m.p>
              ) : null}

              <m.div
                variants={textReveal}
                custom={2}
                className={cn(
                  "mt-8 flex flex-row gap-4 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:mt-[clamp(2rem,1.25rem+1vw,2.75rem)]",
                  contentCtaAlign,
                )}
              >
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full px-8 text-base font-bold text-white shadow-lg shadow-[#21aee6]/25 hover:opacity-95 lg:h-11 lg:px-7 lg:text-[clamp(0.875rem,0.75rem+0.12vw,1rem)] xl:h-12 xl:px-8 xl:text-base"
                  style={{
                    background: `linear-gradient(90deg, ${primary} 0%, #6366f1 55%, #a855f7 100%)`,
                  }}
                >
                  <Link href="/register" className="inline-flex items-center gap-2">
                    {ctaPrimary || (isAr ? "ابدأ التعلم الآن" : "Start Learning")}
                    <ArrowLeft
                      className={cn("h-5 w-5", !isRtl && "rotate-180")}
                      aria-hidden
                    />
                  </Link>
                </Button>

                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-2 border-white/35 bg-white/5 px-8 text-base font-bold text-white backdrop-blur-sm hover:bg-white/10 lg:h-11 lg:px-7 lg:text-[clamp(0.875rem,0.75rem+0.12vw,1rem)] xl:h-12 xl:px-8 xl:text-base"
                >
                  <Link href="/book-free-workshop" className="inline-flex items-center gap-2">
                    <CalendarDays className="h-5 w-5" aria-hidden />
                    {ctaSecondary || (isAr ? "احجز ورشة عمل مجانية" : "Book Free Workshop")}
                  </Link>
                </Button>

                {communityEnabled && sc?.show_community_button !== "false" ? (
                  <Link
                    href="/community"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-4 text-base font-semibold text-[#7ddcff] transition hover:text-white"
                  >
                    <Users className="h-5 w-5" aria-hidden />
                    {isAr ? "انضم للمجتمع" : "Join Community"}
                  </Link>
                ) : null}
              </m.div>

              <TmceduHeroSocialProof centered={centered} variant="dark" />
            </m.div>
          </div>
        </div>

        {heroWave ? <HeroWaveSeparator wave={heroWave} /> : null}
      </div>
    </section>
  )
}
