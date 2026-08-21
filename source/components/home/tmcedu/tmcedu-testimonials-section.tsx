"use client"

import { useEffect, useState, type SyntheticEvent } from "react"
import Image from "next/image"
import { m } from "framer-motion"
import { MessageCircleHeart } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNavButtons,
} from "@/components/ui/carousel"
import { TMCEDU_COLORS, TMCEDU_TESTIMONIAL_IMAGES, TMCEDU_TESTIMONIALS_VIDEO } from "@/lib/tmcedu"

function blockVideoDownloadIntent(event: SyntheticEvent) {
  event.preventDefault()
}

export function TmceduTestimonialsSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  const title = isAr
    ? sc?.testimonials_title || "قالوا عنا"
    : sc?.testimonials_title_en || "They Said About Us"
  const subtitle = isAr
    ? sc?.testimonials_subtitle || "ماذا يقول أولياء الأمور عن TMC Edu"
    : sc?.testimonials_subtitle_en || "What parents say about TMC Edu"

  useEffect(() => {
    if (!carouselApi || TMCEDU_TESTIMONIAL_IMAGES.length <= 1) return
    const interval = setInterval(() => carouselApi.scrollNext(), 5000)
    return () => clearInterval(interval)
  }, [carouselApi])

  return (
    <section
      dir={dir}
      id="testimonials"
      className="relative overflow-hidden bg-white py-16 sm:py-20 lg:py-24"
      aria-labelledby="tmcedu-testimonials-heading"
    >
      <div
        className="pointer-events-none absolute start-0 top-12 h-40 w-40 opacity-25"
        aria-hidden
      >
        <div className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(33,174,230,0.4),transparent_70%)]" />
      </div>

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-10 max-w-3xl text-center sm:mb-12"
        >
          <span
            className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold"
            style={{
              borderColor: `${TMCEDU_COLORS.cyan}40`,
              backgroundColor: `${TMCEDU_COLORS.cyan}12`,
              color: TMCEDU_COLORS.cyan,
            }}
          >
            <MessageCircleHeart className="h-4 w-4" aria-hidden />
          </span>
          <h2
            id="tmcedu-testimonials-heading"
            className="text-2xl font-black leading-tight sm:text-3xl lg:text-4xl"
            style={{ color: TMCEDU_COLORS.navy }}
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          ) : null}
        </m.div>

        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
          <m.div
            initial={{ opacity: 0, x: isRtl ? 16 : -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="w-full"
          >
            <div
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 shadow-sm select-none"
              onContextMenu={blockVideoDownloadIntent}
            >
              <video
                src={TMCEDU_TESTIMONIALS_VIDEO}
                controls
                controlsList="nodownload noremoteplayback"
                disablePictureInPicture
                disableRemotePlayback
                playsInline
                preload="metadata"
                draggable={false}
                onContextMenu={blockVideoDownloadIntent}
                onDragStart={blockVideoDownloadIntent}
                className="aspect-video w-full bg-black object-contain [-webkit-user-drag:none]"
                aria-label={isAr ? "فيديو آراء العملاء" : "Customer testimonials video"}
              />
            </div>
          </m.div>

          <m.div
            initial={{ opacity: 0, x: isRtl ? -16 : 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative w-full min-w-0"
          >
            <Carousel
              opts={{
                align: "start",
                loop: TMCEDU_TESTIMONIAL_IMAGES.length > 1,
                direction: isRtl ? "rtl" : "ltr",
              }}
              setApi={setCarouselApi}
              className="w-full"
            >
              <CarouselContent className="-ms-4">
                {TMCEDU_TESTIMONIAL_IMAGES.map((src, index) => (
                  <CarouselItem
                    key={src}
                    className="basis-full ps-4 sm:basis-1/2"
                  >
                    <div className="flex h-full items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 p-3 shadow-sm transition-shadow hover:shadow-md sm:p-4">
                      <Image
                        src={src}
                        alt={
                          isAr
                            ? `رأي عميل ${index + 1}`
                            : `Customer review ${index + 1}`
                        }
                        width={640}
                        height={480}
                        className="h-auto w-full rounded-xl object-contain"
                        unoptimized
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>

            {TMCEDU_TESTIMONIAL_IMAGES.length > 1 && (
              <div className="mt-6 flex justify-center">
                <CarouselNavButtons
                  carouselApi={carouselApi}
                  isRtl={isRtl}
                  className="flex items-center gap-3"
                />
              </div>
            )}
          </m.div>
        </div>
      </div>
    </section>
  )
}
