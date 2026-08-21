"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useApi, api } from "@/hooks/use-api";
import AttendanceRecordsView from "@/components/attendance/AttendanceRecordsView";

export default function StudentAttendanceRecords() {
  const { locale } = useI18n();
  const isAr = locale === "ar";
  const [courseId, setCourseId] = useState("");
  const [chapterId, setChapterId] = useState("");

  const { data: enrRes } = useApi(() => api.getMyEnrollments(), { deps: [] });
  const courses = useMemo(() => {
    const raw = enrRes as unknown[] | { data?: unknown[] } | null;
    const list = Array.isArray(raw) ? raw : Array.isArray((raw as { data?: unknown[] })?.data) ? (raw as { data: unknown[] }).data : [];
    const out: { id: string; title?: string; titleAr?: string }[] = [];
    for (const e of list as Array<{ course?: { id?: string; title?: string; titleAr?: string }; courseId?: string }>) {
      const id = e.course?.id || e.courseId;
      if (!id) continue;
      out.push({
        id,
        title: e.course?.title,
        titleAr: e.course?.titleAr,
      });
    }
    return out;
  }, [enrRes]);

  const { data: curriculumRes } = useApi(
    () => (courseId ? api.getCourseCurriculum(courseId) : Promise.resolve({ success: false } as { success: boolean })),
    { immediate: !!courseId, deps: [courseId] }
  );

  const chapters = useMemo(() => {
    const d = curriculumRes as { chapters?: { id: string; title?: string; titleAr?: string }[]; data?: { chapters?: unknown[] } };
    const ch = d?.chapters || d?.data?.chapters;
    return Array.isArray(ch) ? ch : [];
  }, [curriculumRes]);

  const { data, loading, error, refetch } = useApi(
    () => api.getAttendanceMyRecords({ course_id: courseId || undefined, chapter_id: chapterId || undefined }),
    { deps: [courseId, chapterId] }
  );

  const rows = useMemo(() => {
    const att = (data as { attendance?: unknown[] })?.attendance;
    if (Array.isArray(att)) return att as Record<string, unknown>[];
    return [];
  }, [data]);

  const columns = useMemo(
    () => [
      { key: "course_title", labelAr: "المقرر", labelEn: "Course" },
      { key: "chapter_title", labelAr: "الفصل", labelEn: "Chapter" },
      { key: "lesson_title", labelAr: "الدرس", labelEn: "Lesson" },
      { key: "status", labelAr: "الحالة", labelEn: "Status" },
      { key: "attendance_time", labelAr: "الوقت", labelEn: "Time", format: "date" as const },
      { key: "source", labelAr: "المصدر", labelEn: "Source" },
    ],
    []
  );

  return (
    <section className="space-y-3 rounded-2xl border border-[#E2E8F0]/80 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-[#0F172A]">{isAr ? "سجل حضوري" : "My attendance log"}</h3>
      <p className="text-sm text-[#64748B]">
        {isAr ? "عرض تسجيلات الحضور في المقررات" : "Your course attendance records"}
      </p>
      <div className="flex flex-wrap gap-3">
        <select
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setChapterId("");
          }}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-semibold"
        >
          <option value="">{isAr ? "كل المقررات" : "All courses"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.titleAr || c.title : c.title || c.titleAr}
            </option>
          ))}
        </select>
        <select
          value={chapterId}
          onChange={(e) => setChapterId(e.target.value)}
          disabled={!courseId}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-semibold disabled:opacity-50"
        >
          <option value="">{isAr ? "كل الفصول" : "All chapters"}</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {isAr ? ch.titleAr || ch.title : ch.title || ch.titleAr}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl bg-[#0F172A] px-3 py-2 text-sm font-semibold text-white"
        >
          {isAr ? "تحديث" : "Refresh"}
        </button>
      </div>
      {loading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ التحميل…" : "Loading…"}</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : (
        <AttendanceRecordsView rows={rows} locale={isAr ? "ar" : "en"} columns={columns} />
      )}
    </section>
  );
}
