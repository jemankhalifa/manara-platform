"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Plus, Edit, Trash2, Loader2, Layers, X, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { slugifyCourseLevel } from "@/lib/course-levels"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

type CourseLevelRow = {
  id: string
  name: string
  nameAr: string | null
  slug: string
  position: number
  status: string
}

export default function AdminCourseLevelsPage() {
  const { showToast } = useStore()
  const { t, isAr } = useAdminI18n()
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const levelEnabled = themeCtx?.isCourseFieldEnabled("level") ?? false

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!levelEnabled) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, levelEnabled, router])

  const { data, loading, refetch } = useApi(() => api.getAdminCourseLevels(), {
    immediate: levelEnabled,
    deps: [levelEnabled],
  })

  const levels = useMemo<CourseLevelRow[]>(() => {
    const raw = data as any
    const list = raw?.data ?? raw ?? []
    return Array.isArray(list) ? list : []
  }, [data])

  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<CourseLevelRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CourseLevelRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: "",
    nameAr: "",
    slug: "",
    position: "0",
    status: "active" as "active" | "inactive",
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ name: "", nameAr: "", slug: "", position: String(levels.length), status: "active" })
    setShowModal(true)
  }

  const openEdit = (row: CourseLevelRow) => {
    setEditing(row)
    setForm({
      name: row.name,
      nameAr: row.nameAr ?? "",
      slug: row.slug,
      position: String(row.position),
      status: row.status === "inactive" ? "inactive" : "active",
    })
    setShowModal(true)
  }

  const onNameChange = (name: string) => {
    setForm((p) => ({
      ...p,
      name,
      slug: editing ? p.slug : slugifyCourseLevel(name),
    }))
  }

  const save = async () => {
    if (!form.name.trim()) {
      showToast(isAr ? "الاسم مطلوب" : "Name is required", "error")
      return
    }
    const slug = (form.slug.trim() || slugifyCourseLevel(form.name)).slice(0, 80)
    if (!slug) {
      showToast(isAr ? "المعرّف غير صالح" : "Invalid slug", "error")
      return
    }
    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        nameAr: form.nameAr.trim() || null,
        slug,
        position: Number(form.position) || 0,
        status: form.status,
      }
      const res = editing
        ? await api.updateAdminCourseLevel(editing.id, body)
        : await api.createAdminCourseLevel(body)
      if (res.success) {
        showToast(isAr ? "تم الحفظ" : "Saved")
        setShowModal(false)
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    try {
      const res = await api.deleteAdminCourseLevel(deleteTarget.id)
      if (res.success) {
        showToast(isAr ? "تم الحذف" : "Deleted")
        setDeleteTarget(null)
        refetch()
      } else {
        showToast(res.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
      }
    } finally {
      setSaving(false)
    }
  }

  if (!levelEnabled) return null

  return (
    <div className="space-y-6">
      <motion.div variants={fadeUp} initial="initial" animate="animate" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
            <Layers className="w-7 h-7 text-primary" />
            {isAr ? "مستويات الدورات" : "Course Levels"}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr
              ? "إدارة المستويات المتاحة عند إنشاء أو تعديل الدورات."
              : "Manage levels available when creating or editing courses."}
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 rounded-xl">
          <Plus className="w-4 h-4" />
          {isAr ? "إضافة مستوى" : "Add level"}
        </Button>
      </motion.div>

      <motion.div variants={fadeUp} initial="initial" animate="animate" className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : levels.length === 0 ? (
          <div className="py-16 text-center text-[#64748B]">
            {isAr ? "لا توجد مستويات بعد." : "No levels yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]/60">
                <tr>
                  <th className="text-start px-4 py-3 font-semibold text-[#64748B]">{isAr ? "الاسم" : "Name"}</th>
                  <th className="text-start px-4 py-3 font-semibold text-[#64748B]">{isAr ? "الاسم (عربي)" : "Name (AR)"}</th>
                  <th className="text-start px-4 py-3 font-semibold text-[#64748B]">{isAr ? "المعرّف" : "Slug"}</th>
                  <th className="text-start px-4 py-3 font-semibold text-[#64748B]">{isAr ? "الترتيب" : "Order"}</th>
                  <th className="text-start px-4 py-3 font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</th>
                  <th className="text-end px-4 py-3 font-semibold text-[#64748B]">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {levels.map((row) => (
                  <tr key={row.id} className="border-b border-[#E2E8F0]/40 hover:bg-[#F8FAFC]/80">
                    <td className="px-4 py-3 font-medium text-[#0F172A]">{row.name}</td>
                    <td className="px-4 py-3 text-[#64748B]" dir="rtl">{row.nameAr || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#64748B]">{row.slug}</td>
                    <td className="px-4 py-3">{row.position}</td>
                    <td className="px-4 py-3">
                      <Badge variant={row.status === "active" ? "default" : "secondary"}>
                        {row.status === "active" ? (isAr ? "نشط" : "Active") : isAr ? "غير نشط" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="icon" className="rounded-xl" onClick={() => openEdit(row)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="icon" className="rounded-xl text-red-600" onClick={() => setDeleteTarget(row)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => !saving && setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {editing ? (isAr ? "تعديل مستوى" : "Edit level") : isAr ? "مستوى جديد" : "New level"}
                </h2>
                <button type="button" onClick={() => setShowModal(false)} className="text-[#64748B]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#64748B]">{isAr ? "الاسم (EN)" : "Name (EN)"}</label>
                  <Input value={form.name} onChange={(e) => onNameChange(e.target.value)} className="mt-1 rounded-xl" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#64748B]">{isAr ? "الاسم (AR)" : "Name (AR)"}</label>
                  <Input value={form.nameAr} onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))} className="mt-1 rounded-xl" dir="rtl" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#64748B]">{isAr ? "المعرّف (slug)" : "Slug"}</label>
                  <Input value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} className="mt-1 rounded-xl font-mono text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#64748B]">{isAr ? "الترتيب" : "Order"}</label>
                    <Input type="number" min={0} value={form.position} onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))} className="mt-1 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#64748B]">{isAr ? "الحالة" : "Status"}</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as "active" | "inactive" }))}
                      className="mt-1 w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                    >
                      <option value="active">{isAr ? "نشط" : "Active"}</option>
                      <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setShowModal(false)} disabled={saving}>
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button className="rounded-xl gap-2" onClick={save} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isAr ? "حفظ" : "Save"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => !saving && setDeleteTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 text-red-600">
                <AlertTriangle className="w-6 h-6" />
                <h2 className="text-lg font-bold">{isAr ? "حذف المستوى؟" : "Delete level?"}</h2>
              </div>
              <p className="text-sm text-[#64748B]">
                {isAr
                  ? `سيتم حذف "${deleteTarget.name}". لا يمكن الحذف إذا كانت دورات تستخدم هذا المستوى.`
                  : `"${deleteTarget.name}" will be removed. Deletion fails if courses still use this level.`}
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setDeleteTarget(null)} disabled={saving}>
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button variant="destructive" className="rounded-xl" onClick={confirmDelete} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isAr ? "حذف" : "Delete"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
