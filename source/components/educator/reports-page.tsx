"use client"

import { Loader2, Download } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"

export function EducatorReportsPage({ role }: { role: "instructor" | "teacher" }) {
  const { locale } = useI18n()
  const { showToast } = useStore()

  const studentFetcher = role === "instructor"
    ? () => api.getInstructorStudentReports()
    : () => api.getTeacherStudentReports()

  const financialFetcher = role === "instructor"
    ? () => api.getInstructorFinancialReports()
    : () => api.getTeacherFinancialReports()

  const { data: studentReports, loading: loadingStudents } = useApi(studentFetcher)
  const { data: financialReports, loading: loadingFinancial } = useApi(financialFetcher)

  const students = Array.isArray(studentReports) ? studentReports : (studentReports as any)?.students ?? []
  const financial = financialReports as any

  const handleExport = async () => {
    if (role !== "instructor") {
      showToast(locale === "ar" ? "التصدير متاح للمدربين فقط حالياً" : "Export available for instructors only", "info")
      return
    }
    const res = await api.exportInstructorReport("students")
    if (res.success && (res as any).data?.url) {
      window.open((res as any).data.url, "_blank")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">{locale === "ar" ? "تقارير الأداء" : "Performance Reports"}</h2>
          <p className="text-sm text-[#64748B] mt-1">{locale === "ar" ? "تقارير الطلاب والأداء" : "Student and performance reports"}</p>
        </div>
        {role === "instructor" && (
          <Button onClick={handleExport} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            {locale === "ar" ? "تصدير" : "Export"}
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs text-[#64748B]">{locale === "ar" ? "إجمالي الطلاب" : "Total Students"}</p>
          <p className="text-2xl font-bold mt-1">{financial?.totalStudents ?? students.length ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs text-[#64748B]">{locale === "ar" ? "متوسط الدرجات" : "Average Score"}</p>
          <p className="text-2xl font-bold mt-1">{financial?.averageScore ?? "—"}</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-xs text-[#64748B]">{locale === "ar" ? "معدل الحضور" : "Attendance Rate"}</p>
          <p className="text-2xl font-bold mt-1">{financial?.attendanceRate ?? "—"}</p>
        </div>
      </div>

      {loadingStudents ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : (
        <div className="bg-white rounded-2xl border overflow-hidden">
          <div className="p-4 border-b font-semibold">{locale === "ar" ? "تقرير الطلاب" : "Student Report"}</div>
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC]">
              <tr>
                <th className="text-start p-4">{locale === "ar" ? "الطالب" : "Student"}</th>
                <th className="text-start p-4">{locale === "ar" ? "متوسط الدرجة" : "Avg Grade"}</th>
                <th className="text-start p-4">{locale === "ar" ? "الحضور" : "Attendance"}</th>
              </tr>
            </thead>
            <tbody>
              {(students as any[]).map((s: any, i: number) => (
                <tr key={s.studentId ?? s.id ?? i} className="border-t border-[#E2E8F0]/60">
                  <td className="p-4">{s.name ?? s.studentName ?? s.student?.name ?? "—"}</td>
                  <td className="p-4">{s.averageGrade ?? s.avgScore ?? "—"}</td>
                  <td className="p-4">{s.attendanceRate ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 && !loadingFinancial && (
            <p className="text-center py-8 text-[#64748B]">{locale === "ar" ? "لا توجد بيانات" : "No report data"}</p>
          )}
        </div>
      )}
    </div>
  )
}
