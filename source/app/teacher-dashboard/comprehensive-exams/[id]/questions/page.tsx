"use client";

import { ComprehensiveExamQuestionsPageContent } from "@/components/admin/comprehensive-exam-questions-page-content";

export default function TeacherComprehensiveExamQuestionsPage() {
  return (
    <ComprehensiveExamQuestionsPageContent
      mode="instructor"
      examsBasePath="/teacher-dashboard/comprehensive-exams"
      questionBankPath="/teacher-dashboard/question-bank"
    />
  );
}
