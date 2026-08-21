"use client"

import { useMemo, useState } from "react"
import { Loader2, Pencil, Plus, Trash2, Trophy, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useGamificationAdminGuard } from "@/components/gamification/use-gamification-guard"

type BadgeRow = {
  id: string
  name: string
  nameAr?: string | null
  description?: string | null
  triggerType: string
  xpReward: number
  pointsReward: number
  rarity: string
  isActive: boolean
  sortOrder: number
  _count?: { userBadges: number }
}

const TRIGGER_TYPES = [
  "MANUAL",
  "LESSON_COMPLETE",
  "COURSE_COMPLETE",
  "EXAM_PASS",
  "LOGIN_STREAK",
  "XP_THRESHOLD",
] as const

const emptyForm = () => ({
  name: "",
  nameAr: "",
  description: "",
  triggerType: "MANUAL" as (typeof TRIGGER_TYPES)[number],
  xpReward: "0",
  pointsReward: "0",
  rarity: "COMMON",
  isActive: true,
  sortOrder: "0",
  streakDays: "7",
  xpRequired: "100",
  lessonCount: "1",
})

export default function AdminGamificationBadgesPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { enabled, loading: guardLoading } = useGamificationAdminGuard()
  const { showToast } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const { data: res, loading, refetch } = useApi(
    () => (enabled ? api.getAdminGamificationBadges() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const rows = useMemo<BadgeRow[]>(() => {
    const raw = res as BadgeRow[] | { data?: BadgeRow[] } | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm())
    setModalOpen(true)
  }

  const openEdit = (row: BadgeRow) => {
    setEditingId(row.id)
    setForm({
      name: row.name,
      nameAr: row.nameAr ?? "",
      description: row.description ?? "",
      triggerType: (row.triggerType as typeof form.triggerType) || "MANUAL",
      xpReward: String(row.xpReward ?? 0),
      pointsReward: String(row.pointsReward ?? 0),
      rarity: row.rarity,
      isActive: row.isActive,
      sortOrder: String(row.sortOrder ?? 0),
      streakDays: "7",
      xpRequired: "100",
      lessonCount: "1",
    })
    setModalOpen(true)
  }

  const buildTriggerConfig = () => {
    if (form.triggerType === "LOGIN_STREAK") return { streakDays: Number(form.streakDays) || 7 }
    if (form.triggerType === "XP_THRESHOLD") return { xpRequired: Number(form.xpRequired) || 100 }
    if (form.triggerType === "LESSON_COMPLETE") return { count: Number(form.lessonCount) || 1 }
    if (form.triggerType === "COURSE_COMPLETE") return { count: 1 }
    return null
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        nameAr: form.nameAr.trim() || null,
        description: form.description.trim() || null,
        triggerType: form.triggerType,
        triggerConfig: buildTriggerConfig(),
        xpReward: Number(form.xpReward) || 0,
        pointsReward: Number(form.pointsReward) || 0,
        rarity: form.rarity,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      }
      const res = editingId
        ? await api.updateAdminGamificationBadge(editingId, body)
        : await api.createAdminGamificationBadge(body)
      if (res.success) {
        showToast(isAr ? "تم الحفظ" : "Saved", "success")
        setModalOpen(false)
        refetch()
      } else {
        showToast(res.message || "Error", "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(isAr ? "حذف الشارة؟" : "Delete badge?")) return
    const res = await api.deleteAdminGamificationBadge(id)
    if (res.success) {
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    }
  }

  if (guardLoading || !enabled) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Trophy className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">{isAr ? "شارات التلعيب" : "Gamification Badges"}</h1>
            <p className="text-muted-foreground text-sm">
              {isAr ? "إدارة الشارات والإنجازات" : "Manage badges and achievements"}
            </p>
          </div>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          {isAr ? "إضافة شارة" : "Add Badge"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-start p-3">{isAr ? "الاسم" : "Name"}</th>
                <th className="text-start p-3">{isAr ? "المحفز" : "Trigger"}</th>
                <th className="text-start p-3">XP</th>
                <th className="text-start p-3">{isAr ? "الحالة" : "Status"}</th>
                <th className="text-start p-3">{isAr ? "مكتسبة" : "Earned"}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="p-3 font-medium">{isAr && row.nameAr ? row.nameAr : row.name}</td>
                  <td className="p-3 text-muted-foreground">{row.triggerType}</td>
                  <td className="p-3">{row.xpReward}</td>
                  <td className="p-3">{row.isActive ? (isAr ? "نشط" : "Active") : (isAr ? "معطل" : "Off")}</td>
                  <td className="p-3">{row._count?.userBadges ?? 0}</td>
                  <td className="p-3 text-end space-x-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(row)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(row.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    {isAr ? "لا توجد شارات" : "No badges yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-background rounded-xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">
                {editingId ? (isAr ? "تعديل شارة" : "Edit Badge") : (isAr ? "شارة جديدة" : "New Badge")}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input className="w-full border rounded-lg px-3 py-2" placeholder={isAr ? "الاسم" : "Name"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="w-full border rounded-lg px-3 py-2" placeholder={isAr ? "الاسم (عربي)" : "Name (Arabic)"} value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
              <textarea className="w-full border rounded-lg px-3 py-2" placeholder={isAr ? "الوصف" : "Description"} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
              <select className="w-full border rounded-lg px-3 py-2" value={form.triggerType} onChange={(e) => setForm({ ...form, triggerType: e.target.value as typeof form.triggerType })}>
                {TRIGGER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {form.triggerType === "LOGIN_STREAK" && (
                <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder={isAr ? "أيام متتالية" : "Streak days"} value={form.streakDays} onChange={(e) => setForm({ ...form, streakDays: e.target.value })} />
              )}
              {form.triggerType === "XP_THRESHOLD" && (
                <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder="XP required" value={form.xpRequired} onChange={(e) => setForm({ ...form, xpRequired: e.target.value })} />
              )}
              {form.triggerType === "LESSON_COMPLETE" && (
                <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder={isAr ? "عدد الدروس" : "Lesson count"} value={form.lessonCount} onChange={(e) => setForm({ ...form, lessonCount: e.target.value })} />
              )}
              <div className="grid grid-cols-2 gap-3">
                <input className="border rounded-lg px-3 py-2" type="number" placeholder="XP reward" value={form.xpReward} onChange={(e) => setForm({ ...form, xpReward: e.target.value })} />
                <input className="border rounded-lg px-3 py-2" type="number" placeholder="Points reward" value={form.pointsReward} onChange={(e) => setForm({ ...form, pointsReward: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                {isAr ? "نشط" : "Active"}
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isAr ? "حفظ" : "Save")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
