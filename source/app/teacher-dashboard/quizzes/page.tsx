"use client"

import { HomeworkQuizzesPage } from "@/components/mathapex/homework-quizzes-page"

export default function TeacherQuizzesPage() {
  return (
    <HomeworkQuizzesPage
      mode="educator"
      apiScope="instructor"
      courseContentPath={(courseId) => `/teacher-dashboard/courses/${courseId}/content`}
    />
  )
}
