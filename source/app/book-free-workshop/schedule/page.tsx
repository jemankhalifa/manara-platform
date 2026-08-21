"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Calendar, Clock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { TMCEDU_COLORS } from "@/lib/tmcedu"
import {
  type FreeWorkshopSlot,
  dayCardParts,
  formatSlotTime,
  groupSlotsByDay,
  readWorkshopDraft,
  saveWorkshopConfirmation,
} from "@/lib/tmcedu-workshop-booking"
import { WorkshopBookingLayout } from "@/components/tmcedu/workshop-booking/workshop-booking-layout"
import { cn } from "@/lib/utils"

export default function BookFreeWorkshopSchedulePage() {
  const router = useRouter()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()

  const [draft, setDraft] = useState<ReturnType<typeof readWorkshopDraft>>(null)
  const [slots, setSlots] = useState<FreeWorkshopSlot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [timezone, setTimezone] = useState("")
  const [selectedDayKey, setSelectedDayKey] = useState("")
  const [selectedSlotId, setSelectedSlotId] = useState("")
  const [hasPcCamera, setHasPcCamera] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const stored = readWorkshopDraft()
    if (!stored) {
      router.replace("/book-free-workshop")
      return
    }
    setDraft(stored)

    const tz =
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : ""
    setTimezone(tz || (isAr ? "Africa/Cairo" : "UTC"))
  }, [router, isAr])

  useEffect(() => {
    let active = true
    setLoadingSlots(true)
    api.getFreeWorkshopSlots().then((res) => {
      if (!active) return
      const list = (res as { data?: FreeWorkshopSlot[] })?.data ?? []
      const available = Array.isArray(list) ? list : []
      setSlots(available)
      const groups = groupSlotsByDay(available)
      if (groups[0]) {
        setSelectedDayKey(groups[0].dayKey)
        if (groups[0].slots[0]) setSelectedSlotId(groups[0].slots[0].id)
      }
      setLoadingSlots(false)
    })
    return () => {
      active = false
    }
  }, [])

  const dayGroups = useMemo(() => groupSlotsByDay(slots).slice(0, 3), [slots])

  const slotsForSelectedDay = useMemo(() => {
    const group = dayGroups.find((g) => g.dayKey === selectedDayKey)
    return group?.slots ?? []
  }, [dayGroups, selectedDayKey])

  useEffect(() => {
    if (!slotsForSelectedDay.length) {
      setSelectedSlotId("")
      return
    }
    if (!slotsForSelectedDay.some((s) => s.id === selectedSlotId)) {
      setSelectedSlotId(slotsForSelectedDay[0].id)
    }
  }, [slotsForSelectedDay, selectedSlotId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft || !selectedSlotId || !hasPcCamera) return

    setSubmitting(true)
    try {
      const res = await api.bookFreeWorkshop({
        slotId: selectedSlotId,
        name: draft.name,
        age: draft.age,
        email: draft.email,
        phone: draft.phone,
        timezone: timezone.trim(),
        hasPcCamera: true,
      })

      if (!res.success) {
        showToast(res.message || (isAr ? "تعذر الحجز" : "Booking failed"), "error")
        return
      }

      const payload = res.data as {
        booking?: { id: string }
        slot?: { id: string; startsAt: string; endsAt: string; meetingUrl?: string | null }
      }
      const slot = payload?.slot
      if (!slot) {
        showToast(isAr ? "تعذر الحجز" : "Booking failed", "error")
        return
      }

      saveWorkshopConfirmation({
        name: draft.name,
        age: draft.age,
        email: draft.email,
        phone: draft.phone,
        timezone: timezone.trim(),
        slotId: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        meetingUrl: slot.meetingUrl,
      })
      router.push("/book-free-workshop/success")
    } finally {
      setSubmitting(false)
    }
  }

  if (!draft) {
    return (
      <WorkshopBookingLayout className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: TMCEDU_COLORS.cyan }} />
      </WorkshopBookingLayout>
    )
  }

  return (
    <WorkshopBookingLayout className="py-10 sm:py-14">
      <div className="container mx-auto max-w-lg px-4">
        <div className="rounded-3xl bg-white p-6 shadow-lg shadow-[#0a1628]/5 sm:p-8">
          <p className="mb-1 text-center text-sm text-[#94a3b8]">
            {isAr ? "تسجيل حصة مجانية للطالب" : "Registering a free session for the student"}
          </p>
          <h1
            className="mb-6 text-center text-3xl font-extrabold lowercase"
            style={{ color: TMCEDU_COLORS.cyan }}
          >
            {draft.name}
          </h1>

          <div className="relative mx-auto mb-8 flex h-24 w-24 items-center justify-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: TMCEDU_COLORS.cyan }}
            >
              <Calendar className="h-10 w-10" />
            </div>
            <div className="absolute -bottom-1 -end-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-white shadow">
              <Clock className="h-5 w-5" style={{ color: TMCEDU_COLORS.cyan }} />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#334155]">
                {isAr ? "المنطقة الزمنية" : "Timezone"}
              </label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder={isAr ? "القاهرة، مصر" : "Cairo, Egypt"}
                required
                className="h-12 rounded-xl"
              />
            </div>

            <div>
              <label className="mb-3 block text-sm font-semibold text-[#334155]">
                {isAr ? "اليوم" : "Day"}
              </label>
              {loadingSlots ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="h-6 w-6 animate-spin text-[#94a3b8]" />
                </div>
              ) : dayGroups.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#cbd5e1] p-4 text-center text-sm text-[#64748b]">
                  {isAr ? "لا توجد مواعيد متاحة حالياً" : "No available slots right now"}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {dayGroups.map((group) => {
                    const parts = dayCardParts(group.date, locale)
                    const selected = selectedDayKey === group.dayKey
                    return (
                      <button
                        key={group.dayKey}
                        type="button"
                        onClick={() => setSelectedDayKey(group.dayKey)}
                        className={cn(
                          "rounded-2xl border-2 px-2 py-4 text-center transition",
                          selected
                            ? "border-[#21aee6] bg-[#eef9fe]"
                            : "border-[#e2e8f0] bg-white hover:border-[#94a3b8]"
                        )}
                      >
                        <div className="text-xs font-medium text-[#64748b]">{parts.weekday}</div>
                        <div className="text-2xl font-extrabold text-[#0f172a]">{parts.day}</div>
                        <div className="text-xs font-medium text-[#64748b]">{parts.month}</div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {slotsForSelectedDay.length > 1 ? (
              <div>
                <label className="mb-3 block text-sm font-semibold text-[#334155]">
                  {isAr ? "الوقت" : "Time"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {slotsForSelectedDay.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={cn(
                        "rounded-full border-2 px-4 py-2 text-sm font-semibold transition",
                        selectedSlotId === slot.id
                          ? "border-[#21aee6] bg-[#eef9fe] text-[#0a1628]"
                          : "border-[#e2e8f0] text-[#475569] hover:border-[#94a3b8]"
                      )}
                    >
                      {formatSlotTime(slot.startsAt, locale, timezone || undefined)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3",
                hasPcCamera ? "border-[#21aee6] bg-[#eef9fe]" : "border-[#dbeafe] bg-[#f8fbff]"
              )}
            >
              <input
                type="checkbox"
                checked={hasPcCamera}
                onChange={(e) => setHasPcCamera(e.target.checked)}
                className="h-5 w-5 accent-[#f59e0b]"
                required
              />
              <span className="text-sm font-medium text-[#334155]">
                {isAr
                  ? "لدي جهاز لابتوب أو كمبيوتر مع كاميرا وميكروفون"
                  : "I have a laptop or computer with a camera and microphone"}
              </span>
            </label>

            <Button
              type="submit"
              disabled={
                submitting || !selectedSlotId || !hasPcCamera || dayGroups.length === 0
              }
              className="h-12 w-full rounded-xl text-base font-bold text-white"
              style={{ backgroundColor: TMCEDU_COLORS.cyan }}
            >
              {submitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isAr ? (
                "تأكيد"
              ) : (
                "Confirm"
              )}
            </Button>
          </form>
        </div>
      </div>
    </WorkshopBookingLayout>
  )
}
