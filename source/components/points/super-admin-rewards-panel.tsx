"use client"

import React, { useCallback, useEffect, useState } from "react"
import { Gift, Pencil, Plus, Tag, Trash2, X } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export interface PointsRewardRow {
  id: string
  title: string
  titleAr: string | null
  description: string | null
  descriptionAr: string | null
  imageUrl: string | null
  costPoints: number
  category: string
  tenantId: string | null
  tenant?: { id: string; name: string; subdomain: string } | null
  stock: number | null
  redeemedCount: number
  redemptionsCount?: number
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
}

interface TenantOption {
  id: string
  name: string
  subdomain: string
}

const emptyForm = {
  title: "",
  titleAr: "",
  description: "",
  descriptionAr: "",
  imageUrl: "",
  costPoints: 1000,
  category: "REWARD" as "REWARD" | "OFFER",
  tenantId: "" as string,
  stock: "" as string,
  isActive: true,
  startsAt: "",
  endsAt: "",
}

export function SuperAdminRewardsPanel({ isAr }: { isAr: boolean }) {
  const [rewards, setRewards] = useState<PointsRewardRow[]>([])
  const [tenants, setTenants] = useState<TenantOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PointsRewardRow | null>(null)
  const [form, setForm] = useState(emptyForm)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [rRes, tRes] = await Promise.all([
      api.getSuperAdminPointsRewards(),
      api.getSuperAdminPointsTenants(),
    ])
    if (rRes.success && rRes.data) {
      setRewards((rRes.data as { rewards: PointsRewardRow[] }).rewards || [])
    }
    if (tRes.success && tRes.data) {
      const rows = (tRes.data as { tenants: TenantOption[] }).tenants || []
      setTenants(rows.map((t) => ({ id: t.id, name: t.name, subdomain: t.subdomain })))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (r: PointsRewardRow) => {
    setEditing(r)
    setForm({
      title: r.title,
      titleAr: r.titleAr || "",
      description: r.description || "",
      descriptionAr: r.descriptionAr || "",
      imageUrl: r.imageUrl || "",
      costPoints: r.costPoints,
      category: (r.category as "REWARD" | "OFFER") || "REWARD",
      tenantId: r.tenantId || "",
      stock: r.stock != null ? String(r.stock) : "",
      isActive: r.isActive,
      startsAt: r.startsAt ? r.startsAt.slice(0, 16) : "",
      endsAt: r.endsAt ? r.endsAt.slice(0, 16) : "",
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.title || !form.costPoints) return
    setSaving(true)
    const payload = {
      title: form.title,
      titleAr: form.titleAr || undefined,
      description: form.description || undefined,
      descriptionAr: form.descriptionAr || undefined,
      imageUrl: form.imageUrl || undefined,
      costPoints: Number(form.costPoints),
      category: form.category,
      tenantId: form.tenantId || null,
      stock: form.stock ? Number(form.stock) : null,
      isActive: form.isActive,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
    }
    if (editing) {
      await api.updateSuperAdminPointsReward(editing.id, payload)
    } else {
      await api.createSuperAdminPointsReward(payload)
    }
    setSaving(false)
    setShowForm(false)
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm(isAr ? "حذف أو إيقاف هذه المكافأة؟" : "Delete or deactivate this reward?")) return
    await api.deleteSuperAdminPointsReward(id)
    fetchData()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">
            {isAr ? "المكافآت والعروض" : "Rewards & Offers"}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? "أضف مكافآت يستبدلها الطلاب بنقاطهم"
              : "Add rewards students can redeem with their points"}
          </p>
        </div>
        <Button onClick={openCreate} className="rounded-xl bg-[#072A52] gap-2">
          <Plus className="w-4 h-4" />
          {isAr ? "إضافة مكافأة" : "Add Reward"}
        </Button>
      </div>

      {loading ? (
        <div className="animate-pulse h-32 bg-white rounded-2xl" />
      ) : rewards.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#E2E8F0] p-10 text-center">
          <Gift className="w-10 h-10 text-[#CBD5E1] mx-auto mb-3" />
          <p className="text-[#64748B] text-sm">{isAr ? "لا توجد مكافآت بعد" : "No rewards yet"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rewards.map((r) => (
            <div
              key={r.id}
              className={`bg-white rounded-2xl border p-4 ${
                r.isActive ? "border-[#E2E8F0]/60" : "border-red-200 opacity-70"
              }`}
            >
              <div className="flex gap-3">
                <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-[#072A52] to-[#0a4480] flex items-center justify-center shrink-0">
                  {r.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.imageUrl} alt="" className="h-full w-full object-cover rounded-xl" />
                  ) : (
                    <Gift className="w-7 h-7 text-[#FAAC0A]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[#0F172A] text-sm truncate">
                        {isAr && r.titleAr ? r.titleAr : r.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-black text-[#072A52]">
                          {r.costPoints.toLocaleString()} {isAr ? "نقطة" : "pts"}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            r.category === "OFFER"
                              ? "bg-orange-100 text-orange-700"
                              : "bg-[#FAAC0A]/20 text-[#072A52]"
                          }`}
                        >
                          {r.category === "OFFER"
                            ? isAr ? "عرض" : "Offer"
                            : isAr ? "مكافأة" : "Reward"}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-2 line-clamp-2">
                    {isAr && r.descriptionAr ? r.descriptionAr : r.description}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2 text-[10px] text-[#64748B]">
                    {r.tenant ? (
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {r.tenant.name}
                      </span>
                    ) : (
                      <span>{isAr ? "كل السناتر" : "All centers"}</span>
                    )}
                    <span>
                      {isAr ? "استبدال:" : "Redeemed:"} {r.redeemedCount}
                      {r.stock != null ? ` / ${r.stock}` : ""}
                    </span>
                    {!r.isActive && (
                      <span className="text-red-500 font-bold">{isAr ? "متوقف" : "Inactive"}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-[#0F172A]">
                {editing
                  ? isAr ? "تعديل مكافأة" : "Edit Reward"
                  : isAr ? "مكافأة جديدة" : "New Reward"}
              </h3>
              <button type="button" onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-[#F1F5F9]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "العنوان (EN)" : "Title (EN)"}</label>
                  <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="rounded-xl mt-1" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "العنوان (AR)" : "Title (AR)"}</label>
                  <Input value={form.titleAr} onChange={(e) => setForm((f) => ({ ...f, titleAr: e.target.value }))} className="rounded-xl mt-1" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "الوصف" : "Description"}</label>
                <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "الوصف (AR)" : "Description (AR)"}</label>
                <Input value={form.descriptionAr} onChange={(e) => setForm((f) => ({ ...f, descriptionAr: e.target.value }))} className="rounded-xl mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "التكلفة (نقاط)" : "Cost (points)"}</label>
                  <Input type="number" min={1} value={form.costPoints} onChange={(e) => setForm((f) => ({ ...f, costPoints: Number(e.target.value) }))} className="rounded-xl mt-1" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "النوع" : "Type"}</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as "REWARD" | "OFFER" }))}
                    className="w-full mt-1 h-10 rounded-xl border border-input px-3 text-sm"
                  >
                    <option value="REWARD">{isAr ? "مكافأة" : "Reward"}</option>
                    <option value="OFFER">{isAr ? "عرض" : "Offer"}</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "السنتر (اختياري)" : "Center (optional)"}</label>
                  <select
                    value={form.tenantId}
                    onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}
                    className="w-full mt-1 h-10 rounded-xl border border-input px-3 text-sm"
                  >
                    <option value="">{isAr ? "كل السناتر" : "All centers"}</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "المخزون (فارغ = غير محدود)" : "Stock (empty = unlimited)"}</label>
                  <Input value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="rounded-xl mt-1" placeholder="∞" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "رابط الصورة" : "Image URL"}</label>
                <Input value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} className="rounded-xl mt-1" placeholder="https://..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "يبدأ في" : "Starts at"}</label>
                  <Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} className="rounded-xl mt-1" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#64748B]">{isAr ? "ينتهي في" : "Ends at"}</label>
                  <Input type="datetime-local" value={form.endsAt} onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))} className="rounded-xl mt-1" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-[#64748B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="rounded"
                />
                {isAr ? "نشط ويظهر للطلاب" : "Active and visible to students"}
              </label>
            </div>
            <div className="p-5 border-t flex gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1 rounded-xl">
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSave} disabled={saving} className="flex-1 rounded-xl bg-[#FAAC0A] text-[#072A52] hover:bg-[#e09b09]">
                {saving ? "..." : isAr ? "حفظ" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
