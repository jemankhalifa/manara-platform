"use client"

import { HomeworkQuizzesPage } from "@/components/mathapex/homework-quizzes-page"

export default function InstructorQuizzesPage() {
  return (
    <HomeworkQuizzesPage
      mode="educator"
      apiScope="instructor"
      courseContentPath={(courseId) => `/instructor-dashboard/courses/${courseId}/content`}
    />
  )
}
