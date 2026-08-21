"use client"

import { Suspense } from "react"
import { EducatorAttendancePage } from "@/components/educator/attendance-page"

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-[#64748B]">...</div>}>
      <EducatorAttendancePage />
    </Suspense>
  )
}
