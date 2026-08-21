"use client"

import { HomeworkQuizzesPage } from "@/components/mathapex/homework-quizzes-page"

export default function AdminQuizzesPage() {
  return (
    <HomeworkQuizzesPage
      mode="educator"
      apiScope="admin"
      courseContentPath={(courseId) => `/admin/courses/${courseId}/content`}
    />
  )
}
