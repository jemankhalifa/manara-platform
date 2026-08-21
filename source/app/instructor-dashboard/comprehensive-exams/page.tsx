"use client";

import { ComprehensiveExamsPageContent } from "@/components/admin/comprehensive-exams-page-content";

export default function InstructorComprehensiveExamsPage() {
  return (
    <ComprehensiveExamsPageContent
      mode="instructor"
      questionsBasePath="/instructor-dashboard/comprehensive-exams"
    />
  );
}
