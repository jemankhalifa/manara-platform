"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { CheckCircle2, Code2, ExternalLink, Loader2, Search, Trash2, XCircle } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

type Project = {
  id: string
  title: string
  titleAr?: string | null
  description?: string | null
  projectUrl?: string | null
  repoUrl?: string | null
  status: string
  student?: { id: string; name: string; email: string }
}

export default function AdminStudentProjectsPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { showToast } = useStore()
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const { data: res, refetch, loading } = useApi(
    () => api.getAdminPortfolioProjects({ status: statusFilter || undefined, search: search || undefined, limit: 50 }),
    { deps: [statusFilter, search] },
  )

  const projects = (() => {
    const r = res as { data?: Project[] } | Project[] | undefined
    return Array.isArray(r) ? r : (r?.data ?? [])
  })()

  const updateStatus = async (id: string, status: string) => {
    setUpdatingId(id)
    try {
      const result = await api.updateAdminPortfolioProject(id, { status })
      if (result.success) {
        showToast(isAr ? "تم التحديث" : "Updated")
        refetch()
      }
    } finally {
      setUpdatingId(null)
    }
  }

  const remove = async (id: string) => {
    const result = await api.deleteAdminPortfolioProject(id)
    if (result.success) {
      showToast(isAr ? "تم الحذف" : "Deleted")
      refetch()
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-[#0F172A]">{isAr ? "مشاريع الطلاب" : "Student Projects"}</h2>
        <p className="text-sm text-[#64748B] mt-1">{isAr ? "مراجعة واعتماد مشاريع الطلاب" : "Review and approve student portfolio projects"}</p>
      </motion.div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "بحث..." : "Search..."}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
        >
          <option value="">{isAr ? "كل الحالات" : "All statuses"}</option>
          <option value="pending">{isAr ? "قيد المراجعة" : "Pending"}</option>
          <option value="approved">{isAr ? "معتمد" : "Approved"}</option>
          <option value="rejected">{isAr ? "مرفوض" : "Rejected"}</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <Code2 className="w-12 h-12 text-[#94A3B8] mx-auto mb-4" />
          <p className="text-[#64748B]">{isAr ? "لا توجد مشاريع" : "No projects found"}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{isAr && p.titleAr ? p.titleAr : p.title}</h3>
                  <p className="text-sm text-[#64748B] mt-1">{p.student?.name} · {p.student?.email}</p>
                  {p.description && <p className="text-sm text-[#64748B] mt-2 line-clamp-2">{p.description}</p>}
                  <div className="flex gap-3 mt-2">
                    {p.projectUrl && <a href={p.projectUrl} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" />Demo</a>}
                    {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-xs text-[#64748B]">Repo</a>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    p.status === "approved" ? "bg-emerald-100 text-emerald-700"
                      : p.status === "rejected" ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                  }`}>{p.status}</span>
                  {p.status !== "approved" && (
                    <Button size="sm" variant="outline" disabled={updatingId === p.id} onClick={() => updateStatus(p.id, "approved")} className="gap-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />{isAr ? "اعتماد" : "Approve"}
                    </Button>
                  )}
                  {p.status !== "rejected" && (
                    <Button size="sm" variant="outline" disabled={updatingId === p.id} onClick={() => updateStatus(p.id, "rejected")} className="gap-1">
                      <XCircle className="w-4 h-4 text-red-500" />{isAr ? "رفض" : "Reject"}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => remove(p.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
