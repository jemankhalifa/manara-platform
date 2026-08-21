"use client"

import { ExamQuestionsPageContent } from "@/components/admin/exam-questions-page-content"

export default function InstructorExamQuestionsPage() {
  return <ExamQuestionsPageContent mode="instructor" backHref="/instructor-dashboard/exams" />
}
