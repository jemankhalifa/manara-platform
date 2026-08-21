"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Loader2, Trash2, UserPlus } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function EducatorClassDetailPage({ basePath, classId }: { basePath: string; classId: string }) {
  const { locale, dir } = useI18n()
  const isRTL = dir === "rtl"
  const { showToast } = useStore()
  const [studentId, setStudentId] = useState("")
  const [adding, setAdding] = useState(false)

  const { data: cls, loading, refetch } = useApi(() => api.getTeacherClass(classId), { deps: [classId] })
  const classData = cls as any

  const handleAddStudent = async () => {
    if (!studentId.trim()) return
    setAdding(true)
    try {
      const res = await api.addStudentToTeacherClass(classId, studentId.trim())
      if (res.success) {
        setStudentId("")
        showToast(locale === "ar" ? "تمت إضافة الطالب" : "Student added", "success")
        refetch()
      } else {
        showToast(res.message || "Error", "error")
      }
    } finally {
      setAdding(false)
    }
  }

  const handleRemoveStudent = async (sid: string) => {
    const res = await api.removeStudentFromTeacherClass(classId, sid)
    if (res.success) {
      showToast(locale === "ar" ? "تمت إزالة الطالب" : "Student removed", "success")
      refetch()
    }
  }

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#64748B]" /></div>
  }

  if (!classData) {
    return <div className="text-center py-16 text-[#64748B]">{locale === "ar" ? "الصف غير موجود" : "Class not found"}</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`${basePath}/classes`} className="p-2 rounded-lg hover:bg-[#F1F5F9]">
          {isRTL ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{classData.name}</h2>
          {classData.subject && <p className="text-sm text-[#64748B]">{classData.subject}</p>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5">
          <h3 className="font-semibold mb-4">{locale === "ar" ? "الطلاب" : "Students"}</h3>
          <div className="flex gap-2 mb-4">
            <input
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder={locale === "ar" ? "معرف الطالب (UUID)" : "Student ID (UUID)"}
              className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <Button onClick={handleAddStudent} disabled={adding} size="sm" className="gap-1">
              <UserPlus className="w-4 h-4" />
              {locale === "ar" ? "إضافة" : "Add"}
            </Button>
          </div>
          <div className="space-y-2">
            {(classData.students ?? []).map((s: any) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC]">
                <div>
                  <p className="font-medium text-sm">{s.student?.name ?? s.studentId}</p>
                  <p className="text-xs text-[#64748B]">{s.student?.email}</p>
                </div>
                <button onClick={() => handleRemoveStudent(s.studentId)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {(classData.students ?? []).length === 0 && (
              <p className="text-sm text-[#64748B] text-center py-4">{locale === "ar" ? "لا يوجد طلاب" : "No students"}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-5 space-y-4">
          <h3 className="font-semibold">{locale === "ar" ? "اختصارات" : "Quick Links"}</h3>
          <Link href={`${basePath}/attendance?classId=${classId}`} className="block p-3 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] text-sm font-medium">
            {locale === "ar" ? "تسجيل الحضور" : "Record Attendance"}
          </Link>
          <Link href={`${basePath}/assignments`} className="block p-3 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] text-sm font-medium">
            {locale === "ar" ? "الواجبات" : "Assignments"}
          </Link>
          <div>
            <p className="text-xs text-[#64748B] mb-2">{locale === "ar" ? "الواجبات الأخيرة" : "Recent Assignments"}</p>
            {(classData.assignments ?? []).slice(0, 5).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-2 border-b border-[#E2E8F0]/60 last:border-0">
                <span className="text-sm">{a.title}</span>
                <Badge variant="secondary" className="text-[10px]">{a.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
