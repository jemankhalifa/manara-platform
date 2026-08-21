"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  Code2,
  ExternalLink,
  Github,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Button } from "@/components/ui/button"

type Project = {
  id: string
  title: string
  titleAr?: string | null
  description?: string | null
  descriptionAr?: string | null
  projectUrl?: string | null
  repoUrl?: string | null
  imageUrl?: string | null
  technologies?: string | null
  status: string
  isPublic: boolean
}

const emptyForm = {
  title: "",
  titleAr: "",
  description: "",
  descriptionAr: "",
  projectUrl: "",
  repoUrl: "",
  imageUrl: "",
  technologies: "",
  isPublic: true,
}

export default function StudentPortfolioPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const router = useRouter()
  const themeCtx = useThemeConfigOptional()
  const enabled = themeCtx?.isFeatureEnabled("student_portfolio") ?? false
  const { showToast } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (!themeCtx || themeCtx.loading) return
    if (!enabled) router.replace("/dashboard")
  }, [themeCtx, themeCtx?.loading, enabled, router])

  const { data: res, refetch, loading } = useApi(
    () => (enabled ? api.getMyPortfolioProjects() : Promise.resolve({ success: true, data: [] })),
    { deps: [enabled] },
  )

  const projects = (() => {
    const r = res as { data?: Project[] } | Project[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })()

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (p: Project) => {
    setEditing(p)
    setForm({
      title: p.title,
      titleAr: p.titleAr ?? "",
      description: p.description ?? "",
      descriptionAr: p.descriptionAr ?? "",
      projectUrl: p.projectUrl ?? "",
      repoUrl: p.repoUrl ?? "",
      imageUrl: p.imageUrl ?? "",
      technologies: p.technologies ?? "",
      isPublic: p.isPublic,
    })
    setShowForm(true)
  }

  const handleImageUpload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const uploaded = await api.uploadAdminFile(fd)
      const url = (uploaded as { data?: { url?: string } })?.data?.url
      if (url) {
        setForm((prev) => ({ ...prev, imageUrl: url }))
        showToast(isAr ? "تم رفع الصورة" : "Image uploaded")
      }
    } catch {
      showToast(isAr ? "فشل رفع الصورة" : "Image upload failed", "error")
    } finally {
      setUploading(false)
    }
  }

  const save = async () => {
    if (!form.title.trim()) {
      showToast(isAr ? "أدخل عنوان المشروع" : "Enter project title", "error")
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        titleAr: form.titleAr.trim() || undefined,
        description: form.description.trim() || undefined,
        descriptionAr: form.descriptionAr.trim() || undefined,
        projectUrl: form.projectUrl.trim() || undefined,
        repoUrl: form.repoUrl.trim() || undefined,
        imageUrl: form.imageUrl.trim() || undefined,
        technologies: form.technologies.trim() || undefined,
        isPublic: form.isPublic,
      }
      const result = editing
        ? await api.updatePortfolioProject(editing.id, payload)
        : await api.createPortfolioProject(payload)
      if (result.success) {
        showToast(isAr ? "تم الحفظ" : "Saved")
        setShowForm(false)
        refetch()
      } else {
        showToast(result.message || (isAr ? "فشل الحفظ" : "Save failed"), "error")
      }
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    const result = await api.deletePortfolioProject(id)
    if (result.success) {
      showToast(isAr ? "تم الحذف" : "Deleted")
      refetch()
    }
  }

  const statusLabel = (status: string) => {
    if (status === "approved") return isAr ? "معتمد" : "Approved"
    if (status === "rejected") return isAr ? "مرفوض" : "Rejected"
    return isAr ? "قيد المراجعة" : "Pending"
  }

  if (!enabled) return null

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "معرض المشاريع" : "Projects Portfolio"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{isAr ? "اعرض مشاريعك البرمجية" : "Showcase your coding projects"}</p>
        </div>
        <Button onClick={openCreate} className="rounded-xl gap-2 bg-primary hover:bg-primary-hover text-white">
          <Plus className="w-4 h-4" />
          {isAr ? "مشروع جديد" : "New Project"}
        </Button>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <Code2 className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد مشاريع بعد" : "No projects yet"}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{isAr && p.titleAr ? p.titleAr : p.title}</h3>
                  <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${
                    p.status === "approved" ? "bg-emerald-100 text-emerald-700"
                      : p.status === "rejected" ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                  }`}>
                    {statusLabel(p.status)}
                  </span>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>{isAr ? "تعديل" : "Edit"}</Button>
                  <Button variant="ghost" size="sm" onClick={() => remove(p.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                </div>
              </div>
              {(isAr ? p.descriptionAr : p.description) && (
                <p className="text-sm text-[#64748B] mt-3 line-clamp-3">{isAr && p.descriptionAr ? p.descriptionAr : p.description}</p>
              )}
              {p.technologies && (
                <p className="text-xs text-[#94A3B8] mt-2">{p.technologies}</p>
              )}
              <div className="flex gap-3 mt-4">
                {p.projectUrl && (
                  <a href={p.projectUrl} target="_blank" rel="noreferrer" className="text-sm text-primary inline-flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5" />{isAr ? "عرض" : "Demo"}
                  </a>
                )}
                {p.repoUrl && (
                  <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-sm text-[#64748B] inline-flex items-center gap-1">
                    <Github className="w-3.5 h-3.5" />GitHub
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <h3 className="text-lg font-bold">{editing ? (isAr ? "تعديل المشروع" : "Edit Project") : (isAr ? "مشروع جديد" : "New Project")}</h3>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={isAr ? "العنوان (EN)" : "Title"} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <input value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} placeholder={isAr ? "العنوان (AR)" : "Title (Arabic)"} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder={isAr ? "الوصف" : "Description"} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <input value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder={isAr ? "التقنيات (React, Node...)" : "Technologies (React, Node...)"} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <input value={form.projectUrl} onChange={(e) => setForm({ ...form, projectUrl: e.target.value })} placeholder={isAr ? "رابط المشروع" : "Project URL"} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <input value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="GitHub / Repo URL" className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} />
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {isAr ? "رفع صورة" : "Upload image"}
              </span>
              {form.imageUrl && <span className="text-xs text-emerald-600">{isAr ? "تم الرفع" : "Uploaded"}</span>}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={save} disabled={saving} className="bg-primary text-white">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isAr ? "حفظ" : "Save")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
