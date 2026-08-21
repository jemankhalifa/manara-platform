"use client"

import Link from "next/link"
import Image from "next/image"
import { Calendar, MapPin, Ticket } from "lucide-react"

export type PublicEventItem = {
  id: string
  slug: string
  type: string
  title: string
  titleAr?: string | null
  imageUrl?: string | null
  location?: string | null
  startsAt: string
  price: number
  currency: string
  isFree?: boolean
  spotsLeft?: number | null
  isFull?: boolean
  featured?: boolean
}

export function EventCard({
  event,
  locale = "ar",
}: {
  event: PublicEventItem
  locale?: string
}) {
  const isAr = locale === "ar"
  const title = isAr && event.titleAr ? event.titleAr : event.title
  const dateStr = new Date(event.startsAt).toLocaleString(isAr ? "ar-EG" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const typeLabel =
    event.type === "WORKSHOP"
      ? isAr
        ? "ورشة"
        : "Workshop"
      : isAr
        ? "فعالية"
        : "Event"
  const priceLabel = event.isFree || event.price <= 0
    ? isAr
      ? "مجاني"
      : "Free"
    : `${event.price} ${event.currency}`

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-[16/9] bg-[#F1F5F9]">
        {event.imageUrl ? (
          <Image src={event.imageUrl} alt={title} fill className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[#94A3B8]">
            <Calendar className="w-12 h-12 opacity-40" />
          </div>
        )}
        <span className="absolute top-3 start-3 px-2 py-1 text-xs font-semibold rounded-full bg-white/90 text-[#0F172A]">
          {typeLabel}
        </span>
        {event.featured && (
          <span className="absolute top-3 end-3 px-2 py-1 text-xs font-semibold rounded-full bg-amber-500 text-white">
            {isAr ? "مميز" : "Featured"}
          </span>
        )}
      </div>
      <div className="p-4 space-y-2">
        <h3 className="font-bold text-[#0F172A] group-hover:text-[#EB2D3C] transition-colors line-clamp-2">
          {title}
        </h3>
        <p className="text-sm text-[#64748B] flex items-center gap-1.5">
          <Calendar className="w-4 h-4 shrink-0" />
          {dateStr}
        </p>
        {event.location && (
          <p className="text-sm text-[#64748B] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="line-clamp-1">{event.location}</span>
          </p>
        )}
        <div className="flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F172A]">
            <Ticket className="w-4 h-4" />
            {priceLabel}
          </span>
          {event.isFull && (
            <span className="text-xs text-red-600 font-medium">{isAr ? "مكتمل" : "Full"}</span>
          )}
        </div>
      </div>
    </Link>
  )
}
