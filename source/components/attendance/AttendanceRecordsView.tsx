"use client";

import { useMemo } from "react";

export type AttendanceRow = Record<string, unknown>;

function cell(v: unknown) {
  if (v == null) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function formatDate(v: unknown) {
  if (!v) return "—";
  try {
    const d = new Date(String(v));
    if (Number.isNaN(d.getTime())) return String(v);
    return d.toLocaleString();
  } catch {
    return String(v);
  }
}

export default function AttendanceRecordsView({
  rows,
  locale = "en",
  columns,
}: {
  rows: AttendanceRow[];
  locale?: "ar" | "en";
  columns?: { key: string; labelAr: string; labelEn: string; format?: "date" }[];
}) {
  const isAr = locale === "ar";
  const cols = useMemo(
    () =>
      columns || [
        { key: "student_name", labelAr: "الطالب", labelEn: "Student" },
        { key: "course_title", labelAr: "المقرر", labelEn: "Course" },
        { key: "chapter_title", labelAr: "الفصل / الوحدة", labelEn: "Chapter" },
        { key: "lesson_title", labelAr: "الدرس", labelEn: "Lesson" },
        { key: "status", labelAr: "الحالة", labelEn: "Status" },
        { key: "recorded_at", labelAr: "الوقت", labelEn: "Time", format: "date" as const },
        { key: "source", labelAr: "المصدر", labelEn: "Source" },
      ],
    [columns]
  );

  if (!rows.length) {
    return (
      <p className="text-sm text-[#64748B] py-6 text-center">
        {isAr ? "لا توجد سجلات مطابقة." : "No matching records."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-[#F8FAFC] text-left">
            {cols.map((c) => (
              <th key={c.key} className="px-3 py-2 font-bold text-[#64748B] whitespace-nowrap">
                {isAr ? c.labelAr : c.labelEn}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={String(row.id ?? i)} className="border-t border-[#E2E8F0] hover:bg-[#F8FAFC]/80">
              {cols.map((c) => {
                const raw = row[c.key];
                const val = c.format === "date" ? formatDate(raw) : cell(raw);
                return (
                  <td key={c.key} className="px-3 py-2 text-[#0F172A] whitespace-nowrap max-w-[220px] truncate">
                    {val}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
