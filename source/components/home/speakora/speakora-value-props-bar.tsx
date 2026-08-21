"use client"

import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { parseSpeakoraValuePropsJson, SPEAKORA_COLORS } from "@/lib/speakora"
import { SpeakoraIcon } from "@/components/home/speakora/speakora-icon"

export function SpeakoraValuePropsBar() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const items = parseSpeakoraValuePropsJson(themeCtx?.config?.siteContent?.speakora_value_props_json)

  return (
    <section dir={dir} className="relative z-10 -mt-10 pb-4">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-6 rounded-2xl bg-white px-6 py-8 shadow-lg sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          {items.map((item, i) => (
            <div key={i} className="flex flex-col items-center text-center sm:items-start sm:text-start">
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2"
                style={{ borderColor: SPEAKORA_COLORS.emerald, color: SPEAKORA_COLORS.emerald }}
              >
                <SpeakoraIcon name={item.icon} className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-[#042C24]">
                {isAr ? item.title_ar : item.title_en || item.title_ar}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                {isAr ? item.desc_ar : item.desc_en || item.desc_ar}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
