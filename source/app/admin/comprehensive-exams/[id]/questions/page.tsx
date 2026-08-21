"use client";

import { ComprehensiveExamQuestionsPageContent } from "@/components/admin/comprehensive-exam-questions-page-content";

export default function ComprehensiveExamQuestionsPage() {
  return (
    <ComprehensiveExamQuestionsPageContent
      mode="admin"
      examsBasePath="/admin/comprehensive-exams"
      questionBankPath="/admin/question-bank"
    />
  );
}
