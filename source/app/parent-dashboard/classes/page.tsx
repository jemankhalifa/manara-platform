"use client"

import { useMemo } from "react"
import { motion } from "framer-motion"
import { Calendar, Clock, Loader2, User } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { useParentFeatureGuard } from "@/hooks/use-parent-features"

type ClassSlot = {
  className: string
  classNameAr?: string | null
  subject?: string | null
  day: string
  startTime: string
  endTime: string
  room?: string | null
  teacher?: { name?: string }
  child?: { id: string; name: string } | null
}

export default function ParentClassesPage() {
  useParentFeatureGuard("parent_upcoming_classes")
  const { locale } = useI18n()
  const isAr = locale === "ar"

  const { data: classesData, loading } = useApi(() => api.getParentUpcomingClasses())
  const { data: eventsData } = useApi(() => api.getParentUpcomingEvents())

  const classSlots = useMemo(() => {
    const raw = classesData as ClassSlot[] | { data?: ClassSlot[] } | null
    if (Array.isArray(raw)) return raw
    return raw?.data ?? []
  }, [classesData])

  const deadlines = useMemo(() => {
    const items: { title: string; date: string; type: string }[] = []
    const e = eventsData as { assignments?: Array<{ title?: string; dueDate?: string }>; exams?: Array<{ title?: string; startDate?: string }> } | null
    ;(e?.assignments || []).forEach((a) => {
      items.push({ title: a.title || (isAr ? "واجب" : "Assignment"), date: a.dueDate || "", type: isAr ? "موعد تسليم" : "Due date" })
    })
    ;(e?.exams || []).forEach((ex) => {
      items.push({ title: ex.title || (isAr ? "اختبار" : "Exam"), date: ex.startDate || "", type: isAr ? "اختبار" : "Exam" })
    })
    return items
  }, [eventsData, isAr])

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "الحصص القادمة" : "Upcoming Classes"}</h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isAr ? "جدول الحصص والمواعيد المهمة" : "Class schedule and important deadlines"}
        </p>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[#EC4899]" /></div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm">
            <div className="p-5 border-b border-[#E2E8F0]/60">
              <h3 className="font-bold text-[#0F172A]">{isAr ? "جدول الحصص" : "Weekly Schedule"}</h3>
            </div>
            <div className="p-4 space-y-3">
              {classSlots.length === 0 ? (
                <p className="text-sm text-[#64748B] text-center py-6">{isAr ? "لا توجد حصص مجدولة" : "No scheduled classes"}</p>
              ) : (
                classSlots.map((slot, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#F8FAFC]">
                    <div className="h-12 w-12 rounded-xl bg-[#EC4899]/10 flex flex-col items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4 text-[#EC4899]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {isAr ? slot.classNameAr || slot.className : slot.className}
                        {slot.subject ? ` · ${slot.subject}` : ""}
                      </p>
                      <p className="text-xs text-[#64748B] flex items-center gap-2 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {slot.day} {slot.startTime}{slot.endTime ? ` – ${slot.endTime}` : ""}
                        {slot.room ? ` · ${slot.room}` : ""}
                      </p>
                      {slot.child && (
                        <p className="text-xs text-[#EC4899] flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3" /> {slot.child.name}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {deadlines.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm">
              <div className="p-5 border-b border-[#E2E8F0]/60">
                <h3 className="font-bold text-[#0F172A]">{isAr ? "مواعيد مهمة" : "Important Deadlines"}</h3>
              </div>
              <div className="p-4 space-y-3">
                {deadlines.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-[#F8FAFC]">
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                      <p className="text-xs text-[#64748B]">{item.type}</p>
                    </div>
                    <p className="text-xs text-[#EC4899] font-medium">
                      {item.date ? new Date(item.date).toLocaleDateString(isAr ? "ar-SA" : "en-US") : "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
