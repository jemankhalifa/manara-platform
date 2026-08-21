"use client";

import { MathapexTestsPageContent } from "@/components/admin/mathapex-tests-page-content";

export default function AdminTestsPage() {
  return (
    <MathapexTestsPageContent
      mode="admin"
      testsBasePath="/admin/tests"
      questionBankPath="/admin/question-bank"
      dashboardFallback="/admin"
    />
  );
}
