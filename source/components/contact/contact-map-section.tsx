"use client"

import Link from "next/link"
import { MapPin, ExternalLink } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import {
  buildGoogleMapsDirectionsUrl,
  buildOsmEmbedUrl,
  type TenantContactMap,
} from "@/lib/tenant-contact-map"
import { cn } from "@/lib/utils"

type ContactMapSectionProps = {
  map: TenantContactMap
  className?: string
}

export function ContactMapSection({ map, className }: ContactMapSectionProps) {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const embedUrl = buildOsmEmbedUrl(map)
  const directionsUrl = buildGoogleMapsDirectionsUrl(map)

  return (
    <section className={cn("mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8", className)} dir={dir}>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <MapPin className="h-6 w-6 text-primary" aria-hidden />
            {isAr ? "موقعنا على الخريطة" : "Find us on the map"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAr ? "يمكنك زيارتنا أو فتح الموقع في تطبيق الخرائط" : "Visit us or open the location in your maps app"}
          </p>
        </div>
        <Link
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          {isAr ? "فتح في خرائط Google" : "Open in Google Maps"}
          <ExternalLink className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <iframe
          title={isAr ? "خريطة الموقع" : "Location map"}
          src={embedUrl}
          className="h-[min(420px,60vh)] w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  )
}
