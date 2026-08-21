"use client";

import { ComprehensiveExamsPageContent } from "@/components/admin/comprehensive-exams-page-content";

export default function TeacherComprehensiveExamsPage() {
  return (
    <ComprehensiveExamsPageContent
      mode="instructor"
      questionsBasePath="/teacher-dashboard/comprehensive-exams"
    />
  );
}
