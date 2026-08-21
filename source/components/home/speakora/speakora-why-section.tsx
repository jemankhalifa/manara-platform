"use client"

import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { parseSpeakoraWhyIconsJson, SPEAKORA_COLORS } from "@/lib/speakora"
import { SpeakoraIcon } from "@/components/home/speakora/speakora-icon"

export function SpeakoraWhySection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const title = siteContentLocaleText(sc, locale, "speakora_why_title", "speakora_why_title_en")
  const items = parseSpeakoraWhyIconsJson(sc?.speakora_why_icons_json)

  return (
    <section dir={dir} className="bg-white py-14 sm:py-18">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="mb-10 text-center text-2xl font-black text-[#042C24] sm:text-3xl">{title}</h2>
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item, i) => (
            <div key={i} className="flex flex-col items-center text-center">
              <div
                className="mb-3 flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: `${SPEAKORA_COLORS.emerald}18`, color: SPEAKORA_COLORS.emerald }}
              >
                <SpeakoraIcon name={item.icon} className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-[#042C24]">
                {isAr ? item.label_ar : item.label_en || item.label_ar}
              </p>
              {(isAr ? item.desc_ar : item.desc_en || item.desc_ar) ? (
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {isAr ? item.desc_ar : item.desc_en || item.desc_ar}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
