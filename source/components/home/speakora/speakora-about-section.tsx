"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { parseSpeakoraCredentialsJson, SPEAKORA_COLORS } from "@/lib/speakora"
import { resolveImageUrl } from "@/lib/utils"
import { AboutCtaHighlight } from "@/components/home/about-cta-highlight"

export function SpeakoraAboutSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const title = siteContentLocaleText(sc, locale, "about_title", "about_title_en")
  const subtitle = siteContentLocaleText(
    sc,
    locale,
    "speakora_about_subtitle_ar",
    "speakora_about_subtitle_en",
  )
  const body = siteContentLocaleText(sc, locale, "about_description", "about_description_en")
  const bodyParagraphs = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const cta = siteContentLocaleText(sc, locale, "speakora_about_cta_ar", "speakora_about_cta_en") || (isAr ? "تعرف على المزيد" : "Learn more")
  const aboutImage = resolveImageUrl(
    (sc?.speakora_about_image_url || sc?.hero_image || "").trim(),
    "",
  )
  const credentials = parseSpeakoraCredentialsJson(sc?.speakora_credentials_json)

  return (
    <section dir={dir} className="py-16 sm:py-20" style={{ backgroundColor: SPEAKORA_COLORS.lightGray }}>
      <div className="container mx-auto grid items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
        <div
          className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-2xl lg:mx-0"
          style={{ backgroundColor: SPEAKORA_COLORS.forest }}
        >
          {aboutImage ? (
            <Image
              src={aboutImage}
              alt=""
              fill
              unoptimized
              className="object-contain object-bottom"
              sizes="(max-width: 1024px) 100vw, 512px"
            />
          ) : (
            <div className="h-full w-full bg-gray-200" />
          )}
        </div>
        <div>
          <h2 className="text-2xl font-black text-[#042C24] sm:text-3xl">{title}</h2>
          {subtitle ? (
            <p className="mt-3 text-base font-semibold text-[#28A745]">{subtitle}</p>
          ) : null}
          {bodyParagraphs.length > 0 ? (
            <div className="mt-5 space-y-4">
              {bodyParagraphs.map((paragraph, i) => (
                <p key={i} className="text-base leading-8 text-gray-700">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            {credentials.map((c, i) => {
              const label = isAr ? c.label_ar : c.label_en || c.label_ar
              const subLabel = isAr ? c.sub_label_ar : c.sub_label_en || c.sub_label_ar
              return (
                <span
                  key={i}
                  className="flex min-w-[120px] flex-col items-center rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-center text-xs font-semibold text-[#042C24] shadow-sm"
                >
                  <span>{label}</span>
                  {subLabel ? <span className="mt-0.5 font-medium text-[#64748B]">{subLabel}</span> : null}
                </span>
              )
            })}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              asChild
              className="h-11 rounded-lg px-8 font-bold text-white hover:opacity-90"
              style={{ backgroundColor: SPEAKORA_COLORS.emerald }}
            >
              <Link href="/about">{cta}</Link>
            </Button>
            <AboutCtaHighlight variant="speakora" />
          </div>
        </div>
      </div>
    </section>
  )
}
