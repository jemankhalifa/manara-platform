"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Star } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleText } from "@/lib/site-content-text"
import { SPEAKORA_COLORS } from "@/lib/speakora"
import { resolveImageUrl } from "@/lib/utils"

type ReviewItem = {
  id: string
  nameAr: string
  nameEn: string
  roleAr: string
  roleEn: string
  avatar: string
  textAr: string
  textEn: string
  rating: number
}

export function SpeakoraTestimonialsSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const title = siteContentLocaleText(sc, locale, "testimonials_title", "testimonials_title_en")

  const { data: apiReviews } = useApi(() => api.getFeaturedReviews(6, true))
  const testimonials: ReviewItem[] = Array.isArray(apiReviews)
    ? apiReviews.map((r: Record<string, unknown>) => ({
        id: String(r.id ?? ""),
        nameAr: String(r.nameAr ?? ""),
        nameEn: String(r.nameEn ?? ""),
        roleAr: String(r.roleAr ?? ""),
        roleEn: String(r.roleEn ?? ""),
        avatar: String(r.avatar ?? "/user-avatar.png"),
        textAr: String(r.textAr ?? ""),
        textEn: String(r.textEn ?? ""),
        rating: Number(r.rating ?? 5),
      }))
    : []

  const [active, setActive] = useState(0)
  const max = Math.max(0, testimonials.length - 1)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const next = useCallback(() => {
    setActive((p) => (p >= max ? 0 : p + 1))
  }, [max])

  useEffect(() => {
    if (testimonials.length <= 1) return
    intervalRef.current = setInterval(next, 6000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [next, testimonials.length])

  if (testimonials.length === 0) return null

  const visible = testimonials.slice(active, active + 3)
  const padded =
    visible.length >= 3
      ? visible
      : [...visible, ...testimonials.slice(0, 3 - visible.length)]

  return (
    <section id="testimonials" dir={dir} className="bg-white py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="mb-10 text-center text-2xl font-black text-[#042C24] sm:text-3xl">{title}</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {padded.map((t) => (
            <article
              key={`${t.id}-${active}`}
              className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < t.rating ? "fill-[#FFC107] text-[#FFC107]" : "fill-gray-200 text-gray-200"}`}
                  />
                ))}
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-gray-600">
                &ldquo;{isAr ? t.textAr : t.textEn || t.textAr}&rdquo;
              </p>
              <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-4">
                <div className="relative h-10 w-10 overflow-hidden rounded-full">
                  <Image
                    src={resolveImageUrl(t.avatar, "/user-avatar.png")}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="40px"
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#042C24]">
                    {isAr ? t.nameAr : t.nameEn || t.nameAr}
                  </p>
                  <p className="text-xs text-gray-500">{isAr ? t.roleAr : t.roleEn || t.roleAr}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
        {testimonials.length > 1 ? (
          <div className="mt-8 flex justify-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setActive(Math.min(i, max))}
                className="h-2.5 w-2.5 rounded-full transition"
                style={{
                  backgroundColor: i === active ? SPEAKORA_COLORS.emerald : "#D1D5DB",
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
