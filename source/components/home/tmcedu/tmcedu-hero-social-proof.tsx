"use client"

import Image from "next/image"
import { m } from "framer-motion"
import { Star } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { parseTmceduSocialProofJson, TMCEDU_HERO_STUDENT_AVATARS } from "@/lib/tmcedu"
import { cn, resolveImageUrl } from "@/lib/utils"

type Props = {
  centered?: boolean
  variant?: "dark" | "light"
}

export function TmceduHeroSocialProof({ centered = false, variant = "dark" }: Props) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const social = parseTmceduSocialProofJson(sc?.tmcedu_social_proof_json)

  const ratingText = isAr
    ? social.rating_text_ar || "موثوق من أكثر من 10,000 طالب حول العالم"
    : social.rating_text_en || "Trusted by 10,000+ students worldwide"

  const avatars = (social.avatar_urls?.length ? social.avatar_urls : [...TMCEDU_HERO_STUDENT_AVATARS])
    .filter(Boolean)
    .slice(0, 4)

  const isDark = variant === "dark"

  return (
    <m.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "mt-8 flex flex-wrap items-center gap-4 sm:mt-10",
        centered ? "justify-center" : "justify-start",
      )}
    >
      <div className="flex -space-x-3 rtl:space-x-reverse">
        {avatars.map((url, i) => (
          <div
            key={i}
            className={cn(
              "relative h-11 w-11 overflow-hidden rounded-full border-2 shadow-sm sm:h-12 sm:w-12",
              isDark ? "border-white/90" : "border-white ring-1 ring-slate-200",
            )}
          >
            <Image
              src={resolveImageUrl(url, "")}
              alt=""
              fill
              unoptimized
              className="object-cover"
              sizes="48px"
            />
          </div>
        ))}
      </div>

      <div className={cn(centered ? "text-center sm:text-start" : "")}>
        <div className={cn("flex gap-0.5", centered ? "justify-center sm:justify-start" : "")}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className="h-4 w-4 fill-[#FFC107] text-[#FFC107] sm:h-[18px] sm:w-[18px]"
              aria-hidden
            />
          ))}
        </div>
        <p
          className={cn(
            "mt-1.5 text-sm font-medium leading-snug sm:text-[15px]",
            isDark ? "text-white/92" : "text-slate-700",
          )}
        >
          {ratingText}
        </p>
      </div>
    </m.div>
  )
}
