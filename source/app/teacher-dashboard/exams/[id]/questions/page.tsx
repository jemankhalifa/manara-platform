"use client"

import { ExamQuestionsPageContent } from "@/components/admin/exam-questions-page-content"

export default function TeacherExamQuestionsPage() {
  return <ExamQuestionsPageContent mode="instructor" backHref="/teacher-dashboard/exams" />
}
