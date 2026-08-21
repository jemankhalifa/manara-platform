"use client"

import { useMemo, useState } from "react"
import { Loader2 } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

const STATUSES = ["present", "absent", "late", "excused"]

export function EducatorAttendancePage() {
  const { locale } = useI18n()
  const { showToast } = useStore()
  const searchParams = useSearchParams()
  const initialClassId = searchParams.get("classId") ?? ""

  const [classId, setClassId] = useState(initialClassId)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [savingId, setSavingId] = useState<string | null>(null)

  const { data: classesRes } = useApi(() => api.getTeacherClasses())
  const classes = (Array.isArray(classesRes) ? classesRes : []) as { id: string; name?: string }[]

  const { data: attendanceRes, loading, refetch } = useApi(
    () => (classId ? api.getTeacherClassAttendance(classId, date) : Promise.resolve({ success: true, data: null })),
    { deps: [classId, date] },
  )

  const students = useMemo(() => {
    const data = attendanceRes as any
    return data?.students ?? []
  }, [attendanceRes])

  const record = async (classStudentId: string, status: string) => {
    setSavingId(classStudentId)
    try {
      const res = await api.recordTeacherAttendance({ classStudentId, date, status })
      if (res.success) {
        showToast(locale === "ar" ? "تم حفظ الحضور" : "Attendance saved", "success")
        refetch()
      }
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "الحضور والغياب" : "Attendance"}</h2>
        <p className="text-sm text-[#64748B] mt-1">{locale === "ar" ? "تسجيل حضور الطلاب" : "Record student attendance"}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm min-w-[200px]">
          <option value="">{locale === "ar" ? "اختر الصف" : "Select class"}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm" />
      </div>

      {!classId ? (
        <div className="bg-white rounded-2xl border p-8 text-center text-[#64748B]">{locale === "ar" ? "اختر صفاً" : "Select a class"}</div>
      ) : loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : (
        <div className="bg-white rounded-2xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC]">
              <tr>
                <th className="text-start p-4">{locale === "ar" ? "الطالب" : "Student"}</th>
                <th className="text-start p-4">{locale === "ar" ? "الحالة" : "Status"}</th>
                <th className="text-start p-4">{locale === "ar" ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s: any) => {
                const todayRecord = (s.attendance ?? [])[0]
                return (
                  <tr key={s.id} className="border-t border-[#E2E8F0]/60">
                    <td className="p-4">{s.student?.name ?? s.studentId}</td>
                    <td className="p-4">{todayRecord?.status ?? "—"}</td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {STATUSES.map((st) => (
                          <Button
                            key={st}
                            size="sm"
                            variant={todayRecord?.status === st ? "default" : "outline"}
                            disabled={savingId === s.id}
                            onClick={() => record(s.id, st)}
                            className="text-xs capitalize"
                          >
                            {st}
                          </Button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {students.length === 0 && (
            <p className="text-center py-8 text-[#64748B]">{locale === "ar" ? "لا يوجد طلاب في هذا الصف" : "No students in this class"}</p>
          )}
        </div>
      )}
    </div>
  )
}
