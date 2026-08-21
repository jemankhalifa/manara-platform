"use client";

import { MathapexTestQuestionsPageContent } from "@/components/admin/mathapex-test-questions-page-content";

export default function TeacherTestQuestionsPage() {
  return (
    <MathapexTestQuestionsPageContent
      mode="instructor"
      testsBasePath="/teacher-dashboard/tests"
      questionBankPath="/teacher-dashboard/question-bank"
    />
  );
}
