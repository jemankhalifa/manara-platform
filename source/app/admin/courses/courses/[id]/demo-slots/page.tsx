"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Loader2, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useAdminI18n } from "@/hooks/use-admin-i18n"

type SlotRow = {
  id: string
  startsAt: string
  endsAt: string
  capacity: number
  bookedCount: number
  status: string
  meetingUrl?: string | null
}

export default function CourseDemoSlotsPage() {
  const params = useParams()
  const courseId = params.id as string
  const router = useRouter()
  const { showToast } = useStore()
  const { t } = useAdminI18n()
  const themeCtx = useThemeConfigOptional()
  const demoEnabled = themeCtx?.isCourseFieldEnabled("demo_class_booking") ?? false

  const [loading, setLoading] = useState(true)
  const [slots, setSlots] = useState<SlotRow[]>([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    startsAt: "",
    endsAt: "",
    capacity: "1",
    meetingUrl: "",
  })

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!demoEnabled) router.replace(`/admin/courses/${courseId}/edit`)
  }, [themeCtx, themeCtx?.loading, demoEnabled, router, courseId])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.getAdminDemoSlots({ courseId })
      const list = (res as any)?.data ?? []
      setSlots(Array.isArray(list) ? list : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (demoEnabled) void load()
  }, [courseId, demoEnabled])

  const createSlot = async () => {
    if (!form.startsAt || !form.endsAt) {
      showToast(t("courseForm.demoSlotTimesRequired") || "Start and end times required", "error")
      return
    }
    setSaving(true)
    try {
      const res = await api.createAdminDemoSlot(courseId, {
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        capacity: Number(form.capacity) || 1,
        meetingUrl: form.meetingUrl.trim() || null,
      })
      if (res.success) {
        showToast(t("courseForm.demoSlotCreated") || "Slot created")
        setForm({ startsAt: "", endsAt: "", capacity: "1", meetingUrl: "" })
        await load()
      } else {
        showToast(res.message || "Error", "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const cancelSlot = async (id: string) => {
    const res = await api.cancelAdminDemoSlot(id)
    if (res.success) {
      showToast(t("courseForm.demoSlotCancelled") || "Slot cancelled")
      await load()
    } else {
      showToast(res.message || "Error", "error")
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/admin/courses/${courseId}/edit`} className="text-slate-500 hover:text-slate-800">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-slate-900">
          {t("courseForm.demoSlotsTitle") || "Demo class slots"}
        </h1>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-800">{t("courseForm.addDemoSlot") || "Add slot"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">{t("courseForm.startsAt") || "Starts"}</label>
            <Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">{t("courseForm.endsAt") || "Ends"}</label>
            <Input type="datetime-local" value={form.endsAt} onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">{t("courseForm.capacity") || "Capacity"}</label>
            <Input type="number" min={1} value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">{t("courseForm.meetingUrl") || "Meeting URL"}</label>
            <Input value={form.meetingUrl} onChange={(e) => setForm((f) => ({ ...f, meetingUrl: e.target.value }))} placeholder="https://..." />
          </div>
        </div>
        <Button onClick={createSlot} disabled={saving} className="rounded-xl gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {t("courseForm.addDemoSlot") || "Add slot"}
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : slots.length === 0 ? (
          <p className="p-8 text-center text-slate-400 text-sm">{t("courseForm.noDemoSlots") || "No slots yet"}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {slots.map((s) => (
              <li key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {new Date(s.startsAt).toLocaleString()} — {new Date(s.endsAt).toLocaleTimeString()}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.bookedCount}/{s.capacity} · {s.status}
                  </p>
                </div>
                {s.status === "ACTIVE" && (
                  <Button variant="outline" size="sm" className="rounded-xl text-red-600" onClick={() => cancelSlot(s.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
