"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { StudentReportDetail } from "@/components/students/student-report-detail"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import api from "@/lib/api"
import { useStore } from "@/lib/store"

export default function TeacherStudentDetailPage() {
  const params = useParams()
  const pathname = usePathname()
  const id = String(params?.id ?? "")
  const { locale, dir } = useI18n()
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const ArrowIcon = isRTL ? ArrowRight : ArrowLeft
  const themeCtx = useThemeConfigOptional()
  const mathapexSuiteEnabled =
    themeCtx?.isFeatureEnabled("mathapex_student_experience_v1") ?? false
  const { showToast } = useStore()
  const [points, setPoints] = useState("")
  const [reason, setReason] = useState("")
  const [awarding, setAwarding] = useState(false)

  // Support both /teacher-dashboard and /instructor-dashboard (shared component)
  const base = useMemo(() => {
    if (pathname?.startsWith("/instructor-dashboard")) return "/instructor-dashboard"
    return "/teacher-dashboard"
  }, [pathname])

  const awardPoints = async () => {
    const amount = Number(points)
    if (!Number.isInteger(amount) || amount <= 0 || reason.trim().length < 3) {
      showToast(isAr ? "أدخل نقاطاً صحيحة وسبباً واضحاً" : "Enter valid points and a clear reason", "error")
      return
    }
    setAwarding(true)
    const result = await api.awardStudentPoints(id, amount, reason.trim())
    setAwarding(false)
    if (!result.success) {
      showToast(result.message || (isAr ? "تعذر منح النقاط" : "Could not award points"), "error")
      return
    }
    setPoints("")
    setReason("")
    showToast(isAr ? "تم منح النقاط" : "Points awarded", "success")
  }

  return (
    <div dir={dir} className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={`${base}/students`}
          className="flex items-center gap-2 text-sm font-medium text-[#64748B] hover:text-primary"
        >
          <ArrowIcon className="w-4 h-4" />
          {isAr ? "العودة للطلاب" : "Back to Students"}
        </Link>
      </div>

      {mathapexSuiteEnabled && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <h2 className="font-semibold text-[#0F172A]">
            {isAr ? "منح نقاط للطالب" : "Award student points"}
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            {isAr ? "سيظهر السبب للطالب في سجل نشاطه." : "The reason will appear in the student's activity history."}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
            <Input
              type="number"
              min={1}
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              placeholder={isAr ? "النقاط" : "Points"}
            />
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={isAr ? "سبب منح النقاط" : "Reason"}
            />
            <Button onClick={awardPoints} disabled={awarding}>
              {awarding ? (isAr ? "جارٍ المنح..." : "Awarding...") : isAr ? "منح" : "Award"}
            </Button>
          </div>
        </div>
      )}

      <StudentReportDetail studentId={id} isAr={isAr} showHeader />
    </div>
  )
}
