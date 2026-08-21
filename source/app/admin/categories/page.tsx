"use client"

import React, { useState, useEffect, useMemo } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Tag,
  ShoppingBag,
  GraduationCap,
  X,
  AlertTriangle,
  Check,
  Palette,
  FolderOpen,
  Loader2,
  ChevronDown,
  ChevronLeft,
  FolderPlus,
  Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useStore } from "@/lib/store"
import { api } from "@/hooks/use-api"
import { useAdminI18n } from "@/hooks/use-admin-i18n"
import { toSameOriginUploadSrc } from "@/lib/utils"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }
const stagger = { animate: { transition: { staggerChildren: 0.04 } } }

type ServiceType = "platform" | "store"

interface Category {
  id: string
  name: string
  nameEn: string | null
  slug: string
  service: string
  icon: string | null
  position: number
  status: string
  parentId?: string | null
  parent?: { id: string; name: string; nameEn?: string | null; slug: string } | null
  children?: Category[]
  price?: number
  discountPrice?: number | null
  currency?: string
}

const COLORS = [
  "#2563EB", "#8B5CF6", "#059669", "#F59E0B", "#EF4444",
  "#0EA5E9", "#6366F1", "#14B8A6", "#F97316", "#EC4899",
  "#84CC16", "#06B6D4",
]

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/[^\w\u0600-\u06FF-]+/g, "")
}

function getColorForCategory(cat: Category, index: number): string {
  return COLORS[index % COLORS.length]
}

function coerceFormNumber(value: unknown): string {
  if (value == null || value === "") return ""
  const n = Number(value)
  return Number.isFinite(n) ? String(n) : ""
}

function buildCategoryBreadcrumb(categories: Category[], cat: Category): string {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const parts: string[] = []
  let cur: Category | undefined = cat
  const seen = new Set<string>()
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    parts.unshift(cur.nameEn?.trim() || cur.name)
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return parts.join(" › ")
}

/** Total nested children count under `id` within `flat`. */
function countDescendantsIn(flat: Category[], id: string): number {
  const direct = flat.filter((c) => c.parentId === id)
  return direct.length + direct.reduce((sum, c) => sum + countDescendantsIn(flat, c.id), 0)
}

