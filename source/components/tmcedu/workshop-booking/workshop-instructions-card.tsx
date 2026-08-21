"use client"

import { useI18n } from "@/lib/i18n"
import { TMCEDU_COLORS } from "@/lib/tmcedu"

const INSTRUCTIONS = {
  ar: [
    "انضم قبل 5 دقائق من بدء الحصة",
    "قم بحضور الحصة من خلال جهاز لابتوب أو كمبيوتر",
    "تأكد من سلامة الإنترنت والكاميرا والميكروفون",
    "يمكنك الانضمام من خلال لوحة التحكم الخاصة بك",
  ],
  en: [
    "Join 5 minutes before the session starts",
    "Attend from a laptop or desktop computer",
    "Make sure your internet, camera, and microphone work",
    "You can join from your dashboard",
  ],
} as const

export function WorkshopInstructionsCard() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const items = isAr ? INSTRUCTIONS.ar : INSTRUCTIONS.en

  return (
    <div
      className="rounded-2xl border bg-white/80 p-6 text-start"
      style={{ borderColor: "#dbeafe" }}
    >
      <h3 className="mb-4 text-lg font-bold" style={{ color: TMCEDU_COLORS.cyan }}>
        {isAr ? "إرشادات الحصة" : "Session instructions"}
      </h3>
      <ul className="space-y-3">
        {items.map((text) => (
          <li key={text} className="flex items-start gap-3 text-[#475569]">
            <span
              className="mt-2 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: TMCEDU_COLORS.cyan }}
            />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
