"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Users, Clock, Plus, ChevronRight, ChevronLeft, MoreVertical, Loader2 } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const colors = ["from-[#059669] to-[#10B981]", "from-primary to-primary/90", "from-[#8B5CF6] to-[#A78BFA]", "from-[#F59E0B] to-[#FBBF24]"]

type ClassRow = {
  id: string
  name?: string
  subject?: string
  status?: string
  _count?: { students?: number; assignments?: number }
}

export function EducatorClassesPage({ basePath }: { basePath: string }) {
  const { locale, dir } = useI18n()
  const isRTL = dir === "rtl"
  const [showCreate, setShowCreate] = useState(false)
  const [createName, setCreateName] = useState("")
  const [createSubject, setCreateSubject] = useState("")
  const [saving, setSaving] = useState(false)

  const { data: classesRes, loading, refetch } = useApi(() => api.getTeacherClasses())
  const classes = (Array.isArray(classesRes) ? classesRes : []) as ClassRow[]

  const handleCreate = async () => {
    if (!createName.trim()) return
    setSaving(true)
    try {
      const res = await api.createTeacherClass({ name: createName.trim(), subject: createSubject.trim() || undefined })
      if (res.success) {
        setShowCreate(false)
        setCreateName("")
        setCreateSubject("")
        refetch()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "صفوفي" : "My Classes"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{locale === "ar" ? "إدارة صفوفك الدراسية" : "Manage your classes"}</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="bg-[#059669] hover:bg-[#047857] text-white rounded-xl gap-2">
          <Plus className="w-4 h-4" />
          {locale === "ar" ? "إنشاء صف جديد" : "Create Class"}
        </Button>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#64748B]" /></div>
      ) : classes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-12 text-center">
          <p className="text-[#64748B]">{locale === "ar" ? "لا توجد صفوف بعد" : "No classes yet"}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {classes.map((cls, i) => (
            <motion.div key={cls.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm overflow-hidden">
              <div className={`h-2 bg-gradient-to-r ${colors[i % colors.length]}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-[#0F172A]">{cls.name}</h3>
                    {cls.subject && <p className="text-xs text-[#64748B] mt-1">{cls.subject}</p>}
                  </div>
                  <MoreVertical className="w-4 h-4 text-[#94A3B8]" />
                </div>
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Users className="w-3.5 h-3.5" />
                    <span>{cls._count?.students ?? 0} {locale === "ar" ? "طالب" : "students"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{cls._count?.assignments ?? 0} {locale === "ar" ? "واجب" : "assignments"}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]/60">
                  <Badge variant="secondary" className="text-[10px] bg-[#059669]/10 text-[#059669] border-0">
                    {cls.status === "active" ? (locale === "ar" ? "نشط" : "Active") : (cls.status ?? "active")}
                  </Badge>
                  <Link href={`${basePath}/classes/${cls.id}`} className="text-xs text-[#059669] font-semibold hover:underline flex items-center gap-1">
                    {locale === "ar" ? "عرض التفاصيل" : "View Details"}
                    {isRTL ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="font-bold text-[#0F172A] mb-4">{locale === "ar" ? "إنشاء صف جديد" : "Create Class"}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1.5">{locale === "ar" ? "الاسم" : "Name"}</label>
                <input value={createName} onChange={(e) => setCreateName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1.5">{locale === "ar" ? "المادة" : "Subject"}</label>
                <input value={createSubject} onChange={(e) => setCreateSubject(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setShowCreate(false)}>{locale === "ar" ? "إلغاء" : "Cancel"}</Button>
              <Button onClick={handleCreate} disabled={saving} className="bg-[#059669] text-white">{saving ? "..." : (locale === "ar" ? "إنشاء" : "Create")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
