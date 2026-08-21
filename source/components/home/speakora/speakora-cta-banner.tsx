"use client"

import Image from "next/image"
import { MessageCircle, Sparkles } from "lucide-react"
import { CtaActionLink } from "@/components/cta/cta-action-link"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { SPEAKORA_COLORS } from "@/lib/speakora"
import { resolveImageUrl } from "@/lib/utils"

function CtaSparkle({ className }: { className?: string }) {
  return (
    <Sparkles
      className={className}
      style={{ color: SPEAKORA_COLORS.gold }}
      aria-hidden
    />
  )
}

function TrialArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 32"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M4 20 C 35 8, 55 28, 88 14"
        stroke={SPEAKORA_COLORS.gold}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M82 10 L92 14 L82 18"
        stroke={SPEAKORA_COLORS.gold}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SpeakoraCtaBanner() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const title = siteContentLocaleText(sc, locale, "cta_title", "cta_title_en")
  const subtitle = siteContentLocaleText(
    sc,
    locale,
    "cta_subtitle",
    "cta_subtitle_en",
    isAr
      ? "احجز حصتك الأولى وابدأ في تطوير لغتك الإنجليزية بثقة."
      : "Book your first session and start building your English with confidence.",
  )
  const button = siteContentLocaleText(sc, locale, "cta_button", "cta_button_en")
  const trialNote = siteContentLocaleText(
    sc,
    locale,
    "speakora_cta_trial_ar",
    "speakora_cta_trial_en",
    isAr ? "حصة تجريبية متاحة" : "Trial session available",
  )

  const ctaImage =
    resolveImageUrl((sc?.speakora_cta_image_url || "").trim(), "") || "/speakora-cta.webp"

  return (
    <section dir={dir} className="bg-white px-4 pt-10 pb-0 sm:px-6 lg:px-8">
      <div className="container mx-auto max-w-6xl">
        <div
          className="relative overflow-hidden rounded-t-[2rem] px-6 py-10 sm:px-10 sm:py-12 lg:px-14 lg:py-14"
          style={{ backgroundColor: SPEAKORA_COLORS.forest }}
        >
          <div
            className={`flex flex-col items-center gap-10 lg:items-center lg:justify-between ${
              isAr ? "lg:flex-row" : "lg:flex-row-reverse"
            }`}
          >
            <div className="relative mx-auto w-full max-w-[280px] shrink-0 sm:max-w-[320px] lg:mx-0 lg:w-[38%]">
              <CtaSparkle className="absolute -left-1 top-6 h-5 w-5 opacity-90" />
              <CtaSparkle className="absolute left-10 top-0 h-4 w-4 opacity-80" />
              <CtaSparkle className="absolute bottom-8 left-4 h-6 w-6 opacity-90" />
              <CtaSparkle className="absolute right-6 top-10 h-4 w-4 opacity-75" />
              <div className="relative mx-auto aspect-square w-full max-w-[260px]">
                <Image
                  src={ctaImage}
                  alt=""
                  fill
                  unoptimized
                  className="object-contain object-center drop-shadow-lg"
                  sizes="(max-width: 1024px) 260px, 320px"
                />
              </div>
              <MessageCircle
                className="absolute bottom-6 end-2 h-9 w-9 text-white/90"
                strokeWidth={1.5}
                aria-hidden
              />
            </div>

            <div className="w-full flex-1 text-center lg:text-start">
              <h2 className="text-2xl font-black leading-tight text-white sm:text-3xl lg:text-4xl">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base lg:mx-0 lg:ms-0">
                  {subtitle}
                </p>
              ) : null}

              <div
                className={`mt-8 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-start ${
                  isAr ? "sm:flex-row-reverse" : ""
                }`}
              >
                <div className="relative flex items-center gap-2 text-sm text-white/90">
                  <span>{trialNote}</span>
                  <TrialArrow
                    className={`hidden h-6 w-16 sm:block ${isAr ? "" : "scale-x-[-1]"}`}
                  />
                </div>
                <CtaActionLink
                  className="inline-flex min-w-[160px] items-center justify-center rounded-xl px-8 py-3.5 text-base font-bold text-[#042C24] shadow-md transition hover:brightness-95"
                  style={{ backgroundColor: SPEAKORA_COLORS.gold }}
                >
                  {button}
                </CtaActionLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
