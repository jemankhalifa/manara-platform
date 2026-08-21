"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { m } from "framer-motion"
import { CalendarClock } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNavButtons,
} from "@/components/ui/carousel"
import {
  COURSE_THUMB_FALLBACK,
  cn,
  courseThumbnailUrl,
  resolveImageUrl,
  toSameOriginUploadSrc,
} from "@/lib/utils"

function normalizeListCourseThumbnail(c: Record<string, unknown>): string {
  const raw = c.thumbnail ?? c.thumbnailUrl
  const base = courseThumbnailUrl(typeof raw === "string" ? raw : "")
  return toSameOriginUploadSrc(resolveImageUrl(base, "")) || base
}

function UpcomingCourseCoverImage({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src)
  useEffect(() => {
    setImgSrc(src)
  }, [src])
  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 55vw"
      className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
      onError={() => setImgSrc(COURSE_THUMB_FALLBACK)}
    />
  )
}

type UpcomingCourse = {
  id: string
  titleAr: string
  titleEn: string
  thumbnail: string
  categoryAr: string
  categoryEn: string
}

export default function UpcomingCoursesSection() {
  const { locale } = useI18n()
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  const { data: apiCourses, loading } = useApi(
    () => api.getCourses({ limit: 6, status: "UPCOMING" }),
    { immediate: true }
  )

  const courses: UpcomingCourse[] = Array.isArray(apiCourses)
    ? apiCourses.map((c: Record<string, unknown>) => ({
        id: String(c.id ?? ""),
        titleAr: String(c.titleAr ?? c.title ?? ""),
        titleEn: String(c.titleEn ?? c.title ?? ""),
        thumbnail: normalizeListCourseThumbnail(c),
        categoryAr: String(c.categoryAr ?? c.category ?? "دورة"),
        categoryEn: String(c.categoryEn ?? c.category ?? "Course"),
      }))
    : []

  const showCarouselNav = !loading && courses.length > 1
  const isRtl = locale === "ar"
  const peekSlides = courses.length > 1

  return (
    <section
      id="upcoming-courses"
      className="relative overflow-hidden bg-[var(--color-body-bg)] py-24 lg:py-32"
      style={sectionSurfaceStyle(sc, "instructors")}
    >
      <div className="container relative mx-auto px-4">
        <div className="relative mb-14 lg:mb-16">
          {showCarouselNav && (
            <CarouselNavButtons
              carouselApi={carouselApi}
              isRtl={isRtl}
              className="absolute end-0 top-0 z-10 hidden items-center gap-2 sm:flex"
            />
          )}
          <m.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
            className={cn("text-center", showCarouselNav && "sm:px-24")}
          >
            <span className="mb-4 inline-block text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
              {locale === "ar" ? "قريباً" : "Coming Soon"}
            </span>
            <h2 className="mb-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl font-display">
              {locale === "ar" ? "الدورات القادمة" : "Upcoming Courses"}
            </h2>
            <p className="mx-auto max-w-lg text-base leading-relaxed text-body-theme-muted sm:text-lg">
              {locale === "ar"
                ? "تابع أحدث الدورات التي سيتم إطلاقها قريباً."
                : "Stay tuned for new courses launching soon."}
            </p>
            {showCarouselNav && (
              <CarouselNavButtons
                carouselApi={carouselApi}
                isRtl={isRtl}
                className="mt-8 flex justify-center gap-2 sm:hidden"
              />
            )}
          </m.div>
        </div>

        <div className="mx-auto max-w-6xl">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-12 text-body-theme-muted">
              {locale === "ar" ? "لا توجد دورات قادمة حالياً" : "No upcoming courses yet"}
            </div>
          ) : (
            <Carousel
              setApi={setCarouselApi}
              opts={{
                align: peekSlides ? "center" : "start",
                loop: peekSlides,
                direction: isRtl ? "rtl" : "ltr",
              }}
              className="w-full"
            >
              <CarouselContent
                className={peekSlides ? "-ml-0 -ms-4" : "-ml-0"}
              >
                {courses.map((course) => (
                  <CarouselItem
                    key={course.id}
                    className={cn(
                      peekSlides
                        ? "basis-[88%] pl-0 ps-4 sm:basis-[72%] lg:basis-1/2"
                        : "basis-full pl-0 ps-0 pe-0"
                    )}
                  >
                    <div className="group overflow-hidden rounded-3xl border border-teal-900/40 bg-[#0b1328] shadow-[0_20px_50px_rgba(2,8,23,0.45)]">
                      <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr]">
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b1328] md:aspect-auto md:min-h-[290px]">
                          <UpcomingCourseCoverImage
                            src={course.thumbnail}
                            alt={locale === "ar" ? course.titleAr : course.titleEn}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/70 via-transparent to-transparent" />
                          <div className="absolute top-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                            <CalendarClock className="h-3.5 w-3.5" />
                            {locale === "ar" ? "قريباً" : "Upcoming"}
                          </div>
                          <div className="absolute top-3 start-3 inline-flex items-center rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700">
                            {locale === "ar" ? course.categoryAr : course.categoryEn}
                          </div>
                        </div>

                        <div className="flex flex-col justify-between p-5 md:p-6">
                          <div>
                            <h3 className="line-clamp-2 text-xl font-bold leading-8 text-slate-100">
                              {locale === "ar" ? course.titleAr : course.titleEn}
                            </h3>
                            <p className="mt-2 text-sm text-slate-400">
                              {locale === "ar"
                                ? "هذه الدورة ستتوفر قريباً، ترقب الإطلاق."
                                : "This course will be available soon."}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </div>
    </section>
  )
}
