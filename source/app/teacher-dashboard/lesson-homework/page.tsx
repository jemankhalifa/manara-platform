"use client"

import { api } from "@/hooks/use-api"
import { LessonHomeworkList } from "@/components/assignments/lesson-homework-list"

export default function TeacherLessonHomeworkPage() {
  return (
    <LessonHomeworkList
      backHref="/teacher-dashboard/assignments"
      fetcher={() => api.getInstructorLessonHomework()}
    />
  )
}
