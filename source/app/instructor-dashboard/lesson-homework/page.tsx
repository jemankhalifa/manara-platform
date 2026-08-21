"use client"

import { api } from "@/hooks/use-api"
import { LessonHomeworkList } from "@/components/assignments/lesson-homework-list"

export default function InstructorLessonHomeworkPage() {
  return (
    <LessonHomeworkList
      backHref="/instructor-dashboard/assignments"
      fetcher={() => api.getInstructorLessonHomework()}
    />
  )
}
