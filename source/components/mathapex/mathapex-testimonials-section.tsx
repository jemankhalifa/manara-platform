"use client"

import { useRef, useCallback, useEffect, useState } from "react"
import { m, useInView } from "framer-motion"
import { Star, Quote, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { siteContentLocaleTextStrict } from "@/lib/site-content-text"
import { MathapexPreviewVideo } from "@/components/mathapex/mathapex-preview-video"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel"

type TestimonialItem = {
  id: string
  nameAr: string
  nameEn: string
  roleAr: string
  roleEn: string
  avatar: string
  textAr: string
  textEn: string
  rating: number
  reviewType: string
  videoUrl: string
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}`}
        />
      ))}
    </div>
  )
}

function MathapexTestimonialCard({ item, locale }: { item: TestimonialItem; locale: string }) {
  const isAr = locale === "ar"
  const isVideo = item.reviewType === "VIDEO" && item.videoUrl

  return (
    <div className="relative flex h-full flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
      <div className="absolute end-6 top-6 opacity-10">
        <Quote className="h-10 w-10 text-medex-red" />
      </div>

      {isVideo ? (
        <div className="mb-4">
          <MathapexPreviewVideo url={item.videoUrl} poster={item.avatar} />
        </div>
      ) : null}

      <StarRating rating={item.rating} />

      {!isVideo ? (
        <p className="mt-4 flex-1 text-[15px] leading-relaxed text-[#64748B]">
          &ldquo;{isAr ? item.textAr || item.textEn : item.textEn || item.textAr}&rdquo;
        </p>
      ) : item.textAr || item.textEn ? (
        <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
          {isAr ? item.textAr || item.textEn : item.textEn || item.textAr}
        </p>
      ) : (
        <div className="flex-1" />
      )}

      <div className="mt-5 flex items-center gap-3 border-t border-[#F1F5F9] pt-4">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-medex-red/20">
          <Image
            src={item.avatar || "/user-avatar.png"}
            alt={isAr ? item.nameAr : item.nameEn}
            width={48}
            height={48}
            className="object-cover"
            unoptimized
          />
        </div>
        <div className="min-w-0">
          <h4 className="font-semibold text-[#0F172A]">{isAr ? item.nameAr : item.nameEn}</h4>
          {(isAr ? item.roleAr : item.roleEn) ? (
            <p className="text-sm text-[#94A3B8]">{isAr ? item.roleAr : item.roleEn}</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function MathapexTestimonialsSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const sectionRef = useRef(null)
  const isInView = useInView(sectionRef, { once: true, margin: "-80px" })
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()
  const [activeIndex, setActiveIndex] = useState(0)
  const [snapCount, setSnapCount] = useState(0)

  const { data: apiTestimonials } = useApi(() => api.getFeaturedReviews(6, true))

  const testimonials: TestimonialItem[] = (() => {
    if (!apiTestimonials || !Array.isArray(apiTestimonials)) return []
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
      reviewType: (r.reviewType as string) || "TEXT",
      videoUrl: (r.videoUrl as string) || "",
    }))
  })()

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

  const scrollNext = useCallback(() => carouselApi?.scrollNext(), [carouselApi])
  const scrollPrev = useCallback(() => carouselApi?.scrollPrev(), [carouselApi])
  const isRtl = dir === "rtl"

  const title =
    siteContentLocaleTextStrict(sc, locale, "testimonials_title", "testimonials_title_en") ||
    (isAr ? "آراء الطلاب" : "Student reviews")
  const subtitle =
    siteContentLocaleTextStrict(sc, locale, "testimonials_subtitle", "testimonials_subtitle_en") ||
    (isAr ? "شهادات ملهمة من طلابنا" : "Inspiring stories from our students")

  return (
    <section ref={sectionRef} dir={dir} id="testimonials" className="relative overflow-hidden bg-[#F8FAFC] py-16 sm:py-20 lg:py-24">
      <div className="container relative z-10 mx-auto px-4">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <span className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider text-medex-red">
            {title}
          </span>
          <h2 className="mb-3 text-3xl font-bold text-[#0F172A] sm:text-4xl">{title}</h2>
          <p className="mx-auto max-w-xl text-base text-[#64748B]">{subtitle}</p>
        </m.div>

        {testimonials.length === 0 ? (
          <div className="py-12 text-center text-[#64748B]">{isAr ? "لا توجد آراء بعد" : "No testimonials yet"}</div>
        ) : (
          <>
            <Carousel
              opts={{ align: "center", loop: testimonials.length > 1, direction: isRtl ? "rtl" : "ltr", containScroll: "trimSnaps" }}
              setApi={setCarouselApi}
              className="w-full"
            >
              <CarouselContent className="-ms-4">
                {testimonials.map((item, index) => (
                  <CarouselItem key={item.id} className="basis-[88%] ps-4 sm:basis-1/2 lg:basis-1/3">
                    <m.div
                      initial={{ opacity: 0, y: 30 }}
                      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                      transition={{ duration: 0.45, delay: index * 0.08 }}
                      className="h-full"
                    >
                      <MathapexTestimonialCard item={item} locale={locale} />
                    </m.div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>

            {testimonials.length > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={scrollPrev}
                  className="h-10 w-10 rounded-full border-[#E2E8F0] bg-white"
                  aria-label={isAr ? "السابق" : "Previous"}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <div className="flex gap-2">
                  {Array.from({ length: snapCount }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => carouselApi?.scrollTo(i)}
                      className={`h-2 rounded-full transition-all ${i === activeIndex ? "w-8 bg-medex-red" : "w-2 bg-[#CBD5E1]"}`}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={scrollNext}
                  className="h-10 w-10 rounded-full border-[#E2E8F0] bg-white"
                  aria-label={isAr ? "التالي" : "Next"}
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}
