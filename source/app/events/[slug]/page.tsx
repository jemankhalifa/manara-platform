"use client"

import { useMemo, useState } from "react"
import { useParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { m } from "framer-motion"
import { ArrowLeft, Calendar, ExternalLink, Loader2, MapPin, Ticket, Video } from "lucide-react"
import { toSameOriginUploadSrc } from "@/lib/utils"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { EventCountdown } from "@/components/events/event-countdown"
import { EventRegistrationForm } from "@/components/events/event-registration-form"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useTenantRouteGuard } from "@/lib/use-tenant-route-guard"

type EventDetail = {
  id: string
  slug: string
  type: string
  title: string
  titleAr?: string | null
  description?: string | null
  descriptionAr?: string | null
  imageUrl?: string | null
  videoUrl?: string | null
  galleryImages?: string[]
  locationMode?: string
  location?: string | null
  locationMapUrl?: string | null
  meetingUrl?: string | null
  startsAt: string
  endsAt?: string | null
  price: number
  currency: string
  isFree?: boolean
  isFull?: boolean
  spotsLeft?: number | null
}

export default function EventDetailPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const params = useParams()
  const slug = String(params?.slug || "")
  const { allowed, ready } = useTenantRouteGuard("events", "events_workshops")
  const [registered, setRegistered] = useState(false)

  const { data: res, loading, refetch } = useApi(
    () =>
      allowed && slug
        ? api.getPublicEventBySlug(slug)
        : Promise.resolve({ data: null }),
    { deps: [slug, allowed] }
  )

  const event: EventDetail | null = useMemo(() => {
    const raw = res as { data?: EventDetail } | EventDetail | null
    if (!raw) return null
    if ("data" in raw && raw.data) return raw.data
    if ("id" in (raw as EventDetail)) return raw as EventDetail
    return null
  }, [res])

  if (!ready || !allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen flex flex-col" dir={dir}>
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-20 text-center">
          <p className="text-[#64748B]">{isAr ? "الفعالية غير موجودة" : "Event not found"}</p>
          <Link href="/events" className="text-[#EB2D3C] mt-4 inline-block">
            {isAr ? "العودة للفعاليات" : "Back to events"}
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const title = isAr && event.titleAr ? event.titleAr : event.title
  const description =
    (isAr && event.descriptionAr ? event.descriptionAr : event.description) || ""
  const startsAt = new Date(event.startsAt)
  const priceLabel =
    event.isFree || event.price <= 0
      ? isAr
        ? "مجاني"
        : "Free"
      : `${event.price} ${event.currency}`

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]" dir={dir}>
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#EB2D3C] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {isAr ? "جميع الفعاليات" : "All events"}
        </Link>

        <m.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-sm"
        >
          {event.imageUrl && (
            <div className="relative aspect-[21/9] bg-[#F1F5F9]">
              <Image
                src={toSameOriginUploadSrc(event.imageUrl) || event.imageUrl}
                alt={title}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          )}

          <div className="p-6 md:p-8 space-y-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-[#EB2D3C]">
                {event.type === "WORKSHOP"
                  ? isAr
                    ? "ورشة"
                    : "Workshop"
                  : isAr
                    ? "فعالية"
                    : "Event"}
              </span>
              <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mt-1">{title}</h1>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {startsAt.toLocaleString(isAr ? "ar-EG" : "en-US", {
                  dateStyle: "full",
                  timeStyle: "short",
                })}
              </span>
              {event.location && (
                <span className="flex items-center gap-1.5 flex-wrap">
                  <MapPin className="w-4 h-4 shrink-0" />
                  {event.locationMapUrl ? (
                    <a
                      href={event.locationMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#EB2D3C] hover:underline inline-flex items-center gap-1"
                    >
                      {event.location}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    event.location
                  )}
                </span>
              )}
              {event.locationMode === "ONLINE" && event.meetingUrl && (
                <a
                  href={event.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[#EB2D3C] font-medium"
                >
                  <Video className="w-4 h-4" />
                  {isAr ? "رابط الحضور" : "Join link"}
                </a>
              )}
              <span className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <Ticket className="w-4 h-4" />
                {priceLabel}
              </span>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-6 text-center">
              <p className="text-sm font-medium text-[#64748B] mb-3">
                {isAr ? "يبدأ خلال" : "Starts in"}
              </p>
              <EventCountdown target={startsAt} locale={locale} />
            </div>

            {event.videoUrl && (
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-black">
                <video
                  src={toSameOriginUploadSrc(event.videoUrl) || event.videoUrl}
                  controls
                  className="w-full max-h-[420px]"
                  playsInline
                />
              </div>
            )}

            {event.galleryImages && event.galleryImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {event.galleryImages.map((url, i) => (
                  <div key={`${url}-${i}`} className="relative aspect-[4/3] rounded-lg overflow-hidden">
                    <Image
                      src={toSameOriginUploadSrc(url) || url}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ))}
              </div>
            )}

            {description && (
              <div
                className="prose prose-sm max-w-none text-[#334155]"
                dangerouslySetInnerHTML={{ __html: description.replace(/\n/g, "<br/>") }}
              />
            )}

            {!registered && (
              <div className="rounded-xl border border-[#E2E8F0] p-6">
                <h2 className="text-lg font-bold text-[#0F172A] mb-4">
                  {isAr ? "التسجيل" : "Registration"}
                </h2>
                <EventRegistrationForm
                  slug={slug}
                  locale={locale}
                  isFree={event.isFree ?? event.price <= 0}
                  isFull={event.isFull}
                  onSuccess={() => {
                    setRegistered(true)
                    refetch()
                  }}
                />
              </div>
            )}

            {registered && (
              <p className="text-emerald-600 font-semibold text-center py-4">
                {isAr ? "شكراً — تم إرسال تسجيلك" : "Thank you — your registration was submitted"}
              </p>
            )}
          </div>
        </m.article>
      </main>
      <Footer />
    </div>
  )
}
