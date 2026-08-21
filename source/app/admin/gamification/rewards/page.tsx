"use client"

import { useMemo, useState } from "react"
import { Gift, Loader2, Plus, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useGamificationAdminGuard } from "@/components/gamification/use-gamification-guard"

type RewardRow = {
  id: string
  title: string
  titleAr?: string | null
  type: string
  costPoints: number
  stock?: number | null
  claimedCount: number
  isActive: boolean
}

const REWARD_TYPES = ["COUPON", "POINTS_BONUS", "CUSTOM"] as const

const emptyForm = () => ({
  title: "",
  titleAr: "",
  description: "",
  type: "CUSTOM" as (typeof REWARD_TYPES)[number],
  costPoints: "100",
  stock: "",
  couponId: "",
  bonusPoints: "50",
  isActive: true,
})

export default function AdminGamificationRewardsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { enabled, loading: guardLoading } = useGamificationAdminGuard()
  const { showToast } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const { data: res, loading, refetch } = useApi(
    () => (enabled ? api.getAdminGamificationRewards() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const rows = useMemo<RewardRow[]>(() => {
    const raw = res as RewardRow[] | { data?: RewardRow[] } | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return Array.isArray(list) ? list : []
  }, [res])

  const buildConfig = () => {
    if (form.type === "COUPON" && form.couponId.trim()) return { couponId: form.couponId.trim() }
    if (form.type === "POINTS_BONUS") return { bonusPoints: Number(form.bonusPoints) || 0 }
    return null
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
        costPoints: Number(form.costPoints) || 0,
        stock: form.stock ? Number(form.stock) : null,
        rewardConfig: buildConfig(),
        isActive: form.isActive,
      }
      const res = editingId
        ? await api.updateAdminGamificationReward(editingId, body)
        : await api.createAdminGamificationReward(body)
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
    if (!confirm(isAr ? "حذف المكافأة؟" : "Delete reward?")) return
    const res = await api.deleteAdminGamificationReward(id)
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
          <Gift className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold">{isAr ? "مكافآت التلعيب" : "Gamification Rewards"}</h1>
        </div>
        <Button onClick={() => { setEditingId(null); setForm(emptyForm()); setModalOpen(true) }}>
          <Plus className="w-4 h-4 mr-2" />{isAr ? "إضافة" : "Add"}
        </Button>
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
                <th className="text-start p-3">{isAr ? "التكلفة" : "Cost"}</th>
                <th className="text-start p-3">{isAr ? "المطالب" : "Claims"}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="p-3">{isAr && row.titleAr ? row.titleAr : row.title}</td>
                  <td className="p-3">{row.type}</td>
                  <td className="p-3">{row.costPoints}</td>
                  <td className="p-3">{row.claimedCount}{row.stock != null ? ` / ${row.stock}` : ""}</td>
                  <td className="p-3 text-end">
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
            <div className="flex justify-between"><h2 className="font-semibold">{isAr ? "مكافأة جديدة" : "New Reward"}</h2><button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button></div>
            <input className="w-full border rounded-lg px-3 py-2" placeholder={isAr ? "العنوان" : "Title"} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select className="w-full border rounded-lg px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })}>
              {REWARD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder={isAr ? "تكلفة النقاط" : "Points cost"} value={form.costPoints} onChange={(e) => setForm({ ...form, costPoints: e.target.value })} />
            {form.type === "COUPON" && (
              <input className="w-full border rounded-lg px-3 py-2" placeholder="Coupon ID" value={form.couponId} onChange={(e) => setForm({ ...form, couponId: e.target.value })} />
            )}
            {form.type === "POINTS_BONUS" && (
              <input className="w-full border rounded-lg px-3 py-2" type="number" placeholder="Bonus points" value={form.bonusPoints} onChange={(e) => setForm({ ...form, bonusPoints: e.target.value })} />
            )}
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
