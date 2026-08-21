"use client"

import { useParams } from "next/navigation"
import { EducatorClassDetailPage } from "@/components/educator/class-detail-page"

export default function Page() {
  const params = useParams()
  return <EducatorClassDetailPage basePath="/instructor-dashboard" classId={params.id as string} />
}
