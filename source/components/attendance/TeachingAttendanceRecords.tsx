"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useApi, api } from "@/hooks/use-api";
import AttendanceRecordsView from "@/components/attendance/AttendanceRecordsView";

type Props = { variant: "instructor" | "teacher" };

export default function TeachingAttendanceRecords({ variant }: Props) {
  const { locale } = useI18n();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");
  const [courseId, setCourseId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [studentId, setStudentId] = useState("");

  const { data: instructorCoursesRes } = useApi(() => api.getInstructorCourses(), {
    immediate: variant === "instructor",
    deps: [variant],
  });

  const { data: teacherCoursesRes } = useApi(() => api.getTeacherAssignedCourses(), {
    immediate: variant === "teacher",
    deps: [variant],
  });

  const courses = useMemo(() => {
    const raw = variant === "instructor" ? instructorCoursesRes : teacherCoursesRes;
    if (!raw) return [];
    const list = Array.isArray((raw as { data?: unknown })?.data)
      ? (raw as { data: unknown[] }).data
      : Array.isArray(raw)
        ? raw
        : [];
    return list as { id: string; title?: string; titleAr?: string; chapters?: { id: string; title?: string; titleAr?: string; lessons?: { id: string; title?: string; titleAr?: string }[] }[] }[];
  }, [instructorCoursesRes, teacherCoursesRes, variant]);

  const { data: instructorCurriculumRes } = useApi(
    () =>
      variant === "instructor" && courseId
        ? api.getInstructorCourseChapters(courseId)
        : Promise.resolve({ success: false } as { success: boolean }),
    { immediate: variant === "instructor" && !!courseId, deps: [courseId, variant] }
  );

  const chapters = useMemo(() => {
    if (variant === "teacher") {
      const c = courses.find((c) => c.id === courseId);
      return (c?.chapters ?? []) as { id: string; title?: string; titleAr?: string; lessons?: { id: string; title?: string; titleAr?: string }[] }[];
    }
    const raw = instructorCurriculumRes as unknown;
    if (Array.isArray(raw)) return raw as { id: string; title?: string; titleAr?: string; lessons?: { id: string; title?: string; titleAr?: string }[] }[];
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown[] }).chapters)) {
      return (raw as { chapters: { id: string; title?: string; titleAr?: string; lessons?: { id: string; title?: string; titleAr?: string }[] }[] }).chapters;
    }
    return [];
  }, [instructorCurriculumRes, variant, courseId, courses]);

  const lessonOptions = useMemo(() => {
    const out: { id: string; label: string }[] = [];
    for (const ch of chapters) {
      for (const L of ch.lessons ?? []) {
        if (!L?.id) continue;
        out.push({
          id: L.id,
          label: `${(isAr ? ch.titleAr : ch.title) || ch.title || ""} — ${(isAr ? L.titleAr : L.title) || L.title || L.id}`,
        });
      }
    }
    return out;
  }, [chapters, isAr]);

  const { data, loading, error, refetch } = useApi(
    () =>
      api.getAttendanceTeachingRecords({
        course_id: courseId || undefined,
        chapter_id: chapterId || undefined,
        lesson_id: lessonId || undefined,
        student_id: studentId.trim() || undefined,
      }),
    { deps: [courseId, chapterId, lessonId, studentId] }
  );

  const rows = useMemo(() => {
    const att = (data as { attendance?: unknown[] })?.attendance;
    if (Array.isArray(att)) return att as Record<string, unknown>[];
    return [];
  }, [data]);

  const columns = useMemo(
    () => [
      { key: "student_name", labelAr: "الطالب", labelEn: "Student" },
      { key: "course_title", labelAr: "المقرر", labelEn: "Course" },
      { key: "chapter_title", labelAr: "الفصل", labelEn: "Chapter" },
      { key: "lesson_title", labelAr: "الدرس", labelEn: "Lesson" },
      { key: "status", labelAr: "الحالة", labelEn: "Status" },
      { key: "recorded_at", labelAr: "الوقت", labelEn: "Time", format: "date" as const },
      { key: "source", labelAr: "المصدر", labelEn: "Source" },
      { key: "marked_by_name", labelAr: "سجّله", labelEn: "Marked by" },
    ],
    []
  );

  return (
    <section className="space-y-3 rounded-2xl border border-[#E2E8F0]/80 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-[#0F172A]">
        {isAr ? "سجل حضور المقررات" : "Course attendance log"}
      </h3>
      <p className="text-sm text-[#64748B]">
        {isAr
          ? "تصفية حسب المقرر أو الفصل (الوحدة) أو الدرس أو معرف الطالب."
          : "Filter by course, chapter, lesson, or student ID."}
      </p>

      <div className="flex flex-wrap gap-2 items-end">
        <select
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setChapterId("");
            setLessonId("");
          }}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-semibold min-w-[180px]"
        >
          <option value="">{isAr ? "كل مقرراتي" : "All my courses"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.titleAr || c.title : c.title || c.titleAr}
            </option>
          ))}
        </select>

        {courseId ? (
          <select
            value={chapterId}
            onChange={(e) => {
              setChapterId(e.target.value);
              setLessonId("");
            }}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-semibold min-w-[160px]"
          >
            <option value="">{isAr ? "كل الفصول" : "All chapters"}</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {isAr ? ch.titleAr || ch.title : ch.title || ch.titleAr}
              </option>
            ))}
          </select>
        ) : null}

        {courseId ? (
          <select
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm font-semibold min-w-[200px]"
          >
            <option value="">{isAr ? "كل الدروس" : "All lessons"}</option>
            {lessonOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        ) : null}

        <input
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          placeholder={isAr ? "معرف الطالب" : "Student user ID"}
          className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm min-w-[200px]"
        />
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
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
