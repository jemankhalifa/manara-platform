"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { m } from "framer-motion"
import { BookOpen, FileText, Loader2, Pencil, Plus, Trash2, Upload, X } from "lucide-react"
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

type BookRow = {
  id: string
  title: string
  titleAr?: string | null
  coverUrl?: string | null
  pdfUrl: string
  position: number
  status: string
}

type BookForm = {
  title: string
  titleAr: string
  coverUrl: string
  pdfUrl: string
  status: "active" | "inactive"
}

const emptyForm = (): BookForm => ({
  title: "",
  titleAr: "",
  coverUrl: "",
  pdfUrl: "",
  status: "active",
})

async function uploadAdminAsset(file: File): Promise<string | null> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await api.uploadAdminFile(fd)
  return (res as { data?: { url?: string } })?.data?.url ?? null
}

function bookCoverSrc(url?: string | null) {
  if (!url) return ""
  return toSameOriginUploadSrc(resolveImageUrl(url, "")) || url
}

export default function AdminBooksPage() {
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const { showToast } = useStore()
  const [mathapexHost, setMathapexHost] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BookForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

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

  const { data: res, loading, refetch } = useApi(() => api.getAdminBooks({ limit: 100 }), {
    immediate: mathapexTenant,
  })

  const rows = useMemo<BookRow[]>(() => {
    const raw = res as { data?: BookRow[] } | BookRow[] | null
    const list = Array.isArray(raw) ? raw : raw?.data ?? []
    return (Array.isArray(list) ? list : []).map((r) => ({
      id: String(r.id),
      title: String(r.title || ""),
      titleAr: r.titleAr,
      coverUrl: r.coverUrl,
      pdfUrl: String(r.pdfUrl || ""),
      position: Number(r.position) || 0,
      status: String(r.status || "active"),
    }))
  }, [res])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm())
    setModalOpen(true)
  }

  const openEdit = (row: BookRow) => {
    setEditingId(row.id)
    setForm({
      title: row.title,
      titleAr: row.titleAr || "",
      coverUrl: row.coverUrl || "",
      pdfUrl: row.pdfUrl,
      status: row.status === "inactive" ? "inactive" : "active",
    })
    setModalOpen(true)
  }

  const handleCoverUpload = async (file?: File | null) => {
    if (!file) return
    setUploadingCover(true)
    try {
      const url = await uploadAdminAsset(file)
      if (!url) {
        showToast(isAr ? "تعذر رفع الصورة" : "Failed to upload image", "error")
        return
      }
      setForm((prev) => ({ ...prev, coverUrl: url }))
      showToast(isAr ? "تم رفع الصورة" : "Image uploaded", "success")
    } finally {
      setUploadingCover(false)
    }
  }

  const handlePdfUpload = async (file?: File | null) => {
    if (!file) return
    setUploadingPdf(true)
    try {
      const url = await uploadAdminAsset(file)
      if (!url) {
        showToast(isAr ? "تعذر رفع ملف PDF" : "Failed to upload PDF", "error")
        return
      }
      setForm((prev) => ({ ...prev, pdfUrl: url }))
      showToast(isAr ? "تم رفع ملف PDF" : "PDF uploaded", "success")
    } finally {
      setUploadingPdf(false)
    }
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      showToast(isAr ? "يرجى إدخال اسم الكتاب" : "Please enter the book name", "error")
      return
    }
    if (!form.pdfUrl.trim()) {
      showToast(isAr ? "يرجى رفع ملف PDF" : "Please upload a PDF file", "error")
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        titleAr: form.titleAr.trim() || null,
        coverUrl: form.coverUrl.trim() || null,
        pdfUrl: form.pdfUrl.trim(),
        status: form.status,
      }
      const response = editingId
        ? await api.updateAdminBook(editingId, payload)
        : await api.createAdminBook(payload)
      if (!response?.success) {
        showToast(isAr ? "تعذر حفظ الكتاب" : "Failed to save book", "error")
        return
      }
      showToast(isAr ? "تم حفظ الكتاب" : "Book saved", "success")
      setModalOpen(false)
      refetch()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm(isAr ? "هل تريد حذف هذا الكتاب؟" : "Delete this book?")) return
    const response = await api.deleteAdminBook(id)
    if (!response?.success) {
      showToast(isAr ? "تعذر حذف الكتاب" : "Failed to delete book", "error")
      return
    }
    showToast(isAr ? "تم حذف الكتاب" : "Book deleted", "success")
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
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {isAr ? "إدارة الكتب" : "Books Management"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {isAr
              ? "أضف الكتب مع الاسم وصورة الغلاف وملف PDF لعرضها في صفحة مصادر إضافية."
              : "Add books with name, cover image, and PDF file for the Further Resources page."}
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 rounded-xl">
          <Plus className="h-4 w-4" />
          {isAr ? "إضافة كتاب" : "Add Book"}
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#64748B]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-[#CBD5E1]" />
            <p className="text-sm text-[#64748B]">
              {isAr ? "لا توجد كتب بعد. ابدأ بإضافة أول كتاب." : "No books yet. Add your first book."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الغلاف" : "Cover"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الاسم" : "Name"}</th>
                  <th className="px-4 py-3 text-start">PDF</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const cover = bookCoverSrc(row.coverUrl)
                  const label = isAr ? row.titleAr || row.title : row.title
                  return (
                    <tr key={row.id} className="border-t border-[#E2E8F0]/60">
                      <td className="px-4 py-3">
                        <div className="relative h-14 w-10 overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
                          {cover ? (
                            <Image src={cover} alt={label} fill className="object-cover" sizes="40px" unoptimized />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <BookOpen className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{label}</td>
                      <td className="px-4 py-3">
                        <a
                          href={row.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <FileText className="h-4 w-4" />
                          PDF
                        </a>
                      </td>
                      <td className="px-4 py-3 text-sm text-[#64748B]">
                        {row.status === "active"
                          ? isAr
                            ? "نشط"
                            : "Active"
                          : isAr
                            ? "غير نشط"
                            : "Inactive"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" className="rounded-lg" onClick={() => openEdit(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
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
        <DialogContent className="max-w-lg" dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? isAr
                  ? "تعديل الكتاب"
                  : "Edit Book"
                : isAr
                  ? "إضافة كتاب"
                  : "Add Book"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                {isAr ? "اسم الكتاب *" : "Book name *"}
              </label>
              <Input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                {isAr ? "الاسم بالعربية" : "Arabic name"}
              </label>
              <Input
                value={form.titleAr}
                onChange={(e) => setForm((prev) => ({ ...prev, titleAr: e.target.value }))}
                className="rounded-xl"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                {isAr ? "صورة الغلاف" : "Cover image"}
              </label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl gap-2"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                >
                  {uploadingCover ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isAr ? "رفع صورة" : "Upload image"}
                </Button>
                {form.coverUrl ? (
                  <div className="relative h-16 w-12 overflow-hidden rounded-md border border-[#E2E8F0]">
                    <Image
                      src={bookCoverSrc(form.coverUrl)}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="48px"
                      unoptimized
                    />
                    <button
                      type="button"
                      className="absolute -top-1 -end-1 rounded-full bg-white p-0.5 shadow"
                      onClick={() => setForm((prev) => ({ ...prev, coverUrl: "" }))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                {isAr ? "ملف PDF *" : "PDF file *"}
              </label>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => void handlePdfUpload(e.target.files?.[0])}
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl gap-2"
                  disabled={uploadingPdf}
                  onClick={() => pdfInputRef.current?.click()}
                >
                  {uploadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isAr ? "رفع PDF" : "Upload PDF"}
                </Button>
                {form.pdfUrl ? (
                  <a
                    href={form.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    <FileText className="h-4 w-4" />
                    {isAr ? "عرض الملف" : "View file"}
                  </a>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                {isAr ? "الحالة" : "Status"}
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value === "inactive" ? "inactive" : "active",
                  }))
                }
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none"
              >
                <option value="active">{isAr ? "نشط" : "Active"}</option>
                <option value="inactive">{isAr ? "غير نشط" : "Inactive"}</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" className="rounded-xl" onClick={() => setModalOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button className="rounded-xl" disabled={saving || uploadingCover || uploadingPdf} onClick={() => void handleSave()}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isAr ? "حفظ" : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </m.div>
  )
}
