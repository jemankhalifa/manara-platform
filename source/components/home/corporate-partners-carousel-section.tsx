"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { m } from "framer-motion"
import { Building2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import { parseCorporatePartnersGrid } from "@/lib/site-content-grids"
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNavButtons,
} from "@/components/ui/carousel"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

function PartnerLogo({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src)
  useEffect(() => setImgSrc(src), [src])
  const resolved = toSameOriginUploadSrc(resolveImageUrl(imgSrc, "")) || ""
  if (!resolved) {
    return (
      <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-gray-300">
        {alt.slice(0, 2).toUpperCase()}
      </div>
    )
  }
  return (
    <Image
      src={resolved}
      alt={alt}
      fill
      sizes="160px"
      className="object-contain p-4"
      onError={() => setImgSrc("")}
    />
  )
}

export default function CorporatePartnersCarouselSection() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRtl = dir === "rtl"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()

  const partners = parseCorporatePartnersGrid(sc?.corporate_partners_grid_json).filter(
    (p) => (p.logo_url || "").trim() || (p.name_ar || p.name_en).trim()
  )

  const title = isAr
    ? sc?.corporate_partners_title || "شركاؤنا المؤسسات"
    : sc?.corporate_partners_title_en || "Our Corporate Partners"
  const subtitle = isAr
    ? sc?.corporate_partners_subtitle || "مؤسسات وشركات نفخر بخدمتها"
    : sc?.corporate_partners_subtitle_en || "Organizations and businesses we are proud to serve"

  if (partners.length === 0) return null

  return (
    <section
      className="relative overflow-hidden bg-[var(--color-body-bg)] py-16 sm:py-24"
      style={sectionSurfaceStyle(sc, "corporate_partners")}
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
            <Building2 className="me-1.5 h-4 w-4" />
            {title}
          </Badge>
          <h2 className="text-3xl font-bold text-body-theme sm:text-4xl">{title}</h2>
          {subtitle ? (
            <p className="mx-auto mt-4 max-w-xl text-body-theme-muted">{subtitle}</p>
          ) : null}
        </m.div>

        <div className="relative">
            <Carousel
              opts={{ align: "start", loop: partners.length > 3, direction: isRtl ? "rtl" : "ltr" }}
              setApi={setCarouselApi}
              className="w-full"
            >
              <CarouselContent className="-ms-4">
                {partners.map((p, i) => {
                  const name = isAr ? p.name_ar || p.name_en : p.name_en || p.name_ar
                  const website = (p.website_url || "").trim()
                  const card = (
                    <div className="flex h-32 flex-col items-center justify-center rounded-2xl border border-gray-200/70 bg-white px-4 shadow-sm transition-shadow hover:shadow-md sm:h-36">
                      <div className="relative h-20 w-full max-w-[180px]">
                        <PartnerLogo src={p.logo_url} alt={name} />
                      </div>
                      {name ? (
                        <p className="mt-2 line-clamp-1 text-center text-xs font-medium text-gray-500">{name}</p>
                      ) : null}
                    </div>
                  )
                  return (
                    <CarouselItem
                      key={`${name}-${i}`}
                      className="basis-1/2 ps-4 sm:basis-1/3 md:basis-1/4 lg:basis-1/5"
                    >
                      {website ? (
                        <Link
                          href={website.startsWith("http") ? website : `https://${website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          {card}
                        </Link>
                      ) : (
                        card
                      )}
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
