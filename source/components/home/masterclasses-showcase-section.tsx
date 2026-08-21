"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import Link from "next/link"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { Carousel, CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel"
import { resolveImageUrl } from "@/lib/utils"

type MasterclassCard = {
  id: string
  title: string
  subtitle: string
  image: string
  href: string
}

function toText(input: unknown): string {
  return typeof input === "string" ? input : ""
}

export default function MasterclassesShowcaseSection() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const { data: apiInstructors, loading } = useApi(() => api.listInstructors({ limit: 100 }))
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  const cards = useMemo<MasterclassCard[]>(() => {
    if (!Array.isArray(apiInstructors) || apiInstructors.length === 0) return []
    return apiInstructors.map((instructor: Record<string, unknown>, idx) => ({
      id: String(instructor.id ?? `masterclass-${idx}`),
      title: isAr
        ? (toText(instructor.nameAr) || toText(instructor.name) || "Instructor")
        : (toText(instructor.nameEn) || toText(instructor.name) || "Instructor"),
      subtitle: isAr
        ? (toText(instructor.titleAr) || toText(instructor.title) || "مدرس")
        : (toText(instructor.titleEn) || toText(instructor.title) || "Instructor"),
      image: resolveImageUrl(toText(instructor.avatar), "/user-avatar.png"),
      href: `/instructors/${String(instructor.id ?? "")}`,
    }))
  }, [apiInstructors, isAr])

  useEffect(() => {
    if (!carouselApi || cards.length <= 4) return
    const id = window.setInterval(() => carouselApi.scrollNext(), 3500)
    return () => window.clearInterval(id)
  }, [carouselApi, cards.length])

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)] py-16 sm:py-20"
      style={sectionSurfaceStyle(sc, "features")}
    >
      <div className="container mx-auto px-4">
        <div className="mb-8 flex items-start justify-between gap-4 sm:mb-10">
          <div>
            <h2 className="text-2xl font-bold text-body-theme sm:text-3xl">
              {isAr ? "الدورات المميزة" : "Masterclasses"}
            </h2>
            <p className="mt-2 text-sm text-body-theme-muted sm:text-base">
              {isAr ? "تعلم من أفضل الخبراء في القانون والأعمال" : "Master law with top MENA counsels."}
            </p>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => carouselApi?.scrollPrev()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-primary)]/55 text-[var(--color-primary)] transition hover:bg-[color-mix(in_srgb,var(--color-primary)_16%,transparent)]"
              aria-label="Previous"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => carouselApi?.scrollNext()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-primary)]/55 text-[var(--color-primary)] transition hover:bg-[color-mix(in_srgb,var(--color-primary)_16%,transparent)]"
              aria-label="Next"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
          </div>
        ) : cards.length === 0 ? null : (
          <Carousel
            setApi={setCarouselApi}
            opts={{ align: "start", loop: cards.length > 4 }}
            className="w-full"
          >
            <CarouselContent className="-ml-3">
              {cards.map((card) => (
                <CarouselItem
                  key={card.id}
                  className="pl-3 basis-[78%] sm:basis-[48%] lg:basis-1/4"
                >
                  <Link href={card.href} className="block">
                    <article className="group relative h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-[#0c1227]">
                      <img
                        src={card.image}
                        alt={card.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/0" />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                        <h3 className="line-clamp-2 text-lg font-bold leading-tight">{card.title}</h3>
                        <p className="mt-1 text-sm text-white/85">{card.subtitle}</p>
                      </div>
                    </article>
                  </Link>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        )}
      </div>
    </section>
  )
}
