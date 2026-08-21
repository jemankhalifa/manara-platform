"use client"

import { useI18n } from "@/lib/i18n"
import AdminEnrollStudentForm from "@/components/admin/admin-enroll-student-form"

export default function AdminEnrollStudentPage() {
  const { locale } = useI18n()
  return <AdminEnrollStudentForm isAr={locale === "ar"} />
}