export default function CategoriesPage() {
  const { showToast } = useStore()
  const { t, tx } = useAdminI18n()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [serviceFilter, setServiceFilter] = useState<"all" | ServiceType>("all")
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingIcon, setUploadingIcon] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)

  const [form, setForm] = useState({
    name: "",
    nameEn: "",
    service: "platform" as ServiceType,
    color: COLORS[0],
    parentId: "" as string | null,
    price: "",
    discountPrice: "",
    currency: "USD",
    slug: "",
    status: "active",
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    setLoading(true)
    try {
      const res = await api.request("/admin/categories")
      if (res.success) {
        const data = res.data as any
        setCategories(Array.isArray(data) ? data : data?.data || [])
      }
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }

  const filtered = categories.filter((c) => {
    const matchSearch =
      !search ||
      c.name.includes(search) ||
      (c.nameEn && c.nameEn.toLowerCase().includes(search.toLowerCase()))
    const matchService = serviceFilter === "all" || c.service === serviceFilter
    return matchSearch && matchService
  })

  const platformCount = categories.filter((c) => c.service === "platform").length
  const storeCount = categories.filter((c) => c.service === "store").length

  const parentSelectOptions = useMemo(() => {
    const flat = categories.filter((c) => c.service === form.service)
    const exclude = new Set<string>()
    if (editing?.id) {
      exclude.add(editing.id)
      const addDesc = (pid: string) => {
        flat.filter((c) => c.parentId === pid).forEach((c) => {
          exclude.add(c.id)
          addDesc(c.id)
        })
      }
      addDesc(editing.id)
    }
    const opts: { id: string; label: string }[] = []
    const walk = (parentId: string | null, depth: number) => {
      flat
        .filter((c) => (parentId === null ? !c.parentId : c.parentId === parentId))
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
        .forEach((c) => {
          if (exclude.has(c.id)) return
          const prefix = depth > 0 ? `${"\u2003".repeat(depth)}└ ` : ""
          opts.push({
            id: c.id,
            label: `${prefix}${c.name}${c.nameEn ? ` (${c.nameEn})` : ""}`,
          })
          walk(c.id, depth + 1)
        })
    }
    walk(null, 0)
    return opts
  }, [categories, form.service, editing?.id])

  const populateFormFromCategory = (cat: Category) => {
    setForm({
      name: cat.name,
      nameEn: cat.nameEn || "",
      service: cat.service as ServiceType,
      color: cat.icon || COLORS[0],
      parentId: cat.parentId ?? null,
      price: coerceFormNumber(cat.price),
      discountPrice: coerceFormNumber(cat.discountPrice),
      currency: (cat.currency || "USD").trim() || "USD",
      slug: cat.slug || "",
      status: cat.status || "active",
    })
  }

  const openCreate = (parent?: Category | null) => {
    setEditing(null)
    setModalLoading(false)
    setForm({
      name: "",
      nameEn: "",
      service: (parent?.service === "store" ? "store" : "platform") as ServiceType,
      color: parent?.icon && parent.icon.startsWith("#") ? parent.icon : COLORS[0],
      parentId: parent?.id ?? null,
      price: "",
      discountPrice: "",
      currency: parent?.currency || "USD",
      slug: "",
      status: "active",
    })
    setShowModal(true)
  }

  const openEdit = async (cat: Category) => {
    setEditing(cat)
    populateFormFromCategory(cat)
    setShowModal(true)
    setModalLoading(true)
    try {
      const res = await api.request(`/admin/categories/${cat.id}`)
      if (res.success && res.data) {
        const full = res.data as Category
        setEditing(full)
        populateFormFromCategory(full)
      }
    } catch {
      // keep list row data
    } finally {
      setModalLoading(false)
    }
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      showToast(t("categories.nameRequired"), "error")
      return
    }

    setSaving(true)
    try {
      const priceNum = form.price.trim() === "" ? 0 : Number.parseFloat(form.price)
      const discRaw = form.discountPrice.trim()
      const discountNum = discRaw === "" ? null : Number.parseFloat(discRaw)

      if (editing) {
        const res = await api.request(`/admin/categories/${editing.id}`, {
          method: "PUT",
          body: {
            name: form.name.trim(),
            nameEn: form.nameEn.trim(),
            service: form.service,
            slug: (form.slug || editing.slug || slugify(form.nameEn || form.name)).trim(),
            icon: form.color,
            parentId: form.parentId || null,
            status: form.status,
            ...(form.service === "platform"
              ? {
                  price: Number.isFinite(priceNum) ? priceNum : 0,
                  discountPrice: discountNum != null && Number.isFinite(discountNum) ? discountNum : null,
                  currency: form.currency.trim() || "USD",
                }
              : {}),
          },
        })
        if (res.success) {
          showToast(t("categories.updateSuccess"))
          fetchCategories()
        } else {
          showToast(res.message || t("common.error"), "error")
        }
      } else {
        const res = await api.request("/admin/categories", {
          method: "POST",
          body: {
            name: form.name.trim(),
            nameEn: form.nameEn.trim(),
            slug: slugify(form.nameEn || form.name),
            service: form.service,
            icon: form.color,
            parentId: form.parentId || null,
            ...(form.service === "platform"
              ? {
                  price: Number.isFinite(priceNum) ? priceNum : 0,
                  discountPrice: discountNum != null && Number.isFinite(discountNum) ? discountNum : null,
                  currency: form.currency.trim() || "USD",
                }
              : {}),
          },
        })
        if (res.success) {
          showToast(t("categories.createSuccess"))
          fetchCategories()
        } else {
          showToast(res.message || t("common.error"), "error")
        }
      }
      setShowModal(false)
    } catch {
      showToast(t("common.unexpectedError"), "error")
    } finally {
      setSaving(false)
    }
  }

  const handleUploadCategoryImage = async (file: File) => {
    setUploadingIcon(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.uploadAdminFile(fd)
      if (res.success && res.data) {
        const data = res.data as { url?: string }
        if (data.url) {
          setForm((f) => ({ ...f, color: data.url! }))
          showToast(t("categories.iconUploadSuccess"))
        }
      } else {
        showToast(res.message || t("categories.iconUploadFailed"), "error")
      }
    } catch {
      showToast(t("categories.iconUploadFailed"), "error")
    } finally {
      setUploadingIcon(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await api.request(`/admin/categories/${deleteTarget.id}`, { method: "DELETE" })
      if (res.success) {
        showToast(t("categories.deleteSuccess"))
        fetchCategories()
      } else {
        showToast(t("categories.deleteFailed"), "error")
      }
    } catch {
      showToast(t("common.error"), "error")
    }
    setDeleteTarget(null)
  }

  const renderCategoryTree = (parentId: string | null, depth: number, siblingBase: number): React.ReactNode => {
    const nodes = filtered
      .filter((c) => (parentId === null ? !c.parentId : c.parentId === parentId))
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))

    if (nodes.length === 0) return null

    return nodes.map((cat, idx) => {
      const color =
        cat.icon && cat.icon.startsWith("#") ? cat.icon : getColorForCategory(cat, siblingBase + idx + depth * 5)
      const iconImage = cat.icon && !cat.icon.startsWith("#") ? toSameOriginUploadSrc(cat.icon) || cat.icon : null
      const subCount = countDescendantsIn(filtered, cat.id)
      const nested = renderCategoryTree(cat.id, depth + 1, siblingBase + idx)
      const isNested = depth > 0

      return (
        <div key={cat.id} className="space-y-2">
          <motion.div
            variants={fadeUp}
            whileHover={{ y: isNested ? 0 : -2 }}
            className={`bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden group hover:shadow-md transition-all ${isNested ? "bg-white/80" : ""}`}
          >
            <div className={isNested ? "h-1" : "h-2"} style={{ backgroundColor: color }} />
            <div className={isNested ? "p-4" : "p-5"}>
              <div className={`flex justify-between gap-3 ${isNested ? "items-center" : "items-start"}`}>
                <div className="flex items-center gap-3">
                  {iconImage ? (
                    <div
                      className={`relative shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50 ${isNested ? "h-8 w-8" : "h-11 w-11"}`}
                    >
                      <Image src={iconImage} alt={cat.name} fill className="object-cover" sizes={isNested ? "32px" : "44px"} />
                    </div>
                  ) : (
                    <div
                      className={`flex shrink-0 items-center justify-center rounded-xl ${isNested ? "h-8 w-8" : "h-11 w-11"}`}
                      style={{ backgroundColor: `${color}15` }}
                    >
                      <Tag className={isNested ? "w-3.5 h-3.5" : "w-5 h-5"} style={{ color }} />
                    </div>
                  )}
                  <div>
                    {isNested && <ChevronLeft className="mb-1 w-4 h-4 text-slate-300 inline me-1" />}
                    <h3 className={`font-bold text-slate-900 ${isNested ? "text-sm" : "text-sm"}`}>{cat.name}</h3>
                    {cat.nameEn && (
                      <p className={`text-slate-400 mt-0.5 ${isNested ? "text-[11px]" : "text-xs"}`} dir="ltr">
                        {cat.nameEn}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => openCreate(cat)}
                    className="p-1.5 rounded-lg hover:bg-violet-50 text-violet-500"
                    title={t("categories.addSubcategory")}
                  >
                    <FolderPlus className={isNested ? "w-3 h-3" : "w-3.5 h-3.5"} />
                  </button>
                  <button type="button" onClick={() => openEdit(cat)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                    <Edit className={isNested ? "w-3 h-3" : "w-3.5 h-3.5"} />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(cat)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500">
                    <Trash2 className={isNested ? "w-3 h-3" : "w-3.5 h-3.5"} />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 flex-wrap">
                <Badge
                  className={`text-[10px] font-semibold px-2 py-0.5 ${
                    cat.service === "platform"
                      ? "bg-violet-50 text-violet-600 hover:bg-violet-50"
                      : "bg-amber-50 text-amber-600 hover:bg-amber-50"
                  }`}
                >
                  {cat.service === "platform" ? (
                    <>
                      <GraduationCap className="w-3 h-3 ms-1 inline" /> {t("categories.filterPlatform")}
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3 h-3 ms-1 inline" /> {t("categories.filterStore")}
                    </>
                  )}
                </Badge>
                {subCount > 0 && (
                  <Badge className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 text-slate-600">
                    {tx(`${subCount} تصنيف فرعي`, `${subCount} subcategories`)}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-400">
                <span dir="ltr">{cat.slug}</span>
              </div>
            </div>
          </motion.div>

          {nested ? (
            <div className="me-4 sm:me-6 lg:me-10 border-e-2 border-slate-200/60 ps-4 space-y-2">{nested}</div>
          ) : null}
        </div>
      )
    })
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      {/* Header */}
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("categories.manageTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("categories.pageSubtitle")}</p>
        </div>
        <Button
          onClick={() => openCreate()}
          className="gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25 h-11 px-6"
        >
          <Plus className="w-4 h-4" />
          {t("categories.addCategory")}
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={fadeUp} className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 mb-3">
            <Tag className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{categories.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">{t("categories.statsTotal")}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 mb-3">
            <GraduationCap className="w-5 h-5 text-violet-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{platformCount}</p>
          <p className="text-xs text-slate-400 mt-0.5">{t("categories.statsPlatform")}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 mb-3">
            <ShoppingBag className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{storeCount}</p>
          <p className="text-xs text-slate-400 mt-0.5">{t("categories.statsStore")}</p>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2.5 flex-1 max-w-md border border-slate-200/60">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("categories.searchPlaceholder")}
              className="bg-transparent text-sm outline-none w-full text-slate-900 placeholder:text-slate-400"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex gap-1 bg-slate-50 rounded-xl p-1 border border-slate-200/60">
            {[
              { value: "all" as const, label: t("common.all") },
              { value: "platform" as const, label: t("categories.filterPlatform"), icon: GraduationCap },
              { value: "store" as const, label: t("categories.filterStore"), icon: ShoppingBag },
            ].map((item) => (
              <button
                key={item.value}
                onClick={() => setServiceFilter(item.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  serviceFilter === item.value
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {item.icon && <item.icon className="w-3.5 h-3.5" />}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Categories Grid */}
      {loading ? (
        <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden animate-pulse">
              <div className="h-2 bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-slate-200" />
                  <div className="space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-24" />
                    <div className="h-2 bg-slate-200 rounded w-16" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      ) : filtered.length === 0 ? (
        <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-slate-200/60 shadow-sm p-16 flex flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 mb-5">
            <FolderOpen className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">{t("categories.noCategories")}</h3>
          <p className="text-sm text-slate-400 mt-2">
            {search ? t("common.tryAdjustSearch") : t("categories.emptyHint")}
          </p>
        </motion.div>
      ) : (
        <motion.div variants={fadeUp} className="space-y-4">
          {renderCategoryTree(null, 0, 0)}
        </motion.div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[min(90vh,calc(100dvh-2rem))] flex flex-col"
            >
              <div className="flex shrink-0 items-center justify-between p-5 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">
                  {editing ? t("categories.editCategory") : t("categories.newCategory")}
                </h3>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-slate-100">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
                {editing && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                    <p className="text-sm font-bold text-slate-900">{t("categories.editInfoTitle")}</p>
                    {modalLoading ? (
                      <p className="text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        {t("categories.editInfoLoading")}
                      </p>
                    ) : (
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        <div>
                          <dt className="text-slate-500">{t("categories.editInfoSlug")}</dt>
                          <dd className="font-mono font-semibold text-slate-800 mt-0.5" dir="ltr">
                            {form.slug || editing.slug}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">{t("categories.editInfoStatus")}</dt>
                          <dd className="mt-0.5">
                            <Badge
                              className={
                                (form.status || editing.status) === "active"
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-50"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-100"
                              }
                            >
                              {(form.status || editing.status) === "active"
                                ? t("categories.statusActive")
                                : t("categories.statusInactive")}
                            </Badge>
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-slate-500">{t("categories.editInfoPath")}</dt>
                          <dd className="font-medium text-slate-800 mt-0.5">
                            {buildCategoryBreadcrumb(categories, editing)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">{t("categories.editInfoParent")}</dt>
                          <dd className="font-medium text-slate-800 mt-0.5">
                            {editing.parent?.name ||
                              (editing.parentId
                                ? categories.find((c) => c.id === editing.parentId)?.name
                                : null) ||
                              t("categories.noParentRoot")}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">{t("categories.editInfoSubcategories")}</dt>
                          <dd className="font-medium text-slate-800 mt-0.5">
                            {countDescendantsIn(categories, editing.id)}
                          </dd>
                        </div>
                        {editing.service === "platform" && (
                          <div>
                            <dt className="text-slate-500">{t("categories.editInfoBundlePrice")}</dt>
                            <dd className="font-semibold text-slate-800 mt-0.5" dir="ltr">
                              {form.price.trim() !== ""
                                ? `${form.price} ${form.currency}`
                                : coerceFormNumber(editing.price)
                                  ? `${coerceFormNumber(editing.price)} ${editing.currency || form.currency}`
                                  : "—"}
                              {form.discountPrice.trim() !== "" && (
                                <span className="text-slate-500 font-normal ms-1">
                                  ({t("categories.discountPriceOptional")}: {form.discountPrice})
                                </span>
                              )}
                            </dd>
                          </div>
                        )}
                        <div className="sm:col-span-2">
                          <dt className="text-slate-500">{t("categories.editInfoPublicUrl")}</dt>
                          <dd className="font-mono text-blue-600 mt-0.5 break-all" dir="ltr">
                            /categories/{form.slug || editing.slug}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </div>
                )}

                <div>
                  <label className="text-sm font-bold text-slate-900 block mb-2">{t("categories.parentCategoryOptional")}</label>
                  <select
                    value={form.parentId || ""}
                    onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value || null }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 bg-white"
                  >
                    <option value="">{t("categories.noParentRoot")}</option>
                    {parentSelectOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-900 block mb-2">{t("categories.serviceBelongsTo")}</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, service: "platform" }))}
                      className={`flex flex-col items-center gap-2 p-5 rounded-xl border-2 transition-all ${
                        form.service === "platform" ? "border-violet-500 bg-violet-50" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <GraduationCap className={`w-8 h-8 ${form.service === "platform" ? "text-violet-600" : "text-slate-400"}`} />
                      <div className="text-center">
                        <p className={`text-sm font-bold ${form.service === "platform" ? "text-violet-700" : "text-slate-700"}`}>{t("categories.filterPlatform")}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{t("categories.platformShortDesc")}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, service: "store" }))}
                      className={`flex flex-col items-center gap-2 p-5 rounded-xl border-2 transition-all ${
                        form.service === "store" ? "border-amber-500 bg-amber-50" : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <ShoppingBag className={`w-8 h-8 ${form.service === "store" ? "text-amber-600" : "text-slate-400"}`} />
                      <div className="text-center">
                        <p className={`text-sm font-bold ${form.service === "store" ? "text-amber-700" : "text-slate-700"}`}>{t("categories.storeService")}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{t("categories.storeShortDesc")}</p>
                      </div>
                    </button>
                  </div>
                </div>

                {form.service === "platform" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                    <p className="text-sm font-bold text-slate-900">{t("categories.bundlePriceTitle")}</p>
                    <p className="text-xs text-slate-500">{t("categories.bundlePriceHint")}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-medium text-slate-600 block mb-1">{t("common.price")}</label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={form.price}
                          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                          className="rounded-xl h-10"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-600 block mb-1">{t("categories.discountPriceOptional")}</label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={form.discountPrice}
                          onChange={(e) => setForm((f) => ({ ...f, discountPrice: e.target.value }))}
                          className="rounded-xl h-10"
                          placeholder="—"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-600 block mb-1">{t("categories.currencyLabel")}</label>
                        <select
                          value={form.currency}
                          onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm h-10 bg-white"
                        >
                          <option value="USD">USD</option>
                          <option value="SAR">SAR</option>
                          <option value="EGP">EGP</option>
                          <option value="AED">AED</option>
                          <option value="EUR">EUR</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("categories.nameArLabel")}</label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder={t("categories.namePlaceholder")}
                    className="rounded-xl h-11"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("categories.nameEnLabel")}</label>
                  <Input
                    value={form.nameEn}
                    onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                    placeholder="e.g. Programming"
                    className="rounded-xl h-11"
                    dir="ltr"
                  />
                </div>

                {editing ? (
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("categories.editInfoSlug")}</label>
                    <Input
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                      className="rounded-xl h-11 font-mono"
                      dir="ltr"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">{t("categories.slugAutoOnCreate")}</p>
                )}

                {editing && (
                  <div>
                    <label className="text-sm font-semibold text-slate-800 block mb-1.5">{t("categories.editInfoStatus")}</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 bg-white h-11"
                    >
                      <option value="active">{t("categories.statusActive")}</option>
                      <option value="inactive">{t("categories.statusInactive")}</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    {t("categories.categoryImageLabel")}
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                      <Upload className="w-4 h-4" />
                      {uploadingIcon ? t("common.uploading") : t("categories.uploadImage")}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingIcon}
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          if (file) await handleUploadCategoryImage(file)
                          e.currentTarget.value = ""
                        }}
                      />
                    </label>
                    {form.color && !form.color.startsWith("#") && (
                      <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-slate-200">
                        <Image
                          src={toSameOriginUploadSrc(form.color) || form.color}
                          alt="Category preview"
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{t("categories.categoryImageHint")}</p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    <Palette className="w-4 h-4 inline ml-1" /> {t("categories.colorLabel")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, color }))}
                        className={`w-8 h-8 rounded-lg transition-all ${
                          form.color === color ? "ring-2 ring-offset-2 ring-slate-900 scale-110" : "hover:scale-105"
                        }`}
                        style={{ backgroundColor: color }}
                      >
                        {form.color === color && <Check className="w-4 h-4 text-white mx-auto" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="shrink-0 p-5 border-t border-slate-100 flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setShowModal(false)} className="rounded-xl">{t("common.cancel")}</Button>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {editing ? t("common.update") : t("common.create")}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm"
            >
              <div className="p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 mx-auto mb-4">
                  <AlertTriangle className="w-7 h-7 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{t("categories.deleteCategory")}</h3>
                <p className="text-sm text-slate-500 mt-2">
                  {t("common.deleteConfirmPrefix")}{" "}
                  <span className="font-semibold text-slate-900">{deleteTarget.name}</span>?
                </p>
              </div>
              <div className="p-5 border-t border-slate-100 flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setDeleteTarget(null)} className="rounded-xl">{t("common.cancel")}</Button>
                <Button onClick={handleDelete} className="rounded-xl bg-red-500 hover:bg-red-600 text-white">{t("common.delete")}</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
