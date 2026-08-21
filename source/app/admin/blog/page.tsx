"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { Eye, FileText, Loader2, Newspaper, Pencil, Plus, Trash2, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useApi, api } from "@/hooks/use-api"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { isMathapexTenant, isMathapexTenantHost } from "@/lib/mathapex"
import { resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

type BlogRow = {
  id: string
  title: string
  titleAr?: string | null
  content?: string | null
  contentAr?: string | null
  slug?: string | null
  image?: string | null
  author?: string | null
  category?: string | null
  status: string
  views?: number
  createdAt?: string
}

type BlogForm = {
  title: string
  titleAr: string
  content: string
  contentAr: string
  slug: string
  image: string
  author: string
  category: string
  status: "published" | "draft"
}

const emptyForm = (): BlogForm => ({
  title: "",
  titleAr: "",
  content: "",
  contentAr: "",
  slug: "",
  image: "",
  author: "",
  category: "",
  status: "published",
})

function slugifyTitle(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
}

async function uploadAdminAsset(file: File): Promise<string | null> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await api.uploadAdminFile(fd)
  return (res as { data?: { url?: string } })?.data?.url ?? null
}

function coverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export default function AdminBlogPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { showToast } = useStore()
  const [mathapexHost, setMathapexHost] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BlogForm>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const mathapexTenant =
    mathapexHost ||
    isMathapexTenant(themeCtx?.config?.tenantRequestHost, themeCtx?.config?.business_name, themeCtx?.config?.siteContent?.site_name)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMathapexHost(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!mathapexTenant) router.replace("/admin")
  }, [themeCtx, themeCtx?.loading, mathapexTenant, router])

  const { data: res, loading, refetch } = useApi(() => api.getAdminContent("BLOG"), {
    immediate: mathapexTenant,
  })

  const rows = useMemo<BlogRow[]>(() => {
    const raw = res as { data?: BlogRow[] } | BlogRow[] | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return (Array.isArray(list) ? list : []).map((r) => ({
      id: String(r.id),
      title: String(r.title || ""),
      titleAr: r.titleAr,
      content: r.content,
      contentAr: r.contentAr,
      slug: r.slug,
      image: r.image,
      author: r.author,
      category: r.category,
      status: String(r.status || "draft"),
      views: Number(r.views) || 0,
      createdAt: r.createdAt,
    }))
  }, [res])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm())
    setModalOpen(true)
  }

  const openEdit = (row: BlogRow) => {
    setEditingId(row.id)
    setForm({
      title: row.title,
      titleAr: row.titleAr || "",
      content: row.content || "",
      contentAr: row.contentAr || "",
      slug: row.slug || "",
      image: row.image || "",
      author: row.author || "",
      category: row.category || "",
      status: row.status === "published" || row.status === "active" ? "published" : "draft",
    })
    setModalOpen(true)
  }

  const handleImageUpload = async (file?: File | null) => {
    if (!file) return
    setUploadingImage(true)
    try {
      const url = await uploadAdminAsset(file)
      if (!url) {
        showToast(isAr ? "تعذر رفع الصورة" : "Failed to upload image", "error")
        return
      }
      setForm((prev) => ({ ...prev, image: url }))
      showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      showToast(isAr ? "يرجى إدخال عنوان المقال" : "Please enter the post title", "error")
      return
    }
    if (!form.content.trim() && !form.contentAr.trim()) {
      showToast(isAr ? "يرجى إدخال محتوى المقال" : "Please enter post content", "error")
      return
    }

    setSaving(true)
    try {
      const payload = {
        type: "BLOG",
        title: form.title.trim(),
        titleAr: form.titleAr.trim() || undefined,
        content: form.content.trim(),
        contentAr: form.contentAr.trim() || undefined,
        slug: form.slug.trim() || slugifyTitle(form.title),
        image: form.image.trim() || undefined,
        author: form.author.trim() || undefined,
        category: form.category.trim() || undefined,
        status: form.status,
      }
      const response = editingId
        ? await api.updateAdminContent(editingId, payload)
        : await api.createAdminContent(payload)
      if (!response?.success) {
        showToast(isAr ? "تعذر حفظ المقال" : "Failed to save post", "error")
        return
      }
      showToast(isAr ? "تم حفظ المقال" : "Post saved", "success")
      setModalOpen(false)
      refetch()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm(isAr ? "هل تريد حذف هذا المقال؟" : "Delete this post?")) return
    const response = await api.deleteAdminContent(id)
    if (!response?.success) {
      showToast(isAr ? "تعذر حذف المقال" : "Failed to delete post", "error")
      return
    }
    showToast(isAr ? "تم حذف المقال" : "Post deleted", "success")
    refetch()
  }

  if (!themeCtx || themeCtx.loading || !mathapexTenant) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
      </div>
    )
  }

  return (
    <m.div {...fadeUp} className="space-y-6" dir={dir}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{isAr ? "إدارة المدونة" : "Blog Management"}</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {isAr
              ? "أضف وعدّل مقالات المدونة التي تظهر للزوار في صفحة المدونة."
              : "Add and edit blog posts shown to visitors on the blog page."}
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          {isAr ? "إضافة مقال" : "Add Post"}
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Newspaper className="mx-auto mb-3 h-10 w-10 text-[#CBD5E1]" />
            <p className="text-sm text-[#64748B]">
              {isAr ? "لا توجد مقالات بعد. ابدأ بإضافة أول مقال." : "No posts yet. Add your first article."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الصورة" : "Image"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "العنوان" : "Title"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الكاتب" : "Author"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "المشاهدات" : "Views"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const cover = coverSrc(row.image)
                  const label = isAr ? row.titleAr || row.title : row.title
                  const published = row.status === "published" || row.status === "active"
                  return (
                    <tr key={row.id} className="border-t border-[#E2E8F0]/60">
                      <td className="px-4 py-3">
                        <div className="relative h-12 w-16 overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
                          {cover ? (
                            <Image src={cover} alt={label} fill className="object-cover" sizes="64px" unoptimized />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <FileText className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{label}</td>
                      <td className="px-4 py-3 text-sm text-[#64748B]">{row.author || "—"}</td>
                      <td className="px-4 py-3 text-sm text-[#64748B]">{row.views?.toLocaleString() ?? 0}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            published ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {published ? (isAr ? "منشور" : "Published") : isAr ? "مسودة" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" className="rounded-lg" onClick={() => openEdit(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {row.slug ? (
                            <Button variant="outline" size="sm" className="rounded-lg" asChild>
                              <a href={`/blog/${row.slug}`} target="_blank" rel="noopener noreferrer">
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                          ) : null}
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-lg text-red-600 hover:text-red-700"
                            onClick={() => handleDelete(row.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? (isAr ? "تعديل مقال" : "Edit Post") : isAr ? "إضافة مقال" : "Add Post"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان (English)" : "Title (English)"}</label>
                <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{isAr ? "العنوان (عربي)" : "Title (Arabic)"}</label>
                <Input value={form.titleAr} onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))} dir="rtl" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "الرابط (slug)" : "Slug"}</label>
              <Input
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder={slugifyTitle(form.title) || "post-title"}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">{isAr ? "الكاتب" : "Author"}</label>
                <Input value={form.author} onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{isAr ? "التصنيف" : "Category"}</label>
                <Input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "صورة المقال" : "Cover image"}</label>
              <div className="flex flex-wrap items-center gap-3">
                {form.image ? (
                  <div className="relative h-20 w-28 overflow-hidden rounded-lg border border-[#E2E8F0]">
                    <Image src={coverSrc(form.image)} alt="" fill className="object-cover" sizes="112px" unoptimized />
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, image: "" }))}
                      className="absolute right-1 top-1 rounded-full bg-black/50 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
                <Button type="button" variant="outline" disabled={uploadingImage} onClick={() => imageInputRef.current?.click()}>
                  {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isAr ? "رفع صورة" : "Upload image"}
                </Button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "المحتوى (English)" : "Content (English)"}</label>
              <textarea
                value={form.content}
                onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                rows={6}
                className="w-full resize-none rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "المحتوى (عربي)" : "Content (Arabic)"}</label>
              <textarea
                value={form.contentAr}
                onChange={(e) => setForm((p) => ({ ...p, contentAr: e.target.value }))}
                rows={6}
                dir="rtl"
                className="w-full resize-none rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{isAr ? "الحالة" : "Status"}</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as "published" | "draft" }))}
                className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-sm outline-none focus:border-primary"
              >
                <option value="published">{isAr ? "منشور" : "Published"}</option>
                <option value="draft">{isAr ? "مسودة" : "Draft"}</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isAr ? "حفظ" : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </m.div>
  )
}
