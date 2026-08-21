"use client";

import { ComprehensiveExamQuestionsPageContent } from "@/components/admin/comprehensive-exam-questions-page-content";

export default function InstructorComprehensiveExamQuestionsPage() {
  return (
    <ComprehensiveExamQuestionsPageContent
      mode="instructor"
      examsBasePath="/instructor-dashboard/comprehensive-exams"
      questionBankPath="/instructor-dashboard/question-bank"
    />
  );
}
