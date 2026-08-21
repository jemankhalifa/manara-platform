"use client"

import { useEffect, useState } from "react"
import { CalendarDays, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

type Slot = {
  id: string
  startsAt: string
  endsAt: string
  spotsLeft: number
  meetingUrl?: string | null
}

type Props = {
  courseId: string
  locale: string
}

export function DemoClassBookingSection({ courseId, locale }: Props) {
  const themeCtx = useThemeConfigOptional()
  const { showToast, user } = useStore()
  const isAr = locale === "ar"
  const enabled = themeCtx?.isCourseFieldEnabled("demo_class_booking") ?? false

  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [booking, setBooking] = useState(false)
  const [form, setForm] = useState({ name: "", email: "", phone: "" })

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await api.getCourseDemoSlots(courseId)
        if (!cancelled) {
          setSlots(Array.isArray((res as any)?.data) ? (res as any).data : [])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [courseId, enabled])

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        name: f.name || user.name || "",
        email: f.email || user.email || "",
        phone: f.phone || user.phone || "",
      }))
    }
  }, [user])

  if (!enabled) return null
  if (loading) {
    return (
      <section className="rounded-2xl border border-gray-200 bg-white p-6 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </section>
    )
  }
  if (slots.length === 0) return null

  const submitBooking = async () => {
    if (!selectedSlot) return
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      showToast(isAr ? "أكمل البيانات" : "Fill in all fields", "error")
      return
    }
    setBooking(true)
    try {
      const res = await api.bookCourseDemoSlot(courseId, selectedSlot.id, form)
      if (res.success) {
        showToast(isAr ? "تم تأكيد الحجز" : "Booking confirmed")
        setSelectedSlot(null)
        setSlots((prev) =>
          prev.map((s) =>
            s.id === selectedSlot.id ? { ...s, spotsLeft: Math.max(0, s.spotsLeft - 1) } : s
          ).filter((s) => s.spotsLeft > 0)
        )
      } else {
        showToast(res.message || (isAr ? "فشل الحجز" : "Booking failed"), "error")
      }
    } finally {
      setBooking(false)
    }
  }

  return (
    <>
      <section className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-gray-900">
            {isAr ? "احجز حصة تجريبية" : "Book a demo class"}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {slots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => setSelectedSlot(slot)}
              className="text-start rounded-xl border border-gray-200 p-4 hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <p className="font-semibold text-gray-900">
                {new Date(slot.startsAt).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <p className="text-sm text-gray-600">
                {new Date(slot.startsAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {" – "}
                {new Date(slot.endsAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <p className="text-xs text-primary mt-1">
                {isAr ? `${slot.spotsLeft} مقعد متبقي` : `${slot.spotsLeft} spot(s) left`}
              </p>
            </button>
          ))}
        </div>
      </section>

      <Dialog open={!!selectedSlot} onOpenChange={(o) => !o && setSelectedSlot(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isAr ? "تأكيد الحجز" : "Confirm booking"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              placeholder={isAr ? "الاسم" : "Name"}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              type="email"
              placeholder={isAr ? "البريد" : "Email"}
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <Input
              placeholder={isAr ? "الهاتف" : "Phone"}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedSlot(null)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button onClick={submitBooking} disabled={booking}>
              {booking ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "احجز" : "Book"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
