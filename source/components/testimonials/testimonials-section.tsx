"use client"

import { useRef, useCallback, useEffect, useState } from "react"
import { Star, Quote, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { useInViewCSS } from "@/hooks/use-in-view-css"
import { isManaraInstituteTenantConfig } from "@/lib/is-manara-institute-tenant"
import { manaraTenantCleanCopy } from "@/lib/manara-i18n-overrides"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel"

export type TestimonialItem = {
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

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${
            i < rating
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }`}
        />
      ))}
    </div>
  )
}

function TestimonialCard({
  testimonial,
  locale,
  calmMotion = false,
}: {
  testimonial: TestimonialItem
  locale: string
  calmMotion?: boolean
}) {
  return (
    <div className={`relative flex h-full flex-col rounded-2xl border border-gray-200/60 bg-white p-8 shadow-sm transition-all ${calmMotion ? "duration-400 hover:shadow-md hover:border-gray-300/70" : "duration-300 hover:shadow-lg hover:border-medex-red/20"}`}>
      <div className="absolute top-6 end-6 opacity-10">
        <Quote className="h-10 w-10 text-medex-red" />
      </div>
      <StarRating rating={testimonial.rating} />
      <p className="mt-5 flex-1 text-[15px] leading-relaxed text-gray-500">
        &ldquo;{locale === "ar" ? testimonial.textAr : testimonial.textEn}&rdquo;
      </p>
      <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-5">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-medex-red/20">
          <Image
            src={testimonial.avatar}
            alt={locale === "ar" ? testimonial.nameAr : testimonial.nameEn}
            width={48}
            height={48}
            className="object-cover"
          />
        </div>
        <div className="min-w-0">
          <h4 className="font-semibold text-medex-dark">
            {locale === "ar" ? testimonial.nameAr : testimonial.nameEn}
          </h4>
          <p className="text-sm text-gray-400">
            {locale === "ar" ? testimonial.roleAr : testimonial.roleEn}
          </p>
        </div>
      </div>
    </div>
  )
}

export function TestimonialsSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const manaraTenant = isManaraInstituteTenantConfig(themeCtx?.config)
  const [sectionRef, isInView] = useInViewCSS("-80px")
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()
  const [activeIndex, setActiveIndex] = useState(0)
  const [snapCount, setSnapCount] = useState(0)
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [isEmbryoBloomTenant, setIsEmbryoBloomTenant] = useState(false)

  const { data: apiTestimonials } = useApi(() => api.getFeaturedReviews(6, true))
  const testimonials = (() => {
    if (!apiTestimonials || !Array.isArray(apiTestimonials) || apiTestimonials.length === 0) return []
    return apiTestimonials.map((r: Record<string, unknown>) => ({
      id: String(r.id ?? ""),
      nameAr: (r.nameAr as string) || "",
      nameEn: (r.nameEn as string) || "",
      roleAr: (r.roleAr as string) || "",
      roleEn: (r.roleEn as string) || "",
      avatar: (r.avatar as string) || "/user-avatar.png",
      textAr: (r.textAr as string) || "",
      textEn: (r.textEn as string) || "",
      rating: Number(r.rating ?? 5),
    })) as TestimonialItem[]
  })()

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsEmbryoBloomTenant(window.location.hostname.includes("embryobloom-academy."))
    }
  }, [])

  useEffect(() => {
    if (!carouselApi) return
    const sync = () => {
      setActiveIndex(carouselApi.selectedScrollSnap())
      setSnapCount(carouselApi.scrollSnapList().length)
    }
    sync()
    carouselApi.on("select", sync)
    carouselApi.on("reInit", sync)
    return () => {
      carouselApi.off("select", sync)
      carouselApi.off("reInit", sync)
    }
  }, [carouselApi])

  const scrollNext = useCallback(() => {
    carouselApi?.scrollNext()
  }, [carouselApi])

  const scrollPrev = useCallback(() => {
    carouselApi?.scrollPrev()
  }, [carouselApi])

  useEffect(() => {
    if (!carouselApi || testimonials.length <= 1) return
    autoPlayRef.current = setInterval(scrollNext, isEmbryoBloomTenant ? 7000 : 5000)
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current)
    }
  }, [carouselApi, isEmbryoBloomTenant, scrollNext, testimonials.length])

  const pauseAutoPlay = useCallback(() => {
    if (autoPlayRef.current) clearInterval(autoPlayRef.current)
  }, [])

  const resumeAutoPlay = useCallback(() => {
    if (autoPlayRef.current) clearInterval(autoPlayRef.current)
    autoPlayRef.current = setInterval(scrollNext, isEmbryoBloomTenant ? 7000 : 5000)
  }, [isEmbryoBloomTenant, scrollNext])

  const isRtl = dir === "rtl"

  return (
    <section
      ref={sectionRef as React.RefObject<HTMLElement>}
      dir={dir}
      id="testimonials"
      className="relative overflow-hidden py-14 sm:py-20 lg:py-28 bg-[var(--color-body-bg)]"
      style={sectionSurfaceStyle(sc, "testimonials")}
    >
      <div className="container relative z-10 mx-auto px-4">
        <div
          className={`mb-12 text-center ${isInView ? "reveal-visible" : "reveal-hidden"}`}
        >
          <span className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.testimonials_title : (sc?.testimonials_title_en || sc?.testimonials_title),
                  isAr ? "آراء العملاء" : "Testimonials",
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.testimonials_title || "آراء العملاء")
                : (sc?.testimonials_title_en || "Testimonials")}
          </span>
          <h2 className="mb-3 text-3xl font-bold text-body-theme sm:text-4xl font-display">
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.testimonials_title : (sc?.testimonials_title_en || sc?.testimonials_title),
                  isAr ? "ماذا يقول عملاؤنا" : "What Our Clients Say",
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.testimonials_title || "ماذا يقول عملاؤنا")
                : (sc?.testimonials_title_en || "What Our Clients Say")}
          </h2>
          <p className="mx-auto max-w-xl text-base text-body-theme-muted">
            {manaraTenant
              ? manaraTenantCleanCopy(
                  isAr ? sc?.testimonials_subtitle : (sc?.testimonials_subtitle_en || sc?.testimonials_subtitle),
                  isAr ? "ماذا يقول طلابنا عنا" : "What our students say about us",
                  { tenantCfg: themeCtx?.config }
                )
              : isAr
                ? (sc?.testimonials_subtitle || "ماذا يقول طلابنا عنا")
                : (sc?.testimonials_subtitle_en || "What our students say about us")}
          </p>
        </div>

        <div
          className="relative"
          onMouseEnter={pauseAutoPlay}
          onMouseLeave={resumeAutoPlay}
        >
          {testimonials.length === 0 ? (
            <div className="w-full py-12 text-center text-body-theme-muted">
              {isAr ? "لا توجد آراء بعد" : "No testimonials yet"}
            </div>
          ) : (
            <Carousel
              opts={{
                align: "center",
                loop: testimonials.length > 1,
                direction: isRtl ? "rtl" : "ltr",
                containScroll: "trimSnaps",
              }}
              setApi={setCarouselApi}
              className="w-full"
            >
              <CarouselContent className="-ms-4">
                {testimonials.map((testimonial: TestimonialItem, index: number) => (
                  <CarouselItem
                    key={testimonial.id}
                    className="basis-[88%] ps-4 sm:basis-1/2 lg:basis-1/3"
                  >
                    <div
                      className={`h-full ${isInView ? "reveal-card-visible" : "reveal-card"}`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <TestimonialCard
                        testimonial={testimonial}
                        locale={locale}
                        calmMotion={isEmbryoBloomTenant}
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}

          {testimonials.length > 0 && (
          <div className="flex items-center justify-center gap-4 mt-10">
            <Button
              variant="outline"
              size="icon"
              onClick={scrollPrev}
              className="rounded-full w-10 h-10 border-gray-200 hover:border-medex-red/30 hover:bg-red-50 hover:text-medex-red text-gray-400 bg-white transition-colors"
              aria-label={isAr ? "السابق" : "Previous"}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>

            <div className="flex gap-2">
              {Array.from({ length: snapCount }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => carouselApi?.scrollTo(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? "w-8 bg-medex-red"
                      : "w-2 bg-gray-200 hover:bg-gray-300"
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={scrollNext}
              className="rounded-full w-10 h-10 border-gray-200 hover:border-medex-red/30 hover:bg-red-50 hover:text-medex-red text-gray-400 bg-white transition-colors"
              aria-label={isAr ? "التالي" : "Next"}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
          )}
        </div>
      </div>
    </section>
  )
}
