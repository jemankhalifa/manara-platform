"use client"

import { useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { CalendarDays, Clock, Loader2, MapPin, User } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"

const daysEn = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
const daysLabelsEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const daysLabelsAr = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

type ScheduleSlot = {
  classId: string
  className: string
  classNameAr?: string | null
  subject?: string | null
  day: string
  startTime: string
  endTime: string
  room?: string | null
  teacher?: { id: string; name: string } | null
}

export default function StudentSchedulePage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("schedule") ?? false

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/dashboard")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  const { data: res, loading } = useApi(
    () => (enabled ? api.getStudentSchedule() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const slots = (() => {
    const r = res as { data?: ScheduleSlot[] } | ScheduleSlot[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })()

  const byDay = useMemo(() => {
    const map: Record<string, ScheduleSlot[]> = {}
    for (const d of daysEn) map[d] = []
    for (const s of slots) {
      const key = (s.day ?? "").toLowerCase()
      if (!map[key]) map[key] = []
      map[key].push(s)
    }
    return map
  }, [slots])

  const dayLabel = (day: string) => {
    const idx = daysEn.indexOf(day.toLowerCase())
    if (idx < 0) return day
    return isAr ? daysLabelsAr[idx] : daysLabelsEn[idx]
  }

  if (!enabled) return null

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "جدول الحصص" : "Class Schedule"}</h2>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "جدول حصصك الأسبوعي" : "Your weekly class timetable"}</p>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : slots.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <CalendarDays className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا يوجد جدول حصص حالياً" : "No schedule available yet"}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {daysEn.map((day, i) => {
            const daySlots = byDay[day] ?? []
            if (daySlots.length === 0) return null
            return (
              <motion.div
                key={day}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5"
              >
                <h3 className="font-bold text-[#0F172A] mb-4 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary" />
                  {dayLabel(day)}
                </h3>
                <div className="space-y-3">
                  {daySlots.map((slot, idx) => (
                    <div key={`${slot.classId}-${idx}`} className="rounded-xl bg-[#F8FAFC] p-4 border border-[#E2E8F0]/50">
                      <p className="font-semibold text-sm text-[#0F172A]">
                        {isAr && slot.classNameAr ? slot.classNameAr : slot.className}
                      </p>
                      {slot.subject && <p className="text-xs text-[#64748B] mt-1">{slot.subject}</p>}
                      <div className="flex flex-wrap gap-3 mt-2 text-xs text-[#94A3B8]">
                        <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{slot.startTime} – {slot.endTime}</span>
                        {slot.room && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{slot.room}</span>}
                        {slot.teacher?.name && <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" />{slot.teacher.name}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
