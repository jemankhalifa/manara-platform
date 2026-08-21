"use client"

import { useMemo, useState } from "react"
import { Loader2, Pencil, Plus, Target, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useGamificationAdminGuard } from "@/components/gamification/use-gamification-guard"

type ChallengeRow = {
  id: string
  title: string
  titleAr?: string | null
  type: string
  targetValue: number
  xpReward: number
  pointsReward: number
  startsAt: string
  endsAt: string
  status: string
  _count?: { progress: number }
}

const CHALLENGE_TYPES = ["COMPLETE_LESSONS", "COMPLETE_COURSES", "EARN_XP", "LOGIN_STREAK"] as const

const emptyForm = () => ({
  title: "",
  titleAr: "",
  description: "",
  type: "EARN_XP" as (typeof CHALLENGE_TYPES)[number],
  targetValue: "100",
  xpReward: "50",
  pointsReward: "50",
  startsAt: new Date().toISOString().slice(0, 16),
  endsAt: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
  status: "ACTIVE" as "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED",
})

export default function AdminGamificationChallengesPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { enabled, loading: guardLoading } = useGamificationAdminGuard()
  const { showToast } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const { data: res, loading, refetch } = useApi(
    () => (enabled ? api.getAdminGamificationChallenges() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const rows = useMemo<ChallengeRow[]>(() => {
    const raw = res as ChallengeRow[] | { data?: ChallengeRow[] } | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm())
    setModalOpen(true)
  }

  const openEdit = (row: ChallengeRow) => {
    setEditingId(row.id)
    setForm({
      title: row.title,
      titleAr: row.titleAr ?? "",
      description: "",
      type: (row.type as typeof form.type) || "EARN_XP",
      targetValue: String(row.targetValue),
      xpReward: String(row.xpReward),
      pointsReward: String(row.pointsReward),
      startsAt: row.startsAt.slice(0, 16),
      endsAt: row.endsAt.slice(0, 16),
      status: row.status as typeof form.status,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    try {
      const body = {
        title: form.title.trim(),
        titleAr: form.titleAr.trim() || null,
        description: form.description.trim() || null,
        type: form.type,
        targetValue: Number(form.targetValue) || 1,
        xpReward: Number(form.xpReward) || 0,
        pointsReward: Number(form.pointsReward) || 0,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        status: form.status,
      }
      const res = editingId
        ? await api.updateAdminGamificationChallenge(editingId, body)
        : await api.createAdminGamificationChallenge(body)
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
    if (!confirm(isAr ? "حذف التحدي؟" : "Delete challenge?")) return
    const res = await api.deleteAdminGamificationChallenge(id)
    if (res.success) {
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    }
  }

  if (guardLoading || !enabled) {
    return <div className="flex justify-center min-h-[40vh] items-center"><Loader2 className="w-8 h-8 animate-spin" /></div>
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Target className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold">{isAr ? "تحديات التلعيب" : "Gamification Challenges"}</h1>
        </div>
        <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />{isAr ? "إضافة" : "Add"}</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-start p-3">{isAr ? "العنوان" : "Title"}</th>
                <th className="text-start p-3">{isAr ? "النوع" : "Type"}</th>
                <th className="text-start p-3">{isAr ? "الهدف" : "Target"}</th>
                <th className="text-start p-3">{isAr ? "الحالة" : "Status"}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="p-3">{isAr && row.titleAr ? row.titleAr : row.title}</td>
                  <td className="p-3 text-muted-foreground">{row.type}</td>
                  <td className="p-3">{row.targetValue}</td>
                  <td className="p-3">{row.status}</td>
                  <td className="p-3 text-end">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(row)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(row.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-background rounded-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between"><h2 className="font-semibold">{editingId ? (isAr ? "تعديل" : "Edit") : (isAr ? "جديد" : "New")}</h2><button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button></div>
            <input className="w-full border rounded-lg px-3 py-2" placeholder={isAr ? "العنوان" : "Title"} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select className="w-full border rounded-lg px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })}>
              {CHALLENGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder={isAr ? "قيمة الهدف" : "Target value"} value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <input className="border rounded-lg px-3 py-2" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
              <input className="border rounded-lg px-3 py-2" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            </div>
            <select className="w-full border rounded-lg px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
              {["DRAFT", "ACTIVE", "COMPLETED", "CANCELLED"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isAr ? "حفظ" : "Save")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
