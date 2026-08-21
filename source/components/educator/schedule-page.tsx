"use client"

import { useMemo, useState } from "react"
import { Loader2, Plus, Trash2, Pencil } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

const daysEn = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
const daysLabelsEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const daysLabelsAr = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

type ScheduleSlot = {
  id: string
  day: string
  startTime: string
  endTime: string
  subject?: string | null
  room?: string | null
  classId?: string | null
}

export function EducatorSchedulePage() {
  const { locale } = useI18n()
  const { showToast } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ScheduleSlot | null>(null)
  const [form, setForm] = useState({ day: "sunday", startTime: "08:00", endTime: "09:00", subject: "", room: "", classId: "" })
  const [saving, setSaving] = useState(false)

  const { data: scheduleRes, loading, refetch } = useApi(() => api.getTeacherSchedule())
  const slots = (Array.isArray(scheduleRes) ? scheduleRes : []) as ScheduleSlot[]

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
    return locale === "ar" ? daysLabelsAr[idx] : daysLabelsEn[idx]
  }

  const openCreate = () => {
    setEditing(null)
    setForm({ day: "sunday", startTime: "08:00", endTime: "09:00", subject: "", room: "", classId: "" })
    setShowForm(true)
  }

  const openEdit = (slot: ScheduleSlot) => {
    setEditing(slot)
    setForm({
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject ?? "",
      room: slot.room ?? "",
      classId: slot.classId ?? "",
    })
    setShowForm(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      const payload = {
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
        subject: form.subject || undefined,
        room: form.room || undefined,
        classId: form.classId || undefined,
      }
      const res = editing
        ? await api.updateTeacherSchedule(editing.id, payload)
        : await api.createTeacherSchedule(payload)
      if (res.success) {
        showToast(locale === "ar" ? "تم الحفظ" : "Saved", "success")
        setShowForm(false)
        refetch()
      }
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    const res = await api.deleteTeacherSchedule(id)
    if (res.success) {
      showToast(locale === "ar" ? "تم الحذف" : "Deleted", "success")
      refetch()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "الجدول الأسبوعي" : "Weekly Schedule"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{locale === "ar" ? "إدارة جدول الحصص" : "Manage your class schedule"}</p>
        </div>
        <Button onClick={openCreate} className="gap-2 bg-[#059669] text-white">
          <Plus className="w-4 h-4" />
          {locale === "ar" ? "إضافة حصة" : "Add Slot"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : slots.length === 0 ? (
        <div className="bg-white rounded-2xl border p-12 text-center text-[#64748B]">{locale === "ar" ? "لا يوجد جدول بعد" : "No schedule yet"}</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {daysEn.slice(0, 5).map((day) => (
            <div key={day} className="bg-white rounded-2xl border p-4">
              <h3 className="font-semibold mb-3">{dayLabel(day)}</h3>
              <div className="space-y-2">
                {(byDay[day] ?? []).map((slot) => (
                  <div key={slot.id} className="p-3 rounded-xl bg-[#F8FAFC] flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{slot.startTime} – {slot.endTime}</p>
                      {slot.subject && <p className="text-xs text-[#64748B]">{slot.subject}</p>}
                      {slot.room && <p className="text-xs text-[#64748B]">{locale === "ar" ? "قاعة" : "Room"}: {slot.room}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(slot)} className="p-1.5 hover:bg-white rounded-lg"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => remove(slot.id)} className="p-1.5 hover:bg-white rounded-lg text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
                {(byDay[day] ?? []).length === 0 && <p className="text-xs text-[#64748B]">{locale === "ar" ? "لا حصص" : "No slots"}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold">{editing ? (locale === "ar" ? "تعديل حصة" : "Edit Slot") : (locale === "ar" ? "إضافة حصة" : "Add Slot")}</h3>
            <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm">
              {daysEn.map((d, i) => (
                <option key={d} value={d}>{locale === "ar" ? daysLabelsAr[i] : daysLabelsEn[i]}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            </div>
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder={locale === "ar" ? "المادة" : "Subject"} className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder={locale === "ar" ? "القاعة" : "Room"} className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>{locale === "ar" ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={save} disabled={saving}>{saving ? "..." : (locale === "ar" ? "حفظ" : "Save")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
