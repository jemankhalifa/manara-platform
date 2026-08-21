"use client"

import Link from "next/link"
import Image from "next/image"
import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import {
  SPEAKORA_COLORS,
  getSpeakoraHeroImage,
  parseSpeakoraSocialProofJson,
} from "@/lib/speakora"
import { resolveImageUrl } from "@/lib/utils"
import { getCoursesBrowseHref } from "@/lib/tenant-theme"

export function SpeakoraHeroSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const coursesHref = getCoursesBrowseHref(themeCtx?.config?.pageConfig)

  const badge = siteContentLocaleText(sc, locale, "hero_badge", "hero_badge_en")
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
  const cambridgeLabel = siteContentLocaleText(
    sc,
    locale,
    "speakora_cambridge_label_ar",
    "speakora_cambridge_label_en",
  )

  const heroImage = resolveImageUrl(getSpeakoraHeroImage(sc), "")
  const cambridgeLogo = resolveImageUrl((sc?.speakora_cambridge_logo_url || "").trim(), "")
  const social = parseSpeakoraSocialProofJson(sc?.speakora_social_proof_json)
  const ratingText = isAr
    ? social.rating_text_ar || "4.9 - أكثر من 2,500 طالب"
    : social.rating_text_en || "4.9 - 2,500+ students"
  const avatars = (social.avatar_urls || []).filter(Boolean).slice(0, 4)

  const titleParts = highlight && title.includes(highlight)
    ? title.split(highlight)
    : null

  return (
    <section
      dir={dir}
      className="relative overflow-hidden text-white"
      style={{ backgroundColor: SPEAKORA_COLORS.forest }}
    >
      <div className="container relative mx-auto grid items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-20 lg:px-8">
        <div className="relative order-2 lg:order-1">
          {heroImage ? (
            <div
              className="relative mx-auto aspect-[4/5] max-w-md overflow-hidden rounded-2xl lg:mx-0"
              style={{ backgroundColor: SPEAKORA_COLORS.forest }}
            >
              <Image
                src={heroImage}
                alt=""
                fill
                unoptimized
                className="object-contain object-bottom"
                sizes="(max-width: 1024px) 100vw, 480px"
                priority
              />
            </div>
          ) : (
            <div className="mx-auto aspect-[4/5] max-w-md rounded-2xl bg-white/10 lg:mx-0" />
          )}
          {(cambridgeLogo || cambridgeLabel) && (
            <div className="absolute bottom-4 start-4 flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-lg">
              {cambridgeLogo ? (
                <Image src={cambridgeLogo} alt="Cambridge" width={72} height={28} className="h-7 w-auto object-contain" />
              ) : null}
              <span className="text-xs font-semibold text-[#042C24]">{cambridgeLabel}</span>
            </div>
          )}
        </div>

        <div className="order-1 max-w-xl lg:order-2">
          {badge ? (
            <p
              className="mb-4 inline-flex rounded-full px-3 py-1 text-sm font-semibold"
              style={{ backgroundColor: `${SPEAKORA_COLORS.emerald}33`, color: "#B8F5C8" }}
            >
              {badge}
            </p>
          ) : null}
          <h1 className="text-3xl font-black leading-tight sm:text-4xl lg:text-[2.65rem]">
            {titleParts ? (
              <>
                {titleParts[0]}
                <span style={{ color: SPEAKORA_COLORS.emerald }}>{highlight}</span>
                {titleParts[1]}
              </>
            ) : (
              title
            )}
          </h1>
          {subtitle ? <p className="mt-5 text-base leading-8 text-white/85 sm:text-lg">{subtitle}</p> : null}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-lg px-8 text-base font-bold text-white hover:opacity-90"
              style={{ backgroundColor: SPEAKORA_COLORS.emerald }}
            >
              <Link href="/register">{ctaPrimary}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-lg border-2 border-white bg-transparent px-8 text-base font-bold text-white hover:bg-white/10"
            >
              <Link href={coursesHref}>{ctaSecondary}</Link>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-[#FFC107] text-[#FFC107]" />
              ))}
            </div>
            <span className="text-sm font-medium text-white/90">{ratingText}</span>
            {avatars.length > 0 ? (
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {avatars.map((url, i) => (
                  <div
                    key={i}
                    className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#042C24]"
                  >
                    <Image src={resolveImageUrl(url, "")} alt="" fill className="object-cover" sizes="36px" />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
