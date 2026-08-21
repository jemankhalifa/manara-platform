"use client";

import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { MathapexTestsPageContent } from "@/components/admin/mathapex-tests-page-content";

export default function AdminTestsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <MathapexTestsPageContent
        mode="admin"
        testsBasePath="/admin/tests"
        questionBankPath="/admin/question-bank"
        dashboardFallback="/admin"
      />
    </Suspense>
  );
}
