"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarCheck, Loader2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import {
  formatWorkshopDateTime,
  readWorkshopConfirmation,
} from "@/lib/tmcedu-workshop-booking"
import { WorkshopBookingLayout } from "@/components/tmcedu/workshop-booking/workshop-booking-layout"
import { WorkshopInstructionsCard } from "@/components/tmcedu/workshop-booking/workshop-instructions-card"
import { WorkshopSuccessActions } from "@/components/tmcedu/workshop-booking/workshop-success-actions"

export default function BookFreeWorkshopSuccessPage() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const [booking, setBooking] = useState(readWorkshopConfirmation())

  useEffect(() => {
    const stored = readWorkshopConfirmation()
    if (!stored) {
      router.replace("/book-free-workshop")
      return
    }
    setBooking(stored)
  }, [router])

  if (!booking) {
    return (
      <WorkshopBookingLayout className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: TMCEDU_COLORS.cyan }} />
      </WorkshopBookingLayout>
    )
  }

  const whenLabel = formatWorkshopDateTime(
    booking.startsAt,
    locale,
    booking.timezone || undefined
  )

  return (
    <WorkshopBookingLayout className="py-10 sm:py-14">
      <div className="container mx-auto max-w-2xl px-4 text-center">
        <h1
          className="mb-6 text-3xl font-extrabold sm:text-4xl"
          style={{ color: TMCEDU_COLORS.cyan }}
        >
          {isAr ? "!إتمت جدولة حصتك المجانية" : "Your free session is scheduled!"}
        </h1>

        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#dcfce7]">
          <CalendarCheck className="h-10 w-10 text-[#16a34a]" aria-hidden />
        </div>

        <p className="mb-2 text-[#64748b]">
          {isAr ? "ستنضم حصتك المباشرة في" : "Your live session will be on"}
        </p>
        <p
          className="mb-8 text-2xl font-extrabold sm:text-3xl"
          style={{ color: TMCEDU_COLORS.cyan }}
        >
          {whenLabel}
        </p>

        <div className="mb-10 text-start">
          <WorkshopInstructionsCard />
        </div>

        <WorkshopSuccessActions />
      </div>
    </WorkshopBookingLayout>
  )
}
