"use client"

import Image from "next/image"
import { Check } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { TMCEDU_COLORS, TMCEDU_WORKSHOP_PROMO_IMAGE } from "@/lib/tmcedu"

const BULLETS = {
  ar: [
    "من سن 6 - 18 سنة",
    "برنامج مخصص يناسب كل فئة عمرية",
    "جلسة فردية بين الطالب والمدرس فقط",
  ],
  en: [
    "Ages 6 to 18",
    "A program tailored to every age group",
    "One-on-one session between student and teacher",
  ],
} as const

export function WorkshopPromoPanel() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const bullets = isAr ? BULLETS.ar : BULLETS.en

  return (
    <div className="flex flex-col items-center text-center lg:items-start lg:text-start">
      <h2
        className="text-2xl font-extrabold leading-snug sm:text-3xl lg:text-4xl"
        style={{ color: TMCEDU_COLORS.navy }}
      >
        {isAr ? (
          <>
            علّم طفلك البرمجة{" "}
            <span className="text-[#f59e0b]">أونلاين</span> مع مدرسين متخصصين
          </>
        ) : (
          <>
            Teach your child coding{" "}
            <span className="text-[#f59e0b]">online</span> with expert teachers
          </>
        )}
      </h2>

      <div className="relative mx-auto my-8 w-full max-w-md lg:mx-0">
        <Image
          src={TMCEDU_WORKSHOP_PROMO_IMAGE}
          alt={isAr ? "Technology Makers Club — TMC" : "Technology Makers Club — TMC"}
          width={1173}
          height={409}
          className="h-auto w-full max-w-lg object-contain"
          sizes="(max-width: 1024px) 100vw, 512px"
          priority
        />
      </div>

      <ul className="space-y-4 w-full max-w-md">
        {bullets.map((text) => (
          <li key={text} className="flex items-start gap-3 text-start">
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: TMCEDU_COLORS.cyan }}
            >
              <Check className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-base font-medium text-[#334155]">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
