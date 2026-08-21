"use client"

import React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowLeft, Clock, Loader2, Timer } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useApi, api } from "@/hooks/use-api"

type EndingRow = {
  kind: string
  id: string
  studentId: string
  studentName: string | null
  studentEmail: string | null
  label: string
  endsAt: string
}

export default function AccessEndingSoonPage() {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const { data, loading } = useApi(() => api.getAdminAccessEndingSoon({ page: 1, limit: 100 }))

  const payload = data as {
    data?: EndingRow[]
    total?: number
    alertDays?: number
    mode?: string
  } | undefined

  const rows = payload?.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isAr ? "لوحة التحكم" : "Dashboard"}
          </Link>
          <h1 className="text-xl font-bold text-[#0F172A]">
            {isAr ? "وصول ينتهي قريباً" : "Access ending soon"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {payload?.mode === "monthly"
              ? isAr
                ? `الطلاب الذين ينتهي وصولهم خلال ${payload.alertDays ?? 7} أيام`
                : `Students whose access ends within ${payload.alertDays ?? 7} days`
              : isAr
                ? "التنبيهات تعمل فقط عندما يكون وضع الوصول «شهري» في إعدادات الدفع."
                : "Alerts apply only when Payment Settings access mode is Monthly."}
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-2xl border border-[#E2E8F0]/60 bg-white shadow-sm"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-[#64748B]">
            <Loader2 className="h-5 w-5 animate-spin" />
            {isAr ? "جاري التحميل..." : "Loading..."}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-[#94A3B8]">
            <Timer className="h-8 w-8" />
            <p className="text-sm">{isAr ? "لا يوجد طلاب ينتهي وصولهم قريباً" : "No students ending soon"}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-left text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-4 py-3">{isAr ? "الطالب" : "Student"}</th>
                  <th className="px-4 py-3">{isAr ? "الوصول" : "Access"}</th>
                  <th className="px-4 py-3">{isAr ? "ينتهي في" : "Ends at"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="border-b border-[#E2E8F0]/60 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F172A]">{row.studentName || "—"}</p>
                      <p className="text-xs text-[#94A3B8]">{row.studentEmail || row.studentId}</p>
                    </td>
                    <td className="px-4 py-3 text-[#334155]">{row.label}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                        <Clock className="h-3.5 w-3.5" />
                        {row.endsAt
                          ? new Date(row.endsAt).toLocaleString(isAr ? "ar-EG" : "en-US")
                          : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
