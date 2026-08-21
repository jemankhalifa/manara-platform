"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { HomeworkQuizzesPage } from "@/components/mathapex/homework-quizzes-page"
import { isMathapexTenantHost } from "@/lib/mathapex"

export default function StudentQuizzesPage() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window !== "undefined" && !isMathapexTenantHost(window.location.hostname)) {
      router.replace("/dashboard")
    }
  }, [router])

  return <HomeworkQuizzesPage mode="student" />
}
