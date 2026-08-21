"use client"

import { api } from "@/hooks/use-api"
import { LessonHomeworkList } from "@/components/assignments/lesson-homework-list"

export default function AdminLessonHomeworkPage() {
  return (
    <LessonHomeworkList
      backHref="/admin/assignments"
      fetcher={() => api.getAdminLessonHomework()}
    />
  )
}
