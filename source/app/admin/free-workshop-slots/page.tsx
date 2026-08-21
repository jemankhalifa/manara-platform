"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/hooks/use-api"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { useI18n } from "@/lib/i18n"
import { isTmceduTenant, isTmceduTenantHost } from "@/lib/tmcedu"

type SlotRow = {
  id: string
  startsAt: string
  endsAt: string
  capacity: number
  bookedCount: number
  status: string
  meetingUrl?: string | null
}

export default function AdminFreeWorkshopSlotsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const [tmceduHost, setTmceduHost] = useState(false)

  const tmceduTenant =
    tmceduHost ||
    isTmceduTenant(
      themeCtx?.config?.tenantRequestHost,
      themeCtx?.config?.business_name,
      themeCtx?.config?.siteContent?.site_name
    )

  useEffect(() => {
    if (typeof window !== "undefined") {
      setTmceduHost(isTmceduTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!tmceduTenant) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, tmceduTenant, router])

  const [loading, setLoading] = useState(true)
  const [slots, setSlots] = useState<SlotRow[]>([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    startsAt: "",
    endsAt: "",
    capacity: "1",
    meetingUrl: "",
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.getAdminFreeWorkshopSlots()
      const list = (res as { data?: SlotRow[] })?.data ?? []
      setSlots(Array.isArray(list) ? list : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (tmceduTenant) void load()
  }, [tmceduTenant])

  const createSlot = async () => {
    if (!form.startsAt || !form.endsAt) {
      showToast(isAr ? "أدخل وقت البداية والنهاية" : "Start and end times required", "error")
      return
    }
    setSaving(true)
    try {
      const res = await api.createAdminFreeWorkshopSlot({
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        capacity: Number(form.capacity) || 1,
        meetingUrl: form.meetingUrl.trim() || null,
      })
      if (res.success) {
        showToast(isAr ? "تم إنشاء الموعد" : "Slot created")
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
    const res = await api.cancelAdminFreeWorkshopSlot(id)
    if (res.success) {
      showToast(isAr ? "تم إلغاء الموعد" : "Slot cancelled")
      await load()
    } else {
      showToast(res.message || "Error", "error")
    }
  }

  if (!tmceduTenant) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#0F172A]">
        {isAr ? "مواعيد الورشة المجانية" : "Free Workshop Slots"}
      </h1>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#334155]">
          {isAr ? "إضافة موعد" : "Add slot"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1">
              {isAr ? "يبدأ" : "Starts"}
            </label>
            <Input
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1">
              {isAr ? "ينتهي" : "Ends"}
            </label>
            <Input
              type="datetime-local"
              value={form.endsAt}
              onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1">
              {isAr ? "السعة" : "Capacity"}
            </label>
            <Input
              type="number"
              min={1}
              value={form.capacity}
              onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#64748B] block mb-1">
              {isAr ? "رابط الاجتماع" : "Meeting URL"}
            </label>
            <Input
              value={form.meetingUrl}
              onChange={(e) => setForm((f) => ({ ...f, meetingUrl: e.target.value }))}
              placeholder="https://..."
            />
          </div>
        </div>
        <Button onClick={createSlot} disabled={saving} className="rounded-xl gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {isAr ? "إضافة موعد" : "Add slot"}
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : slots.length === 0 ? (
          <p className="p-8 text-center text-[#94A3B8] text-sm">
            {isAr ? "لا توجد مواعيد بعد" : "No slots yet"}
          </p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]">
            {slots.map((s) => (
              <li key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    {new Date(s.startsAt).toLocaleString(isAr ? "ar-EG" : "en-US")} —{" "}
                    {new Date(s.endsAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US")}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {s.bookedCount}/{s.capacity} · {s.status}
                  </p>
                </div>
                {s.status === "ACTIVE" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-red-600"
                    onClick={() => cancelSlot(s.id)}
                  >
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
