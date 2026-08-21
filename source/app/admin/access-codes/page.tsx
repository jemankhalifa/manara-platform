"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Key,
  Plus,
  Loader2,
  Trash2,
  RefreshCw,
  Copy,
  Settings,
  CheckSquare,
  Square,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { normalizeApiList } from "@/lib/utils"
import {
  normalizeCategoryApiResponse,
  type CourseCategoryTreeItem,
} from "@/components/admin/courses/course-category-picker"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

interface CourseOption {
  id: string
  title: string
  titleAr?: string | null
}

interface AccessCodeItem {
  id: string
  code: string
  label?: string | null
  maxUses?: number | null
  usedCount: number
  expiresAt?: string | null
  isActive: boolean
  createdAt: string
  user?: { id: string; name: string; email: string } | null
  categories?: Array<{ category: { id: string; name: string; nameEn?: string | null } }>
  courses?: Array<{ course: { id: string; title: string; titleAr?: string | null } }>
}

function flattenCategories(
  cats: CourseCategoryTreeItem[],
  isAr: boolean,
  depth = 0
): Array<{ id: string; label: string; depth: number }> {
  const out: Array<{ id: string; label: string; depth: number }> = []
  for (const cat of cats) {
    out.push({ id: cat.id, label: isAr ? cat.name : (cat.nameEn || cat.name), depth })
    if (cat.children?.length) {
      out.push(...flattenCategories(cat.children, isAr, depth + 1))
    }
  }
  return out
}

function MultiSelectList({
  items,
  selected,
  onToggle,
  emptyLabel,
}: {
  items: Array<{ id: string; label: string; depth?: number }>
  selected: Set<string>
  onToggle: (id: string) => void
  emptyLabel: string
}) {
  if (!items.length) {
    return <p className="text-xs text-[#94A3B8] py-2">{emptyLabel}</p>
  }
  return (
    <div className="max-h-36 overflow-y-auto rounded-xl border border-[#E2E8F0]/80 p-2 space-y-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onToggle(item.id)}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-[#F8FAFC]"
          style={{ paddingInlineStart: `${8 + (item.depth ?? 0) * 12}px` }}
        >
          {selected.has(item.id) ? (
            <CheckSquare className="h-4 w-4 shrink-0 text-primary" />
          ) : (
            <Square className="h-4 w-4 shrink-0 text-[#94A3B8]" />
          )}
          <span className="truncate">{item.label}</span>
        </button>
      ))}
    </div>
  )
}

