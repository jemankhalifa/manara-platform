"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { m } from "framer-motion"
import { Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { parsePersonalPartnersGrid } from "@/lib/site-content-grids"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNavButtons,
} from "@/components/ui/carousel"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

function PartnerPhoto({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src)
  useEffect(() => setImgSrc(src), [src])
  const resolved = toSameOriginUploadSrc(resolveImageUrl(imgSrc, "/user-avatar.png")) || "/user-avatar.png"
  return (
    <Image
      src={resolved}
      alt={alt}
      fill
      sizes="(max-width: 768px) 280px, 320px"
      className="object-cover"
      onError={() => setImgSrc("/user-avatar.png")}
    />
  )
}

export default function PersonalPartnersCarouselSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  const partners = parsePersonalPartnersGrid(sc?.personal_partners_grid_json).filter(
    (p) => (p.photo_url || "").trim() || (p.name_ar || p.name_en).trim()
  )

  const title = isAr
    ? sc?.personal_partners_title || "شركاؤنا الأفراد"
    : sc?.personal_partners_title_en || "Our Personal Partners"
  const subtitle = isAr
    ? sc?.personal_partners_subtitle || "خريجون ومتدربون أكملوا مسارهم معنا"
    : sc?.personal_partners_subtitle_en || "Graduates and trainees who completed their journey with us"

  if (partners.length === 0) return null

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)] py-16 sm:py-24"
      style={sectionSurfaceStyle(sc, "personal_partners")}
    >
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5 }}
          className="mb-10 flex flex-col items-center text-center sm:mb-14"
        >
          <Badge className="mb-4 border-medex-red/20 bg-red-50 text-medex-red hover:bg-red-50 px-4 py-1.5 text-sm font-semibold">
            <Users className="me-1.5 h-4 w-4" />
            {title}
          </Badge>
          <h2 className="text-3xl font-bold text-body-theme sm:text-4xl">{title}</h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-xl text-body-theme-muted">{subtitle}</p>
          ) : null}
        </m.div>

        <div className="relative">
            <Carousel
              opts={{ align: "start", loop: partners.length > 2, direction: isRtl ? "rtl" : "ltr" }}
              setApi={setCarouselApi}
              className="w-full"
            >
              <CarouselContent className="-ms-4">
                {partners.map((p, i) => {
                  const name = isAr ? p.name_ar || p.name_en : p.name_en || p.name_ar
                  const sub = isAr ? p.subtitle_ar || p.subtitle_en : p.subtitle_en || p.subtitle_ar
                  return (
                    <CarouselItem
                      key={`${name}-${i}`}
                      className="basis-full ps-4 sm:basis-1/2 lg:basis-1/3"
                    >
                      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm transition-shadow hover:shadow-md">
                        <div className="relative aspect-[4/5] w-full bg-gray-100">
                          <PartnerPhoto src={p.photo_url} alt={name} />
                        </div>
                        <div className="p-5 text-center">
                          <h3 className="font-semibold text-medex-dark">{name}</h3>
                          {sub ? <p className="mt-1 text-sm text-gray-500">{sub}</p> : null}
                        </div>
                      </div>
                    </CarouselItem>
                  )
                })}
              </CarouselContent>
            </Carousel>
            {partners.length > 1 && (
              <div className="mt-8 flex justify-center">
                <CarouselNavButtons carouselApi={carouselApi} isRtl={isRtl} />
              </div>
            )}
          </div>
      </div>
    </section>
  )
}
