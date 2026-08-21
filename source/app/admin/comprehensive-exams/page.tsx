"use client";

import { ComprehensiveExamsPageContent } from "@/components/admin/comprehensive-exams-page-content";

export default function ComprehensiveExamsPage() {
  return (
    <ComprehensiveExamsPageContent
      mode="admin"
      questionsBasePath="/admin/comprehensive-exams"
    />
  );
}