export default function AccessCodesPage() {
  const { locale } = useI18n()
  const { showToast } = useStore()
  const themeCtx = useThemeConfigOptional()
  const isAr = locale === "ar"
  const featureEnabled = themeCtx?.isFeatureEnabled("access_codes") === true
  const [search, setSearch] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    code: "",
    label: "",
    maxUses: 1,
    expiresAt: "",
    categoryIds: new Set<string>(),
    courseIds: new Set<string>(),
  })

  const [bulkForm, setBulkForm] = useState({
    count: 10,
    label: "",
    maxUses: 1,
    expiresAt: "",
    categoryIds: new Set<string>(),
    courseIds: new Set<string>(),
  })

  const { data: res, loading, refetch } = useApi<{ data: AccessCodeItem[]; total: number }>(
    () => api.getAdminAccessCodes({ search: search || undefined, page: 1, limit: 100 }),
    { deps: [search, featureEnabled] }
  )

  const { data: categoriesRes } = useApi<unknown>(
    () => api.request("/settings/categories?service=platform"),
    { deps: [featureEnabled] }
  )

  const { data: coursesRes } = useApi<unknown>(
    () => api.getAdminCourses({ limit: 500 }),
    { deps: [featureEnabled] }
  )

  const items = res?.data ?? []

  const categoryTree = useMemo(
    () => normalizeCategoryApiResponse(normalizeApiList(categoriesRes)) ?? [],
    [categoriesRes]
  )
  const coursesList = useMemo(() => normalizeApiList<CourseOption>(coursesRes), [coursesRes])

  const categoryOptions = useMemo(() => flattenCategories(categoryTree, isAr), [categoryTree, isAr])
  const courseOptions = useMemo(
    () =>
      coursesList.map((c) => ({
        id: c.id,
        label: isAr ? c.titleAr || c.title : c.title,
      })),
    [coursesList, isAr]
  )

  const toggleInSet = (set: Set<string>, id: string) => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      showToast(isAr ? "تم نسخ الرمز" : "Code copied", "success")
    } catch {
      showToast(isAr ? "تعذر النسخ" : "Copy failed", "error")
    }
  }

  const resetForm = () => {
    setForm({ code: "", label: "", maxUses: 1, expiresAt: "", categoryIds: new Set(), courseIds: new Set() })
  }

  const handleCreate = async () => {
    setSaving(true)
    try {
      const result = await api.createAdminAccessCode({
        code: form.code.trim() || undefined,
        label: form.label.trim() || undefined,
        maxUses: form.maxUses,
        expiresAt: form.expiresAt || undefined,
        categoryIds: form.categoryIds.size ? Array.from(form.categoryIds) : undefined,
        courseIds: form.courseIds.size ? Array.from(form.courseIds) : undefined,
      })
      if (result.success) {
        showToast(isAr ? "تم إنشاء الرمز" : "Access code created", "success")
        setShowCreate(false)
        resetForm()
        refetch()
      } else {
        showToast(result.message || (isAr ? "فشل الإنشاء" : "Create failed"), "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const handleBulk = async () => {
    setSaving(true)
    try {
      const result = await api.bulkCreateAdminAccessCodes({
        count: bulkForm.count,
        label: bulkForm.label.trim() || undefined,
        maxUses: bulkForm.maxUses,
        expiresAt: bulkForm.expiresAt || undefined,
        categoryIds: bulkForm.categoryIds.size ? Array.from(bulkForm.categoryIds) : undefined,
        courseIds: bulkForm.courseIds.size ? Array.from(bulkForm.courseIds) : undefined,
      })
      if (result.success) {
        showToast(isAr ? "تم إنشاء الرموز" : "Access codes created", "success")
        setShowBulk(false)
        refetch()
      } else {
        showToast(result.message || (isAr ? "فشل الإنشاء" : "Create failed"), "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (item: AccessCodeItem) => {
    const result = await api.updateAdminAccessCode(item.id, { isActive: !item.isActive })
    if (result.success) {
      refetch()
    } else {
      showToast(result.message || (isAr ? "فشل التحديث" : "Update failed"), "error")
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا الرمز؟" : "Delete this code?")) return
    const result = await api.deleteAdminAccessCode(id)
    if (result.success) {
      showToast(isAr ? "تم الحذف" : "Deleted", "success")
      refetch()
    } else {
      showToast(result.message || (isAr ? "فشل الحذف" : "Delete failed"), "error")
    }
  }

  const renderAssignments = (item: AccessCodeItem) => {
    const cats = item.categories?.map((c) => (isAr ? c.category.name : c.category.nameEn || c.category.name)) ?? []
    const courses = item.courses?.map((c) => (isAr ? c.course.titleAr || c.course.title : c.course.title)) ?? []
    if (!cats.length && !courses.length) return "—"
    const parts: string[] = []
    if (cats.length) parts.push(`${isAr ? "تصنيفات" : "Categories"}: ${cats.join(", ")}`)
    if (courses.length) parts.push(`${isAr ? "دورات" : "Courses"}: ${courses.join(", ")}`)
    return parts.join(" · ")
  }

  if (!featureEnabled) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-8 text-center">
          <Key className="mx-auto mb-3 h-10 w-10 text-[#94A3B8]" />
          <p className="text-sm text-[#64748B]">
            {isAr
              ? "ميزة رموز الدخول غير مفعّلة لهذه المنصة. اطلب من مشرف النظام تفعيلها."
              : "Access codes are not enabled for this tenant. Ask your super admin to enable the feature."}
          </p>
        </div>
      </div>
    )
  }

  const assignmentFields = (
    <>
      <div className="space-y-2">
        <Label>{isAr ? "التصنيفات (اختياري)" : "Categories (optional)"}</Label>
        <MultiSelectList
          items={categoryOptions}
          selected={showCreate ? form.categoryIds : bulkForm.categoryIds}
          onToggle={(id) => {
            if (showCreate) {
              setForm((prev) => ({ ...prev, categoryIds: toggleInSet(prev.categoryIds, id) }))
            } else {
              setBulkForm((prev) => ({ ...prev, categoryIds: toggleInSet(prev.categoryIds, id) }))
            }
          }}
          emptyLabel={isAr ? "لا توجد تصنيفات" : "No categories"}
        />
      </div>
      <div className="space-y-2">
        <Label>{isAr ? "الدورات (اختياري)" : "Courses (optional)"}</Label>
        <MultiSelectList
          items={courseOptions}
          selected={showCreate ? form.courseIds : bulkForm.courseIds}
          onToggle={(id) => {
            if (showCreate) {
              setForm((prev) => ({ ...prev, courseIds: toggleInSet(prev.courseIds, id) }))
            } else {
              setBulkForm((prev) => ({ ...prev, courseIds: toggleInSet(prev.courseIds, id) }))
            }
          }}
          emptyLabel={isAr ? "لا توجد دورات" : "No courses"}
        />
      </div>
    </>
  )

  return (
    <div className="p-4 md:p-6 space-y-6">
      <motion.div variants={fadeUp} initial="initial" animate="animate" className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "رموز الدخول" : "Access Codes"}</h1>
          <p className="text-sm text-[#64748B] mt-1">
            {isAr
              ? "أنشئ رموز دخول بدون كلمة مرور للطلاب مع تحديد التصنيفات والدورات اختيارياً"
              : "Generate passwordless login codes for students with optional categories and courses"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/settings?tab=features">
            <Button variant="outline" className="gap-2 rounded-xl">
              <Settings className="h-4 w-4" />
              {isAr ? "إعدادات التسجيل" : "Registration Settings"}
            </Button>
          </Link>
          <Button variant="outline" onClick={() => refetch()} className="gap-2 rounded-xl">
            <RefreshCw className="h-4 w-4" />
            {isAr ? "تحديث" : "Refresh"}
          </Button>
          <Button onClick={() => setShowBulk(true)} variant="outline" className="gap-2 rounded-xl">
            <Plus className="h-4 w-4" />
            {isAr ? "إنشاء جماعي" : "Bulk Generate"}
          </Button>
          <Button onClick={() => setShowCreate(true)} className="gap-2 rounded-xl bg-primary text-white">
            <Plus className="h-4 w-4" />
            {isAr ? "رمز جديد" : "New Code"}
          </Button>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} initial="initial" animate="animate" className="rounded-2xl border border-[#E2E8F0]/60 bg-white p-4">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isAr ? "بحث بالرمز..." : "Search by code..."}
          className="max-w-sm rounded-xl"
        />
      </motion.div>

      <motion.div variants={fadeUp} initial="initial" animate="animate" className="overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#64748B]">
            {isAr ? "لا توجد رموز بعد" : "No access codes yet"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الرمز" : "Code"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "التسمية" : "Label"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الوصول" : "Access"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "المستخدم" : "User"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الاستخدام" : "Uses"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الانتهاء" : "Expires"}</th>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3 text-end font-semibold">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-[#E2E8F0]/60">
                    <td className="px-4 py-3 font-mono font-semibold tracking-wider">{item.code}</td>
                    <td className="px-4 py-3">{item.label || "—"}</td>
                    <td className="px-4 py-3 max-w-xs text-xs text-[#64748B]">{renderAssignments(item)}</td>
                    <td className="px-4 py-3">{item.user?.name || (isAr ? "غير مرتبط" : "Unlinked")}</td>
                    <td className="px-4 py-3">
                      {item.usedCount}
                      {item.maxUses != null ? ` / ${item.maxUses}` : ` (${isAr ? "غير محدود" : "unlimited"})`}
                    </td>
                    <td className="px-4 py-3">
                      {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${item.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {item.isActive ? (isAr ? "نشط" : "Active") : (isAr ? "معطّل" : "Inactive")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => copyCode(item.code)}>
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleActive(item)}>
                          {item.isActive ? (isAr ? "إيقاف" : "Disable") : (isAr ? "تفعيل" : "Enable")}
                        </Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-4 w-4" />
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

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold">{isAr ? "إنشاء رمز دخول" : "Create Access Code"}</h2>
            <div className="space-y-2">
              <Label>{isAr ? "الرمز (اختياري — يُولَّد تلقائياً)" : "Code (optional — auto-generated)"}</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="rounded-xl uppercase" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "اسم الطالب (اختياري)" : "Student label (optional)"}</Label>
              <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "الحد الأقصى للاستخدام" : "Max uses"}</Label>
              <Input type="number" min={1} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) || 1 })} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "تاريخ الانتهاء (اختياري)" : "Expiry date (optional)"}</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="rounded-xl" />
            </div>
            {assignmentFields}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowCreate(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleCreate} disabled={saving} className="bg-primary text-white">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : (isAr ? "إنشاء" : "Create")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showBulk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold">{isAr ? "إنشاء رموز جماعياً" : "Bulk Generate Codes"}</h2>
            <div className="space-y-2">
              <Label>{isAr ? "العدد" : "Count"}</Label>
              <Input type="number" min={1} max={500} value={bulkForm.count} onChange={(e) => setBulkForm({ ...bulkForm, count: Number(e.target.value) || 10 })} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "التسمية الافتراضية (اختياري)" : "Default label (optional)"}</Label>
              <Input value={bulkForm.label} onChange={(e) => setBulkForm({ ...bulkForm, label: e.target.value })} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "الحد الأقصى للاستخدام لكل رمز" : "Max uses per code"}</Label>
              <Input type="number" min={1} value={bulkForm.maxUses} onChange={(e) => setBulkForm({ ...bulkForm, maxUses: Number(e.target.value) || 1 })} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>{isAr ? "تاريخ الانتهاء (اختياري)" : "Expiry date (optional)"}</Label>
              <Input type="date" value={bulkForm.expiresAt} onChange={(e) => setBulkForm({ ...bulkForm, expiresAt: e.target.value })} className="rounded-xl" />
            </div>
            {assignmentFields}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowBulk(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleBulk} disabled={saving} className="bg-primary text-white">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : (isAr ? "إنشاء" : "Generate")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
