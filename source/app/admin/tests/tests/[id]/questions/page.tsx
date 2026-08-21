"use client";

import { MathapexTestQuestionsPageContent } from "@/components/admin/mathapex-test-questions-page-content";

export default function AdminTestQuestionsPage() {
  return (
    <MathapexTestQuestionsPageContent
      mode="admin"
      testsBasePath="/admin/tests"
      questionBankPath="/admin/question-bank"
    />
  );
}
